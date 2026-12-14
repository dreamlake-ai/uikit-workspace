import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
  type KeyboardEvent,
} from "react";
import { ChatAnchoredPopup } from "./ChatAnchoredPopup";

export interface ChatComposerResource {
  id: string;
  /** Use context for @ mentions or a directive name such as memo or artifact. */
  kind: string;
  label: string;
  description?: string;
  /** Complete, authorized reference text to insert into the draft. */
  insertText: string;
}
export interface ChatComposerResources {
  /** Change when the conversation, account, or access scope changes. */
  scopeKey: string;
  options: readonly ChatComposerResource[];
}

interface Range {
  start: number;
  end: number;
  query: string;
  kind: string;
}

function matchResource(
  text: string,
  start: number,
  end: number,
  kinds: string[],
): Range | null {
  const before = text.slice(0, start);
  const line = before.slice(before.lastIndexOf("\n") + 1);
  const fences = before.match(/^(?: {0,3})(?:`{3,}|~{3,})/gm);
  if ((fences?.length ?? 0) % 2 || (line.match(/(?<!\\)`+/g)?.length ?? 0) % 2)
    return null;
  const at = /(?:^|[\s(])(@[\p{L}\p{N}_.-]*)$/u.exec(line);
  if (at)
    return {
      start: start - at[1].length,
      end,
      query: at[1].slice(1),
      kind: "context",
    };
  const colon =
    /(?:^|[\s(])(:([a-z-]*)(?:\[([^\]\n]*)|[ \t]+([^\[\]\n]*))?)$/i.exec(line);
  if (!colon) return null;
  const name = colon[2].toLowerCase();
  const kind = name === "note" ? "memo" : name;
  const isKind = kinds.includes(kind);
  if ((colon[3] !== undefined || colon[4] !== undefined) && !isKind)
    return null;
  const from = start - colon[1].length;
  if (colon[3] !== undefined) {
    const rest = /^[^\[\]\n]*\]/.exec(text.slice(end));
    if (rest) {
      end += rest[0].length;
      if (text[end] === "{") return null;
    }
  }
  return {
    start: from,
    end,
    query: isKind ? (colon[3] ?? colon[4] ?? "") : name,
    kind: isKind ? kind : ":",
  };
}

