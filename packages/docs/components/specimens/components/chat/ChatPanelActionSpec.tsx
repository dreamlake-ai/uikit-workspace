import { useState } from "react";
import { History } from "lucide-react";
import { ChatPanelAction } from "@dreamlake/uikit";

export function ChatPanelActionSpec() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ChatPanelAction
        label="Recent conversations"
        icon={<History size={15} />}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      />
      {open && <p className="text-uikit-13">PR and test review · Today</p>}
    </>
  );
}
