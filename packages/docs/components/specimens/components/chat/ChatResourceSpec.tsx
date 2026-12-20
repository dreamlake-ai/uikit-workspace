import { ChatResource, chatResourceStyles } from "@dreamlake/uikit/chat";
import { ExternalLink } from "lucide-react";

export function ChatResourceSpec() {
  const href = "/chat/chat-reply/#release-checklist";
  return (
    <div className="max-w-md space-y-1" data-resource-specimen="">
      <ChatResource
        title="Release checklist — sign-in, restored sessions and shared conversation access"
        kind="Memo · v3"
        href={href}
        actions={
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open release checklist in new tab"
            className={chatResourceStyles.action}
          >
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        }
      />
      <ChatResource
        title="Sign-in trace"
        kind="Artifact"
        href="/chat/chat-reply/#sign-in-trace"
      />
      <ChatResource title="Unavailable document" kind="Memo" />
    </div>
  );
}
