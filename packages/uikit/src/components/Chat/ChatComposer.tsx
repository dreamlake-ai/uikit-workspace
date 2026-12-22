import {
  AgentChatToolbar,
  agentChatToolbarButtonClass,
} from "./AgentChatToolbar";
import { ChatNamespacePicker, type ChatNamespace } from "./ChatNamespacePicker";
import { ChatComposerChoice } from "./ChatComposerChoice";
import { useComposedRef } from "../../lib/useModalPresence";
import { chatHoverItem } from "./chatItemStyles";
import {
  ChatComposerPermissions,
  ComposerPending,
  type ChatComposerPermissionsProps,
} from "./ChatComposerPermissions";
import {
  useComposerPicker,
  type ChatComposerResources,
  type ChatComposerCommands,
} from "./ChatComposerResources";
import { ChatHoverSurface } from "./ChatHoverSurface";
import { CornerDownLeft, ListPlus, Square } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";

export interface ChatComposerProps extends Omit<
  ComponentProps<"fieldset">,
  "onChange" | "onSubmit"
> {
  readOnly?: boolean;
  /** The host supplies field-sizing: content and its own height limits. */
  nativeFieldSizing?: boolean;
  inputRef?: ComponentProps<"textarea">["ref"];
  value?: string;
  onValueChange?: (value: string) => void;
  onSend?: () => void;
  onStop?: () => void;
  onQueue?: () => void;
  status?: "idle" | "submitting" | "streaming";
  maxLength?: number;
  beforeInput?: ReactNode;
  /** Shared compact row above the editor, for activity, model and usage hints. */
  eyebrowLeading?: ReactNode;
  eyebrowTrailing?: ReactNode;
  /** Optional row between the eyebrow and the filled editor. */
  aboveEditor?: ReactNode;
  /** Fixed control inside the editor cell's top-right; content reserves inline space. */
  inputTrailing?: ReactNode;
  overlays?: ReactNode;
  menus?: ReactNode;
  footer?: ReactNode;
  sendLabel?: string;
  busy?: boolean;
  /** Use this override when an attachment alone can be sent. */
  canSend?: boolean;
  placeholder?: string;
  namespace?: ChatNamespace;
  context?: ReactNode;
  /** Reserve room on every line for a fixed context control. */
  contextPlacement?: "first-line" | "gutter";
  attachments?: ReactNode;
  toolbar?: ReactNode;
  permissions?: ChatComposerPermissionsProps;
  resources?: ChatComposerResources;
  commands?: ChatComposerCommands;
  actions?: ReactNode;
  /** Bottom-row content before the trailing history/send controls. */
  footerLeading?: ReactNode;
  /** Bottom-row content immediately before the built-in send control. */
  footerTrailing?: ReactNode;
  /** Override or hide the built-in status label without changing send behavior. */
  statusLabel?: ReactNode | null;
}
export function ChatComposer({
  children,
  readOnly = false,
  disabled = false,
  value,
  inputRef,
  nativeFieldSizing = false,
  onValueChange,
  onSend,
  onStop,
  busy = false,
  status = busy ? "streaming" : "idle",
  onQueue,
  maxLength = 8000,
  beforeInput,
  eyebrowLeading,
  eyebrowTrailing,
  aboveEditor,
  inputTrailing,
  overlays,
  menus,
  footer,
  sendLabel = "Send message",
  canSend = !!value?.trim(),
  placeholder,
  toolbar,
  permissions,
  resources,
  commands,
  actions,
  footerLeading,
  footerTrailing,
  statusLabel,
  attachments,
  namespace,
  context: customContext,
  contextPlacement = namespace ? "gutter" : "first-line",
  className,
  ...props
}: ChatComposerProps) {
  const contextId = useId();
  const composing = useRef(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const context = namespace ? (
    <ChatNamespacePicker
      namespace={namespace}
      trigger={trigger}
      editor={input}
      disabled={
        !!(
          namespace.disabled ||
          status !== "idle" ||
          disabled ||
          readOnly ||
          !namespace.options.length
        )
      }
    />
  ) : (
    customContext
  );
  const editorRef = useComposedRef(input, inputRef);
  const prefix = useRef<HTMLSpanElement>(null);
  const custom = children != null;
  const saved = !custom && value == null;
  const hasEditor = !custom && !saved;
  // A host can pass fresh JSX for the same prefix on every stream update.
  // When size observation is unavailable, remeasure the changed slot on render.
  const measuredContext =
    typeof ResizeObserver === "undefined" ? context : context != null;
  function alignContextWithScroll() {
    const label = prefix.current;
    if (label && input.current) {
      label.style.transform =
        contextPlacement === "gutter"
          ? ""
          : `translateY(${-input.current.scrollTop}px)`;
    }
  }
  useLayoutEffect(() => {
    const element = input.current,
      label = prefix.current;
    if (!element) return;
    element.style.textIndent = "";
    element.style.paddingInlineStart = "";
    if (!label) return;
    let previousFont: string | undefined;
    const align = (onlyIfFontChanged = false) => {
      const style = getComputedStyle(element);
      const { font, fontFamily, fontSize, lineHeight, letterSpacing } = style;
      const signature = [
        font,
        fontFamily,
        fontSize,
        lineHeight,
        letterSpacing,
      ].join("\n");
      if (onlyIfFontChanged && signature === previousFont) return;
      if (signature !== previousFont) {
        previousFont = signature;
        label.style.font = font;
        label.style.fontFamily = fontFamily;
        label.style.fontSize = fontSize;
        label.style.lineHeight = lineHeight;
        label.style.letterSpacing = letterSpacing;
      }
      const gap = (parseFloat(fontSize) || 12) / 2;
      const inset = `${label.getBoundingClientRect().width + gap}px`;
      if (contextPlacement === "gutter")
        element.style.paddingInlineStart = inset;
      else element.style.textIndent = inset;
    };
    align();
    alignContextWithScroll();
    const measure = () => align();
    const checkFont = () => align(true);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    observer?.observe(label);
    observer?.observe(element);
    // An inherited or host-selected font can change while both boxes stay fixed.
    // Watch the direct ancestors' attributes, never the transcript subtree.
    const attributes =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(checkFont)
        : null;
    for (let node: Element | null = element; node; node = node.parentElement) {
      attributes?.observe(node, { attributes: true });
    }
    const fonts = element.ownerDocument.fonts;
    fonts?.addEventListener("loadingdone", measure);
    const view = element.ownerDocument.defaultView;
    view?.addEventListener("resize", checkFont);
    return () => {
      observer?.disconnect();
      attributes?.disconnect();
      fonts?.removeEventListener("loadingdone", measure);
      view?.removeEventListener("resize", checkFont);
    };
  }, [hasEditor, measuredContext, contextPlacement]);
  useLayoutEffect(() => {
    const node = input.current;
    if (!node) return;
    // Reading scrollHeight forces synchronous layout on every keystroke.
    // Only skip it when the host and browser can both size this editor.
    if (
      nativeFieldSizing &&
      globalThis.CSS?.supports?.("field-sizing", "content")
    ) {
      node.style.removeProperty("height");
      // Reading scrollTop here forces style/layout after each controlled input update.
      // Native scroll events also cover offset changes when content grows or clamps.
      return;
    }
    node.style.height = "auto";
    node.style.height = `${Math.min(240, Math.max(84, node.scrollHeight))}px`;
    alignContextWithScroll();
  }, [hasEditor, value, nativeFieldSizing]);
  const inactive = disabled || readOnly || saved;
  const editable = !inactive && !!onValueChange;
  const picker = useComposerPicker(
    input,
    hasEditor && editable ? resources : undefined,
    value ?? "",
    onValueChange,
    maxLength,
    hasEditor && editable ? commands : undefined,
  );
  const pending = status !== "idle";
  const submit =
    !inactive && !picker.command && canSend && (pending ? onQueue : onSend);
  const click = submit || (!inactive && pending ? onStop : undefined);
  const actionLabel = pending
    ? submit
      ? "Queue message"
      : "Stop response"
    : sendLabel;
  const inputPlaceholder =
    placeholder ??
    (saved
      ? "Saved conversation · read only"
      : pending
        ? "Steer the agent…"
        : "Write a message…");
  const slotLayout =
    eyebrowLeading != null ||
    eyebrowTrailing != null ||
    inputTrailing != null ||
    footerLeading != null ||
    footerTrailing != null ||
    statusLabel !== undefined;
  const resolvedStatusLabel =
    statusLabel === undefined
      ? status === "streaming"
        ? "Responding…"
        : status === "submitting"
          ? "Thinking…"
          : ""
      : statusLabel;
  return (
    <fieldset
      data-chat-composer-root=""
      disabled={inactive}
      aria-label={saved || readOnly ? "Read-only composer" : "Message composer"}
      className={cn("relative m-0 min-w-0 border-0 p-0", className)}
      {...props}
    >
      {custom ? (
        <div className="contents" inert={inactive}>
          {children}
        </div>
      ) : saved ? (
        <textarea
          aria-label={inputPlaceholder}
          placeholder={inputPlaceholder}
          value=""
          readOnly
          disabled
          rows={1}
          className="block min-h-10 w-full resize-none rounded-md border border-uikit-faint bg-uikit-bg px-3 py-2 font-uikit-ui text-uikit-13 text-uikit-muted"
        />
      ) : (
        <div className="composer-root flex min-h-0 min-w-0 shrink justify-center px-[11px] pb-[11px] pt-1">
          {overlays && (
            <div className="contents" inert={inactive}>
              {overlays}
            </div>
          )}
          <div
            data-composer-shell=""
            className="relative flex min-h-0 w-full min-w-0 flex-col gap-1.5"
          >
            {beforeInput && (
              <div className="contents" inert={inactive}>
                {beforeInput}
              </div>
            )}
            {(eyebrowLeading != null || eyebrowTrailing != null) && (
              <div
                data-chat-composer-slot="eyebrow"
                inert={inactive}
                className="flex min-w-0 shrink-0 items-center justify-between gap-3 px-1 text-uikit-12 leading-5 text-uikit-muted"
              >
                <div
                  data-chat-composer-slot="eyebrow-leading"
                  className="empty:hidden min-w-0 max-w-full shrink truncate"
                >
                  {eyebrowLeading}
                </div>
                {eyebrowTrailing != null && (
                  <div
                    data-chat-composer-slot="eyebrow-trailing"
                    className="empty:hidden min-w-0 max-w-[40%] shrink truncate text-end"
                  >
                    {eyebrowTrailing}
                  </div>
                )}
              </div>
            )}
            {aboveEditor != null && (
              <div
                data-chat-composer-slot="above-editor"
                className="contents"
                inert={inactive}
              >
                {aboveEditor}
              </div>
            )}
            <div
              data-chat-editor-surface=""
              className="relative min-w-0 rounded-[10px] bg-uikit-ink-5 px-[14px] pb-2.5 pt-3 text-uikit-ink has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:-outline-offset-2 has-[textarea:focus-visible]:outline-uikit-accent"
            >
              {inputTrailing != null && (
                <div
                  data-chat-composer-slot="input-trailing"
                  inert={inactive}
                  className="absolute end-[14px] top-3 z-[3]"
                >
                  {inputTrailing}
                </div>
              )}
              {(permissions || toolbar != null) && (
                <div
                  role="group"
                  aria-label="Composer tools"
                  inert={inactive}
                  className={cn(
                    "mb-2 flex min-w-0 flex-wrap items-center gap-1.5",
                    inputTrailing != null && "pe-8",
                  )}
                >
                  <ComposerPending.Provider value={pending}>
                    {toolbar}
                  </ComposerPending.Provider>
                  {permissions && (
                    <ChatComposerPermissions
                      {...permissions}
                      disabled={inactive || pending || permissions.disabled}
                    />
                  )}
                </div>
              )}
              {attachments != null && (
                <div
                  role="group"
                  aria-label="Attachments"
                  inert={inactive}
                  className={cn(
                    "mb-2 flex flex-wrap gap-1",
                    inputTrailing != null && "pe-8",
                  )}
                >
                  {attachments}
                </div>
              )}
              <div
                data-chat-editor-input=""
                data-chat-composer-slot="input"
                className="relative min-h-0 min-w-0"
              >
                {context != null && (
                  <div className="pointer-events-none absolute inset-0 z-[2] overflow-clip">
                    <span
                      id={contextId}
                      data-chat-editor-context=""
                      ref={prefix}
                      inert={inactive}
                      onFocusCapture={() => {
                        if (input.current && contextPlacement === "first-line")
                          input.current.scrollTop = 0;
                        alignContextWithScroll();
                      }}
                      className={cn(
                        "pointer-events-auto absolute start-0 top-0 max-w-[45%] truncate font-uikit-ui text-uikit-14 leading-5 max-[860px]:text-[16px] max-[860px]:leading-[22px] text-uikit-muted",
                        contextPlacement === "first-line" &&
                          "rounded bg-uikit-faint px-0.5",
                      )}
                    >
                      {context}
                    </span>
                  </div>
                )}
                <textarea
                  ref={editorRef}
                  aria-label="Message"
                  data-composer=""
                  aria-describedby={context != null ? contextId : undefined}
                  aria-autocomplete={
                    (resources || commands) && editable ? "list" : undefined
                  }
                  aria-controls={picker.listId}
                  aria-activedescendant={picker.activeId}
                  onFocus={(event) => {
                    if (!composing.current) picker.sync(event.currentTarget);
                  }}
                  onSelect={(event) => {
                    if (!composing.current) picker.sync(event.currentTarget);
                  }}
                  onBlur={picker.close}
                  onScroll={alignContextWithScroll}
                  rows={4}
                  value={value ?? ""}
                  placeholder={inputPlaceholder}
                  disabled={inactive}
                  readOnly={!editable}
                  maxLength={maxLength}
                  onChange={(event) => {
                    if (editable) {
                      onValueChange(event.currentTarget.value);
                      if (!composing.current) picker.sync(event.currentTarget);
                    }
                  }}
                  onCompositionStart={() => {
                    composing.current = true;
                    picker.close();
                  }}
                  onCompositionEnd={(event) => {
                    composing.current = false;
                    picker.sync(event.currentTarget);
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.defaultPrevented ||
                      composing.current ||
                      event.nativeEvent.isComposing ||
                      event.nativeEvent.keyCode === 229 ||
                      !editable
                    )
                      return;
                    if (
                      event.key === "Backspace" &&
                      trigger.current &&
                      !trigger.current.disabled &&
                      !event.metaKey &&
                      !event.ctrlKey &&
                      !event.altKey &&
                      event.currentTarget.selectionStart === 0 &&
                      event.currentTarget.selectionEnd === 0
                    ) {
                      event.preventDefault();
                      picker.close();
                      trigger.current.click();
                      return;
                    }
                    if (
                      picker.keyDown(event) ||
                      event.key !== "Enter" ||
                      event.shiftKey
                    )
                      return;
                    event.preventDefault();
                    if (submit) submit();
                  }}
                  className="relative block max-h-60 w-full resize-none overflow-y-auto border-0 bg-transparent p-0 font-uikit-ui text-uikit-14 leading-5 max-[860px]:text-[16px] max-[860px]:leading-[22px] text-uikit-ink placeholder:text-uikit-muted focus-visible:outline-none"
                  style={
                    inputTrailing != null
                      ? { paddingInlineEnd: "32px" }
                      : undefined
                  }
                />
              </div>
              {picker.menu}
              {menus && (
                <div className="contents" inert={inactive}>
                  {menus}
                </div>
              )}
              <ChatHoverSurface>
                {slotLayout ? (
                  <div
                    data-chat-composer-slot="footer"
                    className="mt-1 flex min-w-0 items-center justify-between gap-2"
                  >
                    <div
                      data-chat-composer-slot="footer-leading"
                      inert={inactive}
                      className="flex min-w-0 flex-1 items-center gap-2"
                    >
                      <ComposerPending.Provider value={pending}>
                        {footerLeading}
                        {actions}
                      </ComposerPending.Provider>
                      {resolvedStatusLabel != null &&
                        resolvedStatusLabel !== "" && (
                          <span
                            data-chat-composer-status=""
                            role="status"
                            className="min-w-0 truncate font-mono text-[10px] text-uikit-muted"
                          >
                            {resolvedStatusLabel}
                          </span>
                        )}
                    </div>
                    <div
                      data-chat-composer-slot="footer-trailing"
                      inert={inactive}
                      className="flex shrink-0 items-center gap-1"
                    >
                      {footerTrailing}
                      <button
                        type="button"
                        aria-label={actionLabel}
                        title={actionLabel}
                        disabled={!click}
                        className={cn(
                          chatHoverItem,
                          "inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-transparent text-uikit-muted focus-visible:outline-2 focus-visible:outline-current disabled:opacity-35",
                        )}
                        onClick={click || undefined}
                      >
                        {pending ? (
                          submit ? (
                            <ListPlus size={14} />
                          ) : (
                            <Square size={12} />
                          )
                        ) : (
                          <CornerDownLeft size={14} />
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-0.5 flex min-w-0 items-center justify-between gap-1">
                    <div
                      inert={inactive}
                      className="flex min-w-0 items-center gap-2"
                    >
                      {actions && (
                        <span className="contents" inert={inactive}>
                          {actions}
                        </span>
                      )}
                    </div>
                    <span
                      data-chat-composer-status=""
                      role="status"
                      className="min-w-0 flex-1 truncate pe-2 text-end font-mono text-[10px] text-uikit-muted"
                    >
                      {resolvedStatusLabel}
                    </span>
                    <button
                      type="button"
                      aria-label={actionLabel}
                      title={actionLabel}
                      disabled={!click}
                      className={cn(
                        chatHoverItem,
                        "inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-transparent text-uikit-muted focus-visible:outline-2 focus-visible:outline-current disabled:opacity-35",
                      )}
                      onClick={click || undefined}
                    >
                      {pending ? (
                        submit ? (
                          <ListPlus size={14} />
                        ) : (
                          <Square size={12} />
                        )
                      ) : (
                        <CornerDownLeft size={14} />
                      )}
                    </button>
                  </div>
                )}
              </ChatHoverSurface>
            </div>
            {footer && (
              <div className="contents" inert={inactive}>
                {footer}
              </div>
            )}
          </div>
        </div>
      )}
    </fieldset>
  );
}

ChatComposer.Choice = ChatComposerChoice;
ChatComposer.Permissions = ChatComposerPermissions;
ChatComposer.Toolbar = AgentChatToolbar;
ChatComposer.toolbarButtonClass = agentChatToolbarButtonClass;
