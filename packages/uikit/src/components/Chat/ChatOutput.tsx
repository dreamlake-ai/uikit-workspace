import { ChatHoverSurface } from "./ChatHoverSurface";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { chatItemStyle } from "./chatItemStyles";
import { cn } from "../../lib/utils";
import { Tabs, TabsList, TabsTrigger } from "../Tabs";

export type ChatOutputView = "result" | "source";
export interface ChatOutputProps extends Omit<
  ComponentProps<"section">,
  "title" | "defaultValue"
> {
  title: string;
  source?: string;
  sourceHeader?: ReactNode;
  /** A host can supply syntax highlighting for the authorized, literal source. */
  renderSource?: (source: string) => ReactNode;
  status?: string;
  value?: ChatOutputView;
  defaultValue?: ChatOutputView;
  onValueChange?: (view: ChatOutputView) => void;
  resultLabel?: string;
  sourceLabel?: string;
  /** Follow appended literal output while the reader is at its bottom edge. */
  follow?: boolean;
  actions?: ReactNode;
}
export function ChatOutput({
  title,
  children,
  source,
  sourceHeader,
  renderSource,
  status,
  value,
  defaultValue = "result",
  onValueChange,
  resultLabel = "Result",
  sourceLabel = "Source",
  follow = false,
  actions,
  className,
  ...props
}: ChatOutputProps) {
  const [local, setLocal] = useState(defaultValue);
  const [sourceVisited, setSourceVisited] = useState(false);
  const id = useId();
  const text = useRef<HTMLPreElement>(null);
  const atEnd = useRef(true);
  const both = children != null && source !== undefined;
  const current = both
    ? (value ?? local)
    : source !== undefined
      ? "source"
      : "result";
  useLayoutEffect(() => {
    if (current === "source" && !sourceVisited) setSourceVisited(true);
  }, [current, sourceVisited]);
  useLayoutEffect(() => {
    if (follow && current === "source" && atEnd.current && text.current)
      text.current.scrollTop = text.current.scrollHeight;
  }, [follow, current, source]);
  function select(next: string) {
    if (next !== "source" && next !== "result") return;
    if (value === undefined) setLocal(next);
    onValueChange?.(next);
  }
  return (
    <section
      aria-label={title}
      {...props}
      className={cn(
        "min-w-0 text-uikit-13 [overflow-wrap:anywhere]",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-baseline gap-2">
        <h4 className="m-0 font-medium">{title}</h4>
        {actions}
      </div>
      {status && (
        <p role="status" className="my-1 text-uikit-12 text-uikit-muted">
          {status}
        </p>
      )}
      {both && (
        <Tabs value={current} onValueChange={select}>
          <ChatHoverSurface>
            <TabsList
              aria-label={title + " format"}
              className="gap-1 border-b-0"
              onKeyDown={(event) => {
                if (
                  !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                    event.key,
                  )
                )
                  return;
                event.preventDefault();
                event.stopPropagation();
                const next =
                  event.key === "Home"
                    ? "result"
                    : event.key === "End"
                      ? "source"
                      : current === "result"
                        ? "source"
                        : "result";
                select(next);
                event.currentTarget
                  .querySelector<HTMLButtonElement>(
                    '[id="' + id + "-" + next + '"]',
                  )
                  ?.focus({ preventScroll: true });
              }}
            >
              {(["result", "source"] as const).map((view) => (
                <TabsTrigger
                  key={view}
                  value={view}
                  className={cn(
                    chatItemStyle,
                    "rounded-sm px-1.5 py-1 pointer-coarse:min-h-9",
                  )}
                  id={id + "-" + view}
                  aria-controls={id + "-" + view + "-panel"}
                  tabIndex={view === current ? 0 : -1}
                >
                  {view === "result" ? resultLabel : sourceLabel}
                </TabsTrigger>
              ))}
            </TabsList>
          </ChatHoverSurface>
        </Tabs>
      )}
      {children != null && (
        <div
          role={both ? "tabpanel" : undefined}
          id={id + "-result-panel"}
          aria-labelledby={both ? id + "-result" : undefined}
          hidden={current !== "result"}
          className="min-w-0 py-1 [&[hidden]]:hidden"
        >
          {children}
        </div>
      )}
      {source !== undefined && (
        <div
          role={both ? "tabpanel" : undefined}
          id={id + "-source-panel"}
          aria-labelledby={both ? id + "-source" : undefined}
          hidden={current !== "source"}
          className="[&[hidden]]:hidden"
        >
          {(current === "source" || sourceVisited) && (
            <>
              {sourceHeader}
              {renderSource ? (
                renderSource(source)
              ) : (
                <pre
                  ref={text}
                  aria-label={sourceLabel}
                  tabIndex={0}
                  className="m-0 max-h-64 min-w-0 overflow-auto overscroll-contain whitespace-pre-wrap break-words rounded-md bg-uikit-ink-5 p-2 font-uikit-mono text-uikit-12"
                  onScroll={(e) => {
                    const node = e.currentTarget;
                    atEnd.current =
                      node.scrollHeight - node.scrollTop - node.clientHeight <
                      24;
                  }}
                >
                  {source}
                </pre>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