/** Keep keyboard focus in the editor and replace only the active reference. */
export function useChatComposerResources(
  input: RefObject<HTMLTextAreaElement | null>,
  resources: ChatComposerResources | undefined,
  value: string,
  change: ((next: string) => void) | undefined,
  maxLength: number,
) {
  const id = useId();
  const [selection, setSelection] = useState<{
    scope: string;
    text: string;
    start: number;
    end: number;
  }>();
  const [active, setActive] = useState(0);
  const dismissed = useRef<typeof selection>(undefined);
  const caret = useRef<
    { scope: string; text: string; position: number } | undefined
  >(undefined);
  const options = resources?.options ?? [];
  const matches =
    selection &&
    resources &&
    selection.scope === resources.scopeKey &&
    selection.text === value;
  const kinds = matches
    ? [
        ...new Set(
          options
            .map((row) => row.kind)
            .filter(
              (kind) => kind !== "context" && /^[a-z][a-z-]*$/.test(kind),
            ),
        ),
      ]
    : [];
  const range = matches
    ? matchResource(value, selection.start, selection.end, kinds)
    : null;
  const query = range?.query.toLowerCase() ?? "";
  const rows = !range
    ? []
    : range.kind === ":"
      ? kinds
          .filter((kind) => kind.startsWith(query))
          .map((kind) => ({
            id: kind,
            kind,
            label: kind === "memo" ? "Memo" : kind,
            description: "Search accessible " + kind + "s",
            insertText: ":" + kind + "[",
          }))
      : options.filter(
          (row) =>
            row.kind === range.kind &&
            (row.label + " " + row.id + " " + (row.description ?? ""))
              .toLowerCase()
              .includes(query),
        );
  const selected = Math.min(active, Math.max(0, rows.length - 1));
  function sync(node: HTMLTextAreaElement) {
    if (
      !resources ||
      !change ||
      node !== node.ownerDocument.activeElement ||
      node.matches(":disabled, [readonly]")
    )
      return;
    const next = {
      scope: resources.scopeKey,
      text: node.value,
      start: node.selectionStart,
      end: node.selectionEnd,
    };
    const same = (prev: typeof selection) =>
      prev &&
      prev.scope === next.scope &&
      prev.text === next.text &&
      prev.start === next.start &&
      prev.end === next.end;
    if (same(dismissed.current) || same(selection)) return;
    dismissed.current = undefined;
    setSelection(next);
    setActive(0);
  }
  function close() {
    dismissed.current = selection;
    setSelection(undefined);
  }
  useLayoutEffect(() => {
    setSelection(undefined);
    dismissed.current = undefined;
    caret.current = undefined;
  }, [resources?.scopeKey]);
  useLayoutEffect(() => {
    const pending = caret.current;
    const node = input.current;
    if (!pending || !node) return;
    caret.current = undefined;
    if (
      pending.text !== value ||
      pending.scope !== resources?.scopeKey ||
      node.matches(":disabled,[readonly]")
    )
      return;
    node.focus({ preventScroll: true });
    node.setSelectionRange(pending.position, pending.position);
    sync(node);
  }, [value, resources?.scopeKey]);
  useLayoutEffect(() => {
    const option =
      range && input.current?.ownerDocument.getElementById(id + "-" + selected);
    const list = option && option.parentElement;
    if (!option || !list) return;
    const row = option.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    if (row.top < bounds.top) list.scrollTop -= bounds.top - row.top;
    else if (row.bottom > bounds.bottom)
      list.scrollTop += row.bottom - bounds.bottom;
  }, [id, selected, selection]);
  function choose(row: (typeof rows)[number]) {
    const node = input.current;
    if (
      !node ||
      !resources ||
      !range ||
      !change ||
      !selection ||
      node.matches(":disabled, [readonly]") ||
      node.closest("[hidden], [inert]")
    )
      return;
    if (
      node.value !== value ||
      node.selectionStart !== selection.start ||
      node.selectionEnd !== selection.end
    )
      return;
    const next =
      value.slice(0, range.start) + row.insertText + value.slice(range.end);
    if (next.length > maxLength) return;
    const position = range.start + row.insertText.length;
    close();
    if (next === value) node.setSelectionRange(position, position);
    else {
      caret.current = { scope: resources.scopeKey, text: next, position };
      change(next);
    }
  }
  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      !range ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.defaultPrevented
    )
      return false;
    switch (event.key) {
      case "Escape":
        close();
        break;
      case "ArrowDown":
        if (rows.length) setActive((selected + 1) % rows.length);
        break;
      case "ArrowUp":
        if (rows.length) setActive((selected + rows.length - 1) % rows.length);
        break;
      case "Enter":
      case "Tab":
        if (rows[selected]) choose(rows[selected]);
        break;
      default:
        return false;
    }
    event.preventDefault();
    event.stopPropagation();
    return true;
  }
  const menu = range && (
    <ChatAnchoredPopup
      anchor={input}
      placement="top-start"
      showArrow
      className="w-80"
      onDismiss={close}
    >
      <div
        id={id}
        role="listbox"
        aria-label="Insert a resource"
        className="max-h-60 overflow-auto overscroll-contain p-1"
      >
        {rows.map((row, index) => (
          <button
            type="button"
            tabIndex={-1}
            role="option"
            key={row.id}
            id={id + "-" + index}
            aria-selected={selected === index}
            className="block min-h-9 w-full min-w-0 cursor-pointer rounded-md border-0 px-2.5 py-[7px] text-left font-uikit-ui text-[12.5px] leading-[17px] hover:bg-uikit-ink-5 aria-selected:bg-[color-mix(in_srgb,var(--accent)_12%,transparent)]"
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => choose(row)}
          >
            <span className="block truncate">{row.label}</span>
            {row.description && (
              <span className="block truncate text-uikit-11 opacity-70">
                {row.description}
              </span>
            )}
          </button>
        ))}
        {!rows.length && (
          <p
            role="status"
            className="m-0 px-2 py-1.5 text-uikit-12 text-uikit-muted"
          >
            No accessible matches
          </p>
        )}
      </div>
    </ChatAnchoredPopup>
  );
  return {
    sync,
    close,
    keyDown,
    menu,
    listId: range ? id : undefined,
    activeId: range && rows.length ? id + "-" + selected : undefined,
  };
}
