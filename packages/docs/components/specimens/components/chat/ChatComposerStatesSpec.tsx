import { useState } from "react";
import { ChatComposer } from "@dreamlake/uikit/chat";

export function ChatComposerStatesSpec() {
  const [draft, setDraft] = useState("");
  const [stopped, setStopped] = useState(false);
  return (
    <div className="w-full max-w-xl space-y-3">
      <ChatComposer
        value={draft}
        onValueChange={setDraft}
        context="@release"
        status={stopped ? "idle" : "streaming"}
        onStop={() => setStopped(true)}
        placeholder="Add a follow-up…"
      />
      <ChatComposer placeholder="Saved review · read only" />
    </div>
  );
}
