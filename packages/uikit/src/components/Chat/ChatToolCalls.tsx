import { useState } from "react";
import { cn } from "../../lib/utils";
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../Collapsible";
import { ChatHoverSurface } from "./ChatHoverSurface";
import { ToolCall } from "./ToolCall";
import { AgentDetails } from "./AgentDetails";
import { chatDisclosureStyle, chatItemStyle } from "./chatItemStyles";
import type { ChatActivityItem } from "./types";

/** One attempt. The host supplies only fields the viewer may inspect. */
export interface ChatToolCall extends Pick<
  ChatActivityItem,
  "id" | "label" | "status" | "progress" | "detail"
> {
  name?: string;
  latencyMs?: number;
  input?: string;
  result?: string;
}
export interface ChatToolCallsProps {
  calls: readonly ChatToolCall[];
  defaultOpen?: boolean;
  /** Use within a parent disclosure that already shows the call count. */
  expanded?: boolean;
}

function Receipt({ call }: { call: ChatToolCall }) {
  const item: ChatActivityItem = { ...call, kind: "tool" };
  const timing =
    typeof call.latencyMs === "number" &&
    Number.isFinite(call.latencyMs) &&
    call.latencyMs >= 0;
  const hasDetail =
    call.name || timing || call.input || call.result || call.detail?.trim();
  return (
    <ToolCall item={item}>
      {hasDetail ? (
        <AgentDetails item={item} inline>
          {(call.name || timing) && (
            <div className="flex flex-wrap justify-between gap-x-2 font-uikit-mono text-uikit-11 text-uikit-muted">
              {call.name && <code>{call.name}</code>}
              {timing && <span>{call.latencyMs} ms</span>}
            </div>
          )}
          {call.input && <Payload label="Input" text={call.input} />}
          {call.result && <Payload label="Result" text={call.result} />}
        </AgentDetails>
      ) : null}
    </ToolCall>
  );
}

function Payload({ label, text }: { label: string; text: string }) {
  return (
    <div className="mt-2 min-w-0">
      <div className="mb-1 font-medium">{label}</div>
      <pre
        className="m-0 max-h-56 overflow-auto overscroll-contain whitespace-pre-wrap rounded-md bg-uikit-ink-5 px-2.5 py-2 font-uikit-mono text-uikit-11 leading-4"
        tabIndex={0}
        aria-label={label}
      >
        {text}
      </pre>
    </div>
  );
}

/** A flat list of calls. It needs neither a reasoning record nor an agent tree. */
export function ChatToolCalls({
  calls,
  defaultOpen = false,
  expanded = false,
}: ChatToolCallsProps) {
  const [local, setOpen] = useState(defaultOpen);
  if (!calls.length) return null;
  const open = expanded || local;
  const failed = calls.filter((call) =>
    ["failed", "uncertain", "cancelled", "interrupted"].includes(call.status),
  ).length;
  const working = calls.some(
    (call) => call.status === "running" || call.status === "pending",
  );
  return (
    <ChatHoverSurface>
      <Collapsible
        data-chat-tool-calls=""
        open={open}
        onOpenChange={setOpen}
        className="min-w-0 text-uikit-ink"
      >
        {!expanded && (
          <CollapsibleTrigger
            className={cn(
              chatDisclosureStyle,
              chatItemStyle,
              failed ? "text-[var(--tone-amber-text)]" : "text-uikit-muted",
            )}
          >
            <span>
              {calls.length} tool {calls.length === 1 ? "call" : "calls"}
              {failed
                ? ` · ${failed} ${failed === 1 ? "needs" : "need"} attention`
                : ""}
              {working ? " · working…" : ""}
            </span>
            <CollapsibleChevron size={12} />
          </CollapsibleTrigger>
        )}
        <CollapsibleContent>
          {open && (
            <ul
              aria-label="Tool calls"
              className={cn(
                "m-0 grid min-w-0 list-none gap-1 p-0",
                !expanded && "ms-1.5 border-s border-current/15 ps-3 py-1",
              )}
            >
              {calls.map((call) => (
                <li key={call.id} className="min-w-0">
                  <Receipt call={call} />
                </li>
              ))}
            </ul>
          )}
        </CollapsibleContent>
      </Collapsible>
    </ChatHoverSurface>
  );
}
