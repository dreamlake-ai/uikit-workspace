import { ChatHoverSurface } from "./ChatHoverSurface";
import type { ReactNode } from "react";

export interface AgentChatToolbarProps {
  beforeNamespace?: ReactNode;
  namespace?: string | null;
  status?: ReactNode;
  controlsId?: string;
  hideControls?: boolean;
  children?: ReactNode;
}

/** Use the Built-in Agent's 24 × 20 px icon button in the composer toolbar. */
export function agentChatToolbarButtonClass(active?: boolean) {
  return `inline-flex items-center justify-center h-[20px] w-[24px] rounded-[4px] border-none p-0 cursor-pointer bg-uikit-bg transition-[color,opacity] duration-[120ms] disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color-mix(in_srgb,var(--ink)_40%,transparent)] ${
    active
      ? "text-uikit-ink opacity-100"
      : "text-uikit-muted opacity-70 hover:text-uikit-ink hover:opacity-100"
  }`;
}

export function AgentChatToolbar({
  beforeNamespace,
  namespace,
  status,
  controlsId,
  hideControls,
  children,
}: AgentChatToolbarProps) {
  return (
    <>
      {beforeNamespace}
      {namespace && (
        <span
          role="status"
          aria-label={`Agent namespace: ${namespace}`}
          title="Acting namespace for this conversation only. Use /su <namespace> to switch."
          className="rounded border border-uikit-faint px-2 py-1 text-uikit-11 text-uikit-muted"
        >
          Resources · {namespace}
        </span>
      )}
      {status}
      <ChatHoverSurface>
        <div
          className="flex w-full flex-wrap items-center gap-[6px]"
          role="group"
          aria-label="Agent capabilities"
          id={controlsId}
          hidden={hideControls}
          data-agent-toolbar
        >
          {children}
        </div>
      </ChatHoverSurface>
    </>
  );
}
