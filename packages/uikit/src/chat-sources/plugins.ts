import type { ChatSourceChange, ChatSourcePlugin } from "./readChatSource";

function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function identifier(value: unknown): value is string {
  return typeof value === "string" && /^[\w.:/@-]{1,256}$/.test(value);
}

function textBlocks(content: unknown, type: string): string {
  if (!Array.isArray(content)) return "";
  return content
    .map(object)
    .filter(
      (block) =>
        block.type === type &&
        block.redacted !== true &&
        typeof block.text === "string",
    )
    .map((block) => block.text)
    .join("\n");
}

function message(
  id: string,
  role: "user" | "assistant",
  text: string,
): ChatSourceChange[] {
  return text ? [{ type: "message", message: { id, role, text } }] : [];
}

/** Materialized DSH SessionEvent records. The host supplies the session binding. */
export const dshSource: ChatSourcePlugin = {
  id: "dsh",
  read({ value, seq, turnId }) {
    const event = object(value);
    if (event.seq !== seq || event.redacted === true) return [];
    const data = object(event.data);
    if (event.type === "user/message") {
      if (
        data.role !== "user" ||
        object(data.source).kind !== "user" ||
        !identifier(data.id)
      )
        return [];
      return message(data.id, "user", textBlocks(data.content, "text"));
    }
    if (!Number.isSafeInteger(data.turn) || String(data.turn) !== turnId)
      return [];
    if (event.type === "assistant/message") {
      const entry = object(data.message);
      if (
        entry.role !== "assistant" ||
        object(entry.source).kind !== "model" ||
        !identifier(entry.id)
      )
        return [];
      return message(entry.id, "assistant", textBlocks(entry.content, "text"));
    }
    if (
      event.type === "tool/call" &&
      identifier(data.callId) &&
      identifier(data.name)
    ) {
      return [
        {
          type: "activity",
          item: {
            id: data.callId,
            kind: "tool",
            label: data.name,
            status: "running",
          },
        },
      ];
    }
    if (event.type === "tool/result") {
      const entry = object(data.message);
      const source = object(entry.source);
      if (
        entry.role !== "tool" ||
        !identifier(entry.toolCallId) ||
        source.kind !== "tool" ||
        source.callId !== entry.toolCallId ||
        (entry.isError !== undefined && typeof entry.isError !== "boolean")
      )
        return [];
      const code = object(data.error).code;
      let status:
        | "uncertain"
        | "interrupted"
        | "cancelled"
        | "failed"
        | "complete" = "complete";
      if (entry.isError) {
        if (code === "TOOL_OUTCOME_UNKNOWN") status = "uncertain";
        else if (code === "TOOL_NOT_STARTED") status = "interrupted";
        else if (code === "ABORTED" || code === "ABORTED_BEFORE_DISPATCH")
          status = "cancelled";
        else status = "failed";
      }
      return [
        {
          type: "activity",
          item: { id: entry.toolCallId, kind: "tool", status },
        },
      ];
    }
    return [];
  },
};

/** Selected Claude Code transcript rows. Sidechain rows have a separate owner and are omitted. */
export const claudeLogSource: ChatSourcePlugin = {
  id: "claude-log",
  read({ value, seq, sessionId }) {
    const row = object(value);
    if (
      (row.type !== "user" && row.type !== "assistant") ||
      row.isMeta === true ||
      row.isSidechain === true ||
      row.redacted === true ||
      (row.sessionId !== undefined && row.sessionId !== sessionId)
    )
      return [];
    const entry = object(row.message);
    if (entry.role !== row.type || entry.redacted === true) return [];
    const text =
      typeof entry.content === "string"
        ? entry.content
        : textBlocks(entry.content, "text");
    const id = identifier(row.uuid) ? row.uuid : `line:${seq}`;
    const changes = message(id, row.type, text);
    if (!Array.isArray(entry.content)) return changes;
    for (const raw of entry.content) {
      const block = object(raw);
      if (block.redacted === true) continue;
      if (
        row.type === "assistant" &&
        block.type === "tool_use" &&
        identifier(block.id) &&
        identifier(block.name)
      ) {
        // The assistant requested the tool. Only its result confirms execution.
        changes.push({
          type: "activity",
          item: {
            id: block.id,
            kind: "tool",
            label: block.name,
            status: "pending",
          },
        });
      } else if (
        row.type === "user" &&
        block.type === "tool_result" &&
        identifier(block.tool_use_id) &&
        (block.is_error === undefined || typeof block.is_error === "boolean")
      ) {
        changes.push({
          type: "activity",
          item: {
            id: block.tool_use_id,
            kind: "tool",
            status: block.is_error ? "failed" : "complete",
          },
        });
      }
    }
    return changes;
  },
};

/** Canonical Codex rollout chat events. Model context and raw response items stay private. */
export const codexLogSource: ChatSourcePlugin = {
  id: "codex-log",
  read({ value, seq, turnId }) {
    const row = object(value);
    if (row.type !== "event_msg" || row.redacted === true) return [];
    const payload = object(row.payload);
    if (payload.turn_id !== undefined && payload.turn_id !== turnId) return [];
    const id = `line:${seq}`;
    if (
      payload.type === "exec_command_begin" ||
      payload.type === "exec_command_end"
    ) {
      if (!identifier(payload.call_id) || payload.turn_id !== turnId) return [];
      let status:
        | "running"
        | "complete"
        | "failed"
        | "cancelled"
        | "uncertain" = "running";
      if (payload.type === "exec_command_end") {
        if (payload.status === "declined") status = "cancelled";
        else if (payload.status === "failed") status = "failed";
        else if (payload.status === "completed" && payload.exit_code === 0)
          status = "complete";
        else if (Number.isInteger(payload.exit_code) && payload.exit_code !== 0)
          status = "failed";
        else status = "uncertain";
      }
      return [
        {
          type: "activity",
          item: { id: payload.call_id, kind: "tool", label: "Command", status },
        },
      ];
    }
    if (payload.type === "user_message" || payload.type === "agent_message") {
      if (typeof payload.message !== "string") return [];
      return message(
        id,
        payload.type === "user_message" ? "user" : "assistant",
        payload.message,
      );
    }
    if (payload.type !== "item_completed") return [];
    const item = object(payload.item);
    if (item.type !== "UserMessage" && item.type !== "AgentMessage") return [];
    const role = item.type === "UserMessage" ? "user" : "assistant";
    return message(
      identifier(item.id) ? item.id : id,
      role,
      textBlocks(item.content, role === "user" ? "text" : "Text"),
    );
  },
};
