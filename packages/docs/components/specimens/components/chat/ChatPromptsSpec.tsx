import { useState } from "react";
import { ArrowUpRight, FileText, ListChecks } from "lucide-react";
import {
  ChatBubble,
  ChatComposer,
  ChatPrompts,
  ChatReply,
} from "@dreamlake/uikit/chat";

const starters = [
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
const followUps = [
  {
    id: "compare",
    label: "What changed since the last passing run?",
    icon: <ArrowUpRight size={14} />,
  },
  {
    id: "trace",
    label: "Show me the redirect in the browser trace",
    icon: <ArrowUpRight size={14} />,
  },
];

function PromptDraft({ followUp = false }) {
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const prompts = followUp ? followUps : starters;
  return (
    <div className="mx-auto grid w-full max-w-xl gap-2">
      {followUp && (
        <ChatReply
          className="px-[25px]"
          sender="Release reviewer"
          source="**Sign-in timed out.** The browser returned to the login page after the callback. Build 420 passed the same check."
        />
      )}
      {sent.map((text, index) => (
        <ChatBubble key={index} sender="You" source={text} format="markdown" />
      ))}
      {!sent.length && (
        <ChatPrompts
          className="mx-[11px]"
          aria-label={followUp ? "Follow-up suggestions" : "Suggestions"}
          title={
            followUp
              ? "Investigate the timeout"
              : "What would you like to check?"
          }
          prompts={prompts}
          onPrompt={(id) =>
            setDraft(prompts.find((item) => item.id === id)!.label)
          }
        />
      )}
      <ChatComposer
        value={draft}
        onValueChange={setDraft}
        onSend={() => {
          setSent([...sent, draft]);
          setDraft("");
        }}
        placeholder={followUp ? "Write a follow-up…" : "Write a message…"}
      />
    </div>
  );
}

export function ChatPromptsSpec() {
  return <PromptDraft />;
}
export function FollowUpSpec() {
  return <PromptDraft followUp />;
}
