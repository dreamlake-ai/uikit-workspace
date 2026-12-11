import { describe, expect, it } from "vitest";
import {
  claudeLogSource,
  codexLogSource,
  dshSource,
  readChatSource,
  type ChatSourcePlugin,
  type ChatSourceRecord,
  type ChatSourceScope,
} from "../chat-sources";

const scope = {
  sourceId: "safe-import",
  sessionId: "local-session",
  turnId: "1",
};
function row(
  seq: number,
  value: unknown,
  binding: ChatSourceScope = scope,
): ChatSourceRecord {
  return { ...binding, seq, value };
}
function event(seq: number, type: string, data: unknown) {
  return row(seq, { type, seq, data });
}
function call(seq: number, callId: string) {
  return event(seq, "tool/call", {
    turn: 1,
    step: 1,
    callId,
    name: "read_report",
    arguments: "PRIVATE",
  });
}
function result(seq: number, callId: string, error?: { code: string }) {
  return event(seq, "tool/result", {
    turn: 1,
    step: 1,
    message: {
      role: "tool",
      source: { kind: "tool", callId },
      toolCallId: callId,
      content: [{ type: "text", text: "PRIVATE" }],
      isError: !!error,
    },
    ...(error ? { error } : {}),
    meta: { detail: "PRIVATE" },
  });
}
function project(plugin: ChatSourcePlugin, records: ChatSourceRecord[]) {
  const view = readChatSource(plugin, scope, records);
  expect(JSON.stringify(view)).not.toContain("PRIVATE");
  return view;
}

describe("a materialized DSH session", () => {
  it("keeps tool identity on replay and separates concurrent calls and retries", () => {
    const done = result(5, "report");
    const view = project(dshSource, [
      done,
      call(3, "tests"),
      call(2, "report"),
      done,
      result(4, "tests", { code: "BAD_REPORT" }),
      call(8, "tests-retry"),
      call(7, "tests"),
      result(9, "tests-retry"),
    ]);
    expect(view.activities.map((item) => [item.label, item.status])).toEqual([
      ["read_report", "complete"],
      ["read_report", "failed"],
      ["read_report", "complete"],
    ]);
    expect(new Set(view.activities.map((item) => item.id)).size).toBe(3);
  });
  // Upstream ACP cancellation snapshot, reduced to the fields used by this reader.
  // deepseek-ai/deepseek-harness@da0d984/snapshots/acp/cancel-tool-calls/session.v4.jsonl
  it("preserves cancelled and unknown results without interpreting tool output", () => {
    for (const [code, status] of [
      ["ABORTED", "cancelled"],
      ["ABORTED_BEFORE_DISPATCH", "cancelled"],
      ["TOOL_OUTCOME_UNKNOWN", "uncertain"],
      ["TOOL_NOT_STARTED", "interrupted"],
    ]) {
      expect(
        project(dshSource, [
          result(2, "call_wait", { code }),
          call(3, "call_wait"),
        ]).activities,
      ).toMatchObject([{ label: "Tool", status }]);
    }
  });
  it.each(["claude", "codex"])(
    "reads the same native envelope when the source model is %s",
    (model) => {
      const view = project(dshSource, [
        event(1, "user/message", {
          id: "ask",
          role: "user",
          source: { kind: "user" },
          content: [{ type: "text", text: "Read the report." }],
        }),
        event(2, "user/message", {
          id: "context",
          role: "user",
          source: { kind: "runtime-context" },
          content: [{ type: "text", text: "PRIVATE" }],
        }),
        event(3, "assistant/message", {
          turn: 1,
          step: 1,
          message: {
            id: "answer",
            role: "assistant",
            source: {
              kind: "model",
              provider: "fixture",
              model,
              replayState: "PRIVATE",
            },
            content: [
              { type: "reasoning", text: "PRIVATE" },
              { type: "text", text: "All tests passed." },
            ],
          },
          stream: [{ text: "PRIVATE" }],
        }),
        event(4, "assistant/attempt", {
          turn: 1,
          step: 2,
          stream: ["PRIVATE"],
        }),
        event(5, "system/message", { turn: 1, message: { text: "PRIVATE" } }),
      ]);
      expect(view.messages.map((m) => [m.role, m.text])).toEqual([
        ["user", "Read the report."],
        ["assistant", "All tests passed."],
      ]);
    },
  );
  it("requires matching positions, turn ownership, tool IDs and result source", () => {
    const view = project(dshSource, [
      row(1, {
        type: "tool/call",
        seq: 24,
        data: { turn: 1, callId: "x", name: "read_report" },
      }),
      event(2, "tool/call", { turn: 2, callId: "x", name: "read_report" }),
      event(3, "tool/call", { turn: 1, name: "read_report" }),
      event(4, "tool/result", {
        turn: 1,
        message: {
          role: "tool",
          toolCallId: "x",
          source: { kind: "tool", callId: "y" },
        },
      }),
      event(5, "session", { parentSession: "not-an-agent", cwd: "PRIVATE" }),
    ]);
    expect(view).toEqual({ messages: [], activities: [] });
  });
});

