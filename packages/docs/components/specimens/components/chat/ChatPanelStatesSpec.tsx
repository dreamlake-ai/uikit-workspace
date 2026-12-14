import { useState } from "react";
import {
  ChatBubble,
  ChatComposer,
  ChatReply,
  ChatPanel,
} from "@dreamlake/uikit/chat";

const sessions = [
  {
    id: "release",
    title: "Release checks",
    question: "Can we merge PR #42?",
    reply:
      "**Wait for the sign-in check.** The unit tests passed, but the browser never reached the dashboard.",
  },
  {
    id: "report",
    title: "Report review",
    question: "How far did the browser get?",
    reply:
      "The callback returned a redirect. The next request went back to the login page. Check the cookie path in build 421.",
  },
];

export function ChatPanelStatesSpec() {
  const [selected, setSelected] = useState("release");
  const [drafts, setDrafts] = useState<Record<string, string>>({
    release: "Compare the cookies in builds 420 and 421.",
  });
  const [sent, setSent] = useState<Record<string, string[]>>({});
  const session = sessions.find((item) => item.id === selected)!;
  const draft = drafts[selected] ?? "";
  const update = (text: string) => setDrafts({ ...drafts, [selected]: text });
  return (
    <ChatPanel
      aria-label="Release conversation"
      className="mx-auto h-[26rem] w-full max-w-xl"
      sessionKey={selected}
      heading={{
        tabs: {
          tabs: sessions.map(({ id, title }) => ({ value: id, label: title })),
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
      composer={
        <ChatComposer
          key={selected}
          value={draft}
          onValueChange={update}
          onSend={() => {
            setSent({
              ...sent,
              [selected]: [...(sent[selected] ?? []), draft],
            });
            update("");
          }}
        />
      }
    >
      <div className="px-[13px] pt-2">
        <ChatBubble sender="You" source={session.question} />
        <ChatReply sender="Release reviewer" source={session.reply} />
        {sent[selected]?.map((text, index) => (
          <ChatBubble
            key={index}
            sender="You"
            source={text}
            format="markdown"
          />
        ))}
      </div>
    </ChatPanel>
  );
}
