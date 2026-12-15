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

/** The host supplies the commands available in this conversation and handles selection. */
export interface ChatComposerCommands {
  scopeKey: string;
  options: readonly { name: string; description: string }[];
  /** Arguments are returned verbatim for the host to interpret. */
  onSelect: (name: string, args?: string) => void;
  /** Open the command list over an existing draft without editing it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  loading?: boolean;
  error?: string;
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
export function useComposerPicker(
  input: RefObject<HTMLTextAreaElement | null>,
  resources: ChatComposerResources | undefined,
  value: string,
  change: ((next: string) => void) | undefined,
  maxLength: number,
  commands?: ChatComposerCommands,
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
    | { scope: string; text: string; position: number; pickKind: boolean }
    | undefined
  >(undefined);
  const scope = JSON.stringify([resources?.scopeKey, commands?.scopeKey]);
  const options = resources?.options ?? [];
  const matches =
    selection && selection.scope === scope && selection.text === value;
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
  // Submission must stay blocked after a pointer down blurs the editor.
  // Keep paths, multiline Markdown and slashes inside sentences literal.
  const command =
    commands && /^\/([\p{L}\p{N}_-]*)(?:[ \t]+([^\r\n]*))?$/u.exec(value);
  const slash =
    matches &&
    commands &&
    (commands.open || (command && selection.start === value.length));
  const range = slash
    ? { kind: "/", query: command?.[1] ?? "", start: 0, end: value.length }
    : matches && resources
      ? matchResource(value, selection.start, selection.end, kinds)
      : null;
  const query = range?.query.toLowerCase() ?? "";
  const rows = !range
    ? []
    : range.kind === "/" && commands
      ? (commands.loading || commands.error ? [] : commands.options)
          .filter(({ name }) => name.toLowerCase().startsWith(query))
          .map(({ name, description }) => ({
            id: name,
            label: "/" + name,
            description,
            kind: "/",
          }))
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
      (!resources && !commands) ||
      !change ||
      node !== node.ownerDocument.activeElement ||
      node.matches(":disabled, [readonly]")
    )
      return;
    const next = {
      scope,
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
    if (slash) commands?.onOpenChange?.(false);
    dismissed.current = selection;
    setSelection(undefined);
  }
  useLayoutEffect(() => {
    setSelection(undefined);
    dismissed.current = undefined;
    caret.current = undefined;
  }, [scope]);
  useLayoutEffect(() => {
    if (!commands?.open || !input.current) return;
    dismissed.current = undefined;
    input.current.focus({ preventScroll: true });
    sync(input.current);
  }, [commands?.open, scope]);
  useLayoutEffect(() => {
    const pending = caret.current;
    const node = input.current;
    if (!pending || !node) return;
    caret.current = undefined;
    if (
      pending.text !== value ||
      pending.scope !== scope ||
      node.matches(":disabled,[readonly]")
    )
      return;
    node.focus({ preventScroll: true });
    node.setSelectionRange(pending.position, pending.position);
    // Only a kind selection (":memo[") needs a second menu. A completed
    // @mention would otherwise reopen itself and consume the next Enter.
    if (pending.pickKind) sync(node);
    else
      dismissed.current = {
        scope,
        text: value,
        start: pending.position,
        end: pending.position,
      };
  }, [value, scope]);
  useLayoutEffect(() => {
    const option =
      range && input.current?.ownerDocument.getElementById(id + "-" + selected);
    const list = option && option.parentElement;
    if (!option || !list) return;
    const row = option.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    const top =
      bounds.top +
      (list.firstElementChild?.getBoundingClientRect().height ?? 0);
    const bottom =
      bounds.bottom -
      (list.lastElementChild?.getBoundingClientRect().height ?? 0);
    if (row.top < top) list.scrollTop -= top - row.top;
    else if (row.bottom > bottom) list.scrollTop += row.bottom - bottom;
  }, [id, selected, selection]);
  function choose(row: (typeof rows)[number]) {
    const node = input.current;
    if (
      !node ||
      (!resources && !commands) ||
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
    if (!("insertText" in row)) {
      close();
      if (command?.[2] !== undefined) commands?.onSelect(row.id, command[2]);
      else commands?.onSelect(row.id);
      return;
    }
    const next =
      value.slice(0, range.start) + row.insertText + value.slice(range.end);
    if (next.length > maxLength) return;
    const position = range.start + row.insertText.length;
    close();
    if (next === value) node.setSelectionRange(position, position);
    else {
      caret.current = {
        scope,
        text: next,
        position,
        pickKind: range.kind === ":",
      };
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
      case "Home":
      case "End":
        if (!slash || !rows.length) return false;
        setActive(event.key === "Home" ? 0 : rows.length - 1);
        break;
      case "ArrowDown":
        if (rows.length) setActive((selected + 1) % rows.length);
        break;
      case "ArrowUp":
        if (rows.length) setActive((selected + rows.length - 1) % rows.length);
        break;
      case "Enter":
      case "Tab":
        if (!rows[selected]) {
          if (event.key === "Tab") return false;
        } else choose(rows[selected]);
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
      contentClassName="p-1"
      onDismiss={close}
    >
      <div
        id={id}
        role="listbox"
        aria-label={slash ? "Chat commands" : "Insert a resource"}
        className="max-h-[min(26rem,60vh)] overflow-auto overscroll-contain font-uikit-ui [scrollbar-width:thin]"
      >
        <div
          role="presentation"
          className="sticky top-0 z-1 mb-1 flex flex-col gap-[3px] border-b border-uikit-faint bg-uikit-bg px-2.5 pb-[11px] pt-[9px]"
        >
          <strong className="text-[12.5px] font-medium leading-[17px]">
            {slash
              ? "Chat commands"
              : range.kind === ":"
                ? "Insert a reference"
                : range.kind === "context"
                  ? "Choose a context"
                  : `Choose ${/^[aeiou]/.test(range.kind) ? "an" : "a"} ${range.kind}`}
          </strong>
          <span className="text-uikit-11 leading-[15px] text-uikit-muted">
            {range.kind === ":"
              ? "Keep typing to filter"
              : "Keep typing to search"}
          </span>
        </div>
        {rows.map((row, index) => (
          <button
            type="button"
            tabIndex={-1}
            role="option"
            key={row.id}
            id={id + "-" + index}
            aria-selected={selected === index}
            className="block min-h-9 w-full min-w-0 cursor-pointer rounded-md border-0 px-2.5 py-[7px] text-left font-uikit-ui text-[12.5px] leading-[17px] bg-transparent aria-selected:bg-uikit-ink-5 aria-selected:text-uikit-ink"
            onPointerMove={() => setActive(index)}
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
            {slash
              ? commands?.loading
                ? "Loading commands…"
                : commands?.error || "No matching commands"
              : "No accessible matches"}
          </p>
        )}
        <div
          role="presentation"
          className="sticky bottom-0 z-1 mt-[5px] flex gap-3.5 border-t border-uikit-faint bg-uikit-bg px-2.5 pb-[3px] pt-[9px] text-[10px] leading-4 text-uikit-muted"
        >
          {[
            ["↑↓", "Navigate"],
            ["↵", "Select"],
            ["esc", "Close"],
          ].map(([key, label]) => {
            return (
              <span key={key}>
                <kbd className="rounded-[3px] border border-uikit-faint px-[3px] py-px [font:inherit]">
                  {key}
                </kbd>{" "}
                {label}
              </span>
            );
          })}
        </div>
      </div>
    </ChatAnchoredPopup>
  );
  return {
    sync,
    close,
    keyDown,
    menu,
    command: !!command || !!commands?.open,
    listId: range ? id : undefined,
    activeId: range && rows.length ? id + "-" + selected : undefined,
  };
}
