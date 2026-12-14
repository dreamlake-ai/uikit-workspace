import { useState } from "react";
import { FileText, ListChecks } from "lucide-react";
import { ChatComposer, ChatPrompts, ChatReply } from "@dreamlake/uikit/chat";
const prompts = [
  {
    id: "summary",
    label: "Summarize the release checklist",
    icon: <FileText size={14} />,
  },
  {
    id: "checks",
    label: "Find the first failed browser check",
    icon: <ListChecks size={14} />,
  },
];
export function ChatPromptsSpec() {
  const [draft, setDraft] = useState("");
  return (
    <div className="grid max-w-md gap-2">
      <ChatPrompts
        title="What can I help with?"
        prompts={prompts}
        onPrompt={(id) =>
          setDraft(prompts.find((p) => p.id === id)?.label ?? "")
        }
      />
      <ChatComposer
        value={draft}
        onValueChange={setDraft}
        placeholder="Write a message…"
      />
    </div>
  );
}
export function FollowUpSpec() {
  const [draft, setDraft] = useState("");
  return (
    <div className="grid max-w-md gap-2">
      <ChatReply sender="Test reviewer" source="All 18 unit tests passed." />
      <ChatPrompts
        aria-label="Follow-up suggestions"
        prompts={[prompts[1]]}
        onPrompt={() => setDraft(prompts[1].label)}
      />
      <ChatComposer
        value={draft}
        onValueChange={setDraft}
        placeholder="Write a follow-up…"
      />
    </div>
  );
}
