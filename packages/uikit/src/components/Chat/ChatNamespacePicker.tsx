import { Check, Search } from "lucide-react";
import { useId, useState, useLayoutEffect, type RefObject } from "react";
import { ChatAnchoredPopup } from "./ChatAnchoredPopup";

export interface ChatNamespace {
  value: string;
  options: readonly { slug: string; name: string }[];
  onChange: (slug: string) => void;
  disabled?: boolean;
}

export function ChatNamespacePicker({
  namespace,
  trigger,
  editor,
  disabled,
}: {
  namespace: ChatNamespace;
  trigger: RefObject<HTMLButtonElement | null>;
  editor: RefObject<HTMLTextAreaElement | null>;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const id = useId();
  const { options, value, onChange } = namespace;
  const matches = options.filter(({ slug, name }) =>
    (slug + " " + name).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const active = Math.min(index, matches.length - 1);
  useLayoutEffect(() => {
    setOpen(false);
  }, [disabled, value]);
  useLayoutEffect(() => {
    if (open)
      trigger.current?.ownerDocument
        .getElementById(id + "-" + active)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [open, id, active, trigger]);
  function finish(slug?: string) {
    setOpen(false);
    if (slug && slug !== value) onChange(slug);
    editor.current?.focus({ preventScroll: true });
  }
  return (
    <>
      <button
        type="button"
        ref={trigger}
        disabled={disabled}
        aria-label={"Workspace: " + value}
        title={"Switch namespace · Backspace at the start of your message"}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className="inline-flex max-w-full cursor-pointer items-baseline gap-0.5 rounded-[4px] border-0 bg-transparent px-1 align-top text-uikit-muted hover:bg-uikit-ink-5 hover:text-uikit-ink focus-visible:outline-1 focus-visible:-outline-offset-1 aria-expanded:bg-uikit-ink-5 disabled:cursor-default"
        onClick={() => {
          setQuery("");
          setIndex(
            Math.max(
              0,
              options.findIndex((o) => o.slug === value),
            ),
          );
          setOpen(!open);
        }}
      >
        @<span className="truncate">{value}</span>
      </button>
      {open && !disabled && (
        <ChatAnchoredPopup
          anchor={trigger}
          placement="top-start"
          className="w-72"
          contentClassName="p-1"
          onReady={(node) =>
            node.querySelector("input")?.focus({ preventScroll: true })
          }
          onDismiss={() => setOpen(false)}
        >
          <div className="flex items-center gap-2 border-b border-uikit-faint px-2 text-uikit-muted">
            <Search size={14} aria-hidden />
            <input
              role="combobox"
              aria-label="Find namespace"
              aria-expanded
              aria-controls={id}
              aria-autocomplete="list"
              aria-activedescendant={
                active >= 0 ? id + "-" + active : undefined
              }
              autoComplete="off"
              placeholder="Find namespace…"
              className="h-9 min-w-0 flex-1 border-0 bg-transparent text-uikit-13 text-uikit-ink focus:outline-none"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setIndex(0);
              }}
              onKeyDown={(e) => {
                if (
                  e.nativeEvent.isComposing ||
                  e.nativeEvent.keyCode === 229
                ) {
                  e.stopPropagation();
                  return;
                }
                if (e.key === "Escape") finish();
                else if (e.key === "Enter") {
                  if (active >= 0) finish(matches[active].slug);
                } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  if (matches.length)
                    setIndex(
                      (active +
                        matches.length +
                        (e.key === "ArrowDown" ? 1 : -1)) %
                        matches.length,
                    );
                } else return;
                e.preventDefault();
                e.stopPropagation();
              }}
            />
          </div>
          <div className="px-2 pb-1 pt-2 text-uikit-11 text-uikit-muted">
            Work in
          </div>
          <div
            id={id}
            role="listbox"
            aria-label="Namespaces"
            className="max-h-48 overflow-auto"
          >
            {matches.map(({ slug, name }, i) => (
              <button
                type="button"
                key={slug}
                id={id + "-" + i}
                role="option"
                aria-selected={slug === value}
                tabIndex={-1}
                data-active={i === active}
                className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2 text-left text-uikit-12 data-[active=true]:bg-uikit-ink-5"
                onPointerMove={() => setIndex(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => finish(slug)}
              >
                <span className="truncate">@{slug}</span>
                <span className="truncate text-uikit-muted">{name}</span>
                {slug === value && (
                  <Check className="ms-auto shrink-0" size={14} aria-hidden />
                )}
              </button>
            ))}
          </div>
          {!matches.length && (
            <div
              role="status"
              className="px-2 py-2 text-uikit-12 text-uikit-muted"
            >
              No matching namespaces
            </div>
          )}
        </ChatAnchoredPopup>
      )}
    </>
  );
}
