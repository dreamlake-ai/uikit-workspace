import { useState } from "react";
import { ChatPanelAction, ChatPanelHeader } from "@dreamlake/uikit";
import { Bookmark, Share2 } from "lucide-react";

export function ChatPanelActionStatesSpec() {
  const [saved, setSaved] = useState(false);
  return (
    <ChatPanelHeader
      title="Release review"
      actions={
        <>
          <ChatPanelAction
            label="Bookmark conversation"
            icon={<Bookmark size={15} />}
            aria-pressed={saved}
            value={saved}
            onClick={() => setSaved(!saved)}
          />
          <ChatPanelAction
            label="Share unavailable"
            icon={<Share2 size={15} />}
            disabled
          />
        </>
      }
    />
  );
}