describe("selected direct log formats", () => {
  it("keeps a Claude Code tool request pending until its linked result", () => {
    const assistant = row(1, {
      type: "assistant",
      sessionId: "local-session",
      uuid: "entry-a",
      message: {
        role: "assistant",
        content: [
          { type: "text", text: "Checking." },
          { type: "thinking", thinking: "PRIVATE" },
          {
            type: "tool_use",
            id: "call-1",
            name: "Read",
            input: { path: "PRIVATE" },
          },
        ],
      },
    });
    const done = row(2, {
      type: "user",
      message: {
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: "call-1",
            content: "PRIVATE",
            is_error: true,
          },
        ],
      },
    });
    expect(project(claudeLogSource, [assistant]).activities[0].status).toBe(
      "pending",
    );
    const view = project(claudeLogSource, [
      done,
      assistant,
      row(3, { ...(assistant.value as object), sessionId: "other" }),
      row(4, { ...(assistant.value as object), isSidechain: true }),
    ]);
    expect(view.messages.map((m) => m.text)).toEqual(["Checking."]);
    expect(view.activities).toMatchObject([
      { label: "Read", status: "failed" },
    ]);
  });
  it("reads authorized Codex rollout messages and shell status, excluding command bytes", () => {
    const codex = (seq: number, payload: unknown) =>
      row(seq, { type: "event_msg", payload });
    const view = project(codexLogSource, [
      codex(1, { type: "user_message", message: "Check the tests." }),
      codex(2, {
        type: "item_completed",
        item: {
          id: "summary",
          type: "AgentMessage",
          content: [
            { type: "Text", text: "Finished." },
            { type: "Reasoning", text: "PRIVATE" },
          ],
        },
      }),
      codex(3, {
        type: "exec_command_begin",
        call_id: "exec",
        turn_id: "1",
        command: ["PRIVATE"],
      }),
      codex(4, {
        type: "exec_command_end",
        call_id: "exec",
        turn_id: "1",
        status: "failed",
        exit_code: 1,
        aggregated_output: "PRIVATE",
      }),
      row(5, {
        type: "response_item",
        payload: { type: "function_call_output", output: "PRIVATE" },
      }),
      row(6, {
        type: "item.completed",
        item: { id: "cli", type: "agent_message", text: "PRIVATE" },
      }),
    ]);
    expect(view.messages.map((m) => m.text)).toEqual([
      "Check the tests.",
      "Finished.",
    ]);
    expect(view.activities).toMatchObject([
      { label: "Command", status: "failed" },
    ]);
  });
  it("isolates different imports of the same format and leaves unknown data inert", () => {
    const value = {
      type: "event_msg",
      payload: { type: "agent_message", message: "Expected" },
    };
    const foreign = { ...scope, sourceId: "different-file" };
    const mixed = [
      row(1, value),
      row(1, value, foreign),
      row(
        2,
        { ...value, payload: { type: "agent_message", message: "PRIVATE" } },
        { ...scope, turnId: "2" },
      ),
      row(3, null),
    ];
    const a = project(codexLogSource, mixed);
    const b = readChatSource(codexLogSource, foreign, mixed);
    expect(a.messages).toHaveLength(1);
    expect(b.messages).toHaveLength(1);
    expect(a.messages[0].id).not.toEqual(b.messages[0].id);
    expect(project(dshSource, mixed)).toEqual({ messages: [], activities: [] });
  });
  it("keeps explicit parent identity inside the bound input and strips extra plugin fields", () => {
    const plugin: ChatSourcePlugin = {
      id: "local",
      read: () => [
        {
          type: "activity",
          item: { kind: "agent", id: "a", label: "Tests", status: "running" },
        },
        {
          type: "activity",
          item: {
            kind: "agent",
            id: "b",
            parentId: "a",
            label: "Child",
            status: "failed",
            ...{ run: "PRIVATE" },
          },
        },
      ],
    };
    const view = project(plugin, [row(1, {})]);
    expect(view.activities[1].parentId).toBe(view.activities[0].id);
    expect(Object.keys(view)).toEqual(["messages", "activities"]);
  });
});
