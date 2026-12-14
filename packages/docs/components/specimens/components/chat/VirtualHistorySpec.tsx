import { ChatPanel, ChatReply } from "@dreamlake/uikit/chat";
const rows = Array.from({ length: 104 }, (_, i) => ({
  id: "check-" + i,
  text: "Build check " + (i + 1) + " passed.",
}));
export function VirtualHistorySpec() {
  return (
    <ChatPanel
      aria-label="Saved build checks"
      heading={{ title: "Saved build checks" }}
      className="h-80"
      sessionKey="release:42"
      transcript={{
        items: rows,
        getKey: (row) => row.id,
        renderItem: (row) => (
          <ChatReply readOnly sender="Build reviewer" source={row.text} />
        ),
        estimatedItemHeight: 80,
      }}
    />
  );
}
