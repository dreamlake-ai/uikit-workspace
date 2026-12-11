import { useState } from "react";
import {
  ChatComposer,
  ChatEmpty,
  ChatPanel,
  ChatPanelHeader,
} from "@dreamlake/uikit";

export function ChatPanelSpec() {
  const [draft, setDraft] = useState("");
  return (
    <ChatPanel
      aria-label="New agent conversation"
      className="mx-auto h-80 w-full max-w-xl"
      header={<ChatPanelHeader title="New conversation" />}
      composer={
        <ChatComposer
          value={draft}
          onValueChange={setDraft}
          placeholder="Write a message…"
        />
      }
    >
      <ChatEmpty
        title="What can I help with?"
        description="Start a conversation about your workspace."
        prompts={[
          { id: "review", label: "Review open pull requests" },
          { id: "tests", label: "Summarize the test results" },
        ]}
        onPrompt={(id) =>
          setDraft(
            id === "review"
              ? "Review open pull requests"
              : "Summarize the test results",
          )
        }
      />
    </ChatPanel>
  );
}
