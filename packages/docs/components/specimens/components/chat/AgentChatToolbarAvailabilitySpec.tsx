import { useId, useState } from "react";
import { Eye, Mic, SlidersHorizontal } from "lucide-react";
import {
  AgentChatToolbar,
  ChatComposer,
  ChatComposerChoice,
  ChatQuote,
  agentChatToolbarButtonClass,
} from "@dreamlake/uikit";

export function AgentChatToolbarAvailabilitySpec() {
  const [show, setShow] = useState(false);
  const id = useId();
  return (
    <ChatComposer
      value=""
      placeholder="Write a message…"
      context="@release"
      actions={
        <button
          type="button"
          title="Composer options"
          aria-label="Composer options"
          aria-expanded={show}
          aria-controls={id}
          className={agentChatToolbarButtonClass(show)}
          onClick={() => setShow(!show)}
        >
          <SlidersHorizontal size={13} aria-hidden />
        </button>
      }
      toolbar={
        <AgentChatToolbar
          controlsId={id}
          hideControls={!show}
          beforeNamespace={
            <ChatQuote title="Release checks" lines={[10, 12]} readOnly />
          }
          status={
            <span role="status" className="text-uikit-11 text-uikit-muted">
              Offline · reconnecting…
            </span>
          }
        >
          <ChatComposerChoice
            label="Permissions"
            value="read"
            compact
            icon={<Eye size={13} aria-hidden />}
            options={[{ value: "read", label: "Read only" }]}
            triggerLabel="Permissions: Read only"
            triggerClassName={agentChatToolbarButtonClass()}
            disabled
          />
          <button
            type="button"
            aria-label="Voice input"
            className={agentChatToolbarButtonClass()}
            disabled
          >
            <Mic size={13} aria-hidden />
          </button>
        </AgentChatToolbar>
      }
    />
  );
}
