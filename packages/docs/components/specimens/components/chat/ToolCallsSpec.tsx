import { ChatThoughtChain } from "@dreamlake/uikit/chat";

const calls = [
  {
    id: "checklist",
    label: "Read release checklist",
    tool: "dreamlake_note_read",
    input: { slug: "release-checklist" },
    result: { title: "Release checklist", required: ["unit", "browser"] },
    duration: "182 ms",
  },
  {
    id: "unit",
    label: "Read unit tests",
    tool: "dreamlake_note_file_read",
    input: { slug: "test-results", path: "421/unit-tests.csv" },
    result: { passed: 18, failed: 0, seconds: 32 },
    duration: "245 ms",
  },
  {
    id: "trace",
    label: "Read sign-in trace",
    tool: "dreamlake_note_file_read",
    input: { slug: "test-results", path: "421/browser.log" },
    result: {
      step: "Wait for /dashboard",
      elapsed: "30 s",
      outcome: "timeout",
    },
    duration: "310 ms",
  },
];

export function ToolCallsSpec() {
  return (
    <ChatThoughtChain
      defaultOpen
      label="3 tool calls"
      items={calls.map(({ id, label }) => ({
        id,
        label,
        kind: "tool",
        status: "complete",
      }))}
      renderDetail={({ id }) => {
        const call = calls.find((entry) => entry.id === id);
        return (
          call && (
            <div className="space-y-1 rounded-md bg-uikit-ink-5 px-3 py-2">
              <div className="flex flex-wrap justify-between gap-1 text-uikit-muted">
                <code>{call.tool}</code>
                <span>{call.duration}</span>
              </div>
              <strong className="block font-medium">Input</strong>
              <pre className="m-0 whitespace-pre-wrap font-uikit-mono text-uikit-11">
                {JSON.stringify(call.input, null, 2)}
              </pre>
              <strong className="block font-medium">Result</strong>
              <pre className="m-0 whitespace-pre-wrap font-uikit-mono text-uikit-11">
                {JSON.stringify(call.result, null, 2)}
              </pre>
            </div>
          )
        );
      }}
    />
  );
}
