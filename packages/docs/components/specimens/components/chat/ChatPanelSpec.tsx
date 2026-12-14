import { GitPullRequest, ListChecks } from "lucide-react";
import { useState } from "react";
import {
  ChatBubble,
  ChatComposer,
  ChatPrompts,
  ChatPanel,
} from "@dreamlake/uikit/chat";

export function ChatPanelSpec() {
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  return (
    <ChatPanel
      aria-label="New agent conversation"
      className="mx-auto h-[21rem] w-full max-w-xl"
      heading={{ title: "New conversation" }}
      composer={
        <ChatComposer
          value={draft}
          onValueChange={setDraft}
          onSend={() => {
            setSent([...sent, draft]);
            setDraft("");
          }}
          placeholder="Write a message…"
        />
      }
    >
      {sent.length ? (
        sent.map((source, index) => (
          <ChatBubble
            key={index}
            className="px-[25px]"
            sender="You"
            source={source}
            format="markdown"
          />
        ))
      ) : (
        <ChatPrompts
          className="mx-[11px] mt-2"
          title="Where should we start?"
          prompts={[
            {
              id: "review",
              icon: <GitPullRequest size={14} />,
              label: "Which pull requests are ready to merge?",
            },
            {
              id: "tests",
              icon: <ListChecks size={14} />,
              label: "Find the first failing check on PR #42",
            },
          ]}
          onPrompt={(id) =>
            setDraft(
              id === "review"
                ? "Which pull requests are ready to merge?"
                : "Find the first failing check on PR #42",
            )
          }
        />
      )}
    </ChatPanel>
  );
}
