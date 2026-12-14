import { useState } from "react";
import { ChatComposer, ChatReply, ChatPanel } from "@dreamlake/uikit/chat";

const sessions = [
  { id: "release", title: "Release checks" },
  { id: "report", title: "Report review" },
];

const builds = Array.from({ length: 240 }, (_, index) => ({
  id: `build-${index + 1}`,
  text: `Build ${index + 1} · Unit checks passed.`,
}));

const report = [
  { id: "report-1", text: "The browser report is ready for review." },
];

export function ChatPanelStatesSpec() {
  const [selected, setSelected] = useState("release");
  const [drafts, setDrafts] = useState<Record<string, string>>({
    release: "Which check failed?",
  });
  return (
    <ChatPanel
      aria-label="Release conversation"
      className="mx-auto h-80 w-full max-w-xl"
      sessionKey={selected}
      heading={{
        tabs: {
          tabs: sessions.map((session) => ({
            value: session.id,
            label: session.title,
          })),
          value: selected,
          onValueChange: setSelected,
        },
      }}
      historyList={{
        label: "Release history",
        groups: [{ id: "recent", label: "Recent", items: sessions }],
        selectedId: selected,
        onSelect: setSelected,
      }}
      transcript={{
        label: "Build conversation",
        items: selected === "release" ? builds : report,
        getKey: (row) => row.id,
        renderItem: (row) => (
          <ChatReply sender="Assistant" className="px-3" source={row.text} />
        ),
      }}
      composerInHistory
      composer={
        <ChatComposer
          value={drafts[selected] ?? ""}
          onValueChange={(text) =>
            setDrafts((previous) => ({ ...previous, [selected]: text }))
          }
        />
      }
    />
  );
}
