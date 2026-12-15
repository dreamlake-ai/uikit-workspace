import { ChatToolCalls } from "@dreamlake/uikit/chat";

const calls = [
  {
    id: "checklist",
    label: "Read release checklist",
    name: "dreamlake_note_read",
    input: { slug: "release-checklist" },
    result: { title: "Release checklist", required: ["unit", "browser"] },
    latencyMs: 182,
  },
  {
    id: "unit",
    label: "Read unit tests",
    name: "dreamlake_note_file_read",
    input: { slug: "test-results", path: "421/unit-tests.csv" },
    result: { passed: 18, failed: 0, seconds: 32 },
    latencyMs: 245,
  },
  {
    id: "trace",
    label: "Read sign-in trace",
    name: "dreamlake_note_file_read",
    input: { slug: "test-results", path: "421/browser.log" },
    result: {
      step: "Wait for /dashboard",
      elapsed: "30 s",
      outcome: "timeout",
    },
    latencyMs: 310,
  },
];

export function ToolCallsSpec() {
  return (
    <ChatToolCalls
      defaultOpen
      calls={calls.map((call) => ({
        ...call,
        status: "complete",
        input: JSON.stringify(call.input, null, 2),
        result: JSON.stringify(call.result, null, 2),
      }))}
    />
  );
}
