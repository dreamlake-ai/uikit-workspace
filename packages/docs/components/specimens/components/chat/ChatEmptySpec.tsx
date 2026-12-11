import { useState } from "react";
import { ChatComposer, ChatEmpty } from "@dreamlake/uikit";

export function ChatEmptySpec() {
  const [draft, setDraft] = useState("");
  return (
    <>
      <ChatEmpty
        title="What can I help with?"
        prompts={[{ id: "release", label: "Review the release" }]}
        onPrompt={() => setDraft("Review the release")}
      />
      <ChatComposer
        value={draft}
        onValueChange={setDraft}
        placeholder="Write a message…"
      />
    </>
  );
}
