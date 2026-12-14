import { Check, ChevronDown, Eye, ShieldAlert } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { agentChatToolbarButtonClass } from "./AgentChatToolbar";
import { ChatAnchoredPopup, ChatControlsEnabled } from "./ChatAnchoredPopup";
import { moveChatListFocus } from "./moveChatListFocus";

export interface ChatComposerPermissionsProps {
  value: "read-only" | "full-access";
  onChange: (value: ChatComposerPermissionsProps["value"]) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const ComposerPending = createContext(false);

const levels = [
  {
    value: "read-only",
    label: "Read only",
    icon: Eye,
    description:
      "Read DreamLake resources and connected accounts. Draft replies in this chat.",
  },
  {
    value: "full-access",
    label: "Full access",
    icon: ShieldAlert,
    description:
      "Allow changes, commands on authorized hosts, and actions in connected accounts.",
  },
] as const;

/** The Built-in Agent's permission selector. The host owns the level and enforces access. */
export function ChatComposerPermissions({
  value,
  onChange,
  disabled,
  compact = true,
}: ChatComposerPermissionsProps) {
  const [open, setOpen] = useState(false);
  const pending = useContext(ComposerPending);
  const allowed = useContext(ChatControlsEnabled) && !pending && !disabled;
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const full = value === "full-access";
  const current = levels[full ? 1 : 0];
  const Icon = current.icon;
  useEffect(() => {
    if (!allowed) setOpen(false);
  }, [allowed]);
  return (
    <>
      <button
        type="button"
        ref={button}
        disabled={!allowed}
        aria-haspopup="menu"
        aria-expanded={allowed && open}
        aria-controls={allowed && open ? id : undefined}
        aria-label={`${compact ? "Permissions" : "Built-in agent permissions"}: ${current.label}`}
        title={`Permissions: ${current.label}`}
        className={
          compact
            ? agentChatToolbarButtonClass(full)
            : "inline-flex shrink-0 items-center gap-2 rounded border border-uikit-faint bg-uikit-bg px-3 py-2 text-uikit-12 text-uikit-ink disabled:opacity-30"
        }
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Icon
          size={compact ? 13 : 14}
          strokeWidth={full ? 2.5 : 2}
          aria-hidden
        />
        {!compact && (
          <>
            <span>{current.label}</span>
            <ChevronDown size={12} aria-hidden />
          </>
        )}
      </button>
      {allowed && open && (
        <ChatAnchoredPopup
          anchor={button}
          placement={compact ? "top-start" : "bottom-start"}
          showArrow
          aria-label="Agent permissions"
          className="w-[288px]"
          contentClassName="p-1.5"
          onDismiss={() => setOpen(false)}
          onReady={(surface) =>
            surface
              .querySelector<HTMLElement>('[aria-checked="true"]')
              ?.focus({ preventScroll: true })
          }
        >
          <p className="m-0 px-2 py-1.5 text-uikit-11 text-uikit-muted">
            Permissions
          </p>
          <div
            role="menu"
            id={id}
            aria-label="Permission level"
            onKeyDown={(event) =>
              moveChatListFocus(event, '[role="menuitemradio"]')
            }
          >
            {levels.map((level) => (
              <button
                key={level.value}
                type="button"
                role="menuitemradio"
                aria-label={level.label}
                aria-checked={value === level.value}
                aria-describedby={id + "-" + level.value}
                tabIndex={value === level.value ? 0 : -1}
                className="relative flex w-full cursor-pointer items-start gap-2.5 rounded p-2 text-left hover:bg-uikit-faint focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current"
                onClick={() => {
                  setOpen(false);
                  button.current?.focus({ preventScroll: true });
                  if (value !== level.value) onChange(level.value);
                }}
              >
                <level.icon size={15} className="mt-0.5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-uikit-12 font-medium">
                    {level.label}
                  </span>
                  <span
                    id={id + "-" + level.value}
                    className="mt-0.5 block text-uikit-11 leading-4 text-uikit-muted"
                  >
                    {level.description}
                  </span>
                </span>
                {value === level.value && (
                  <Check size={14} className="mt-0.5 shrink-0" aria-hidden />
                )}
              </button>
            ))}
          </div>
          <p className="mx-2 mb-1 mt-2 border-t border-uikit-faint pt-2 text-uikit-11 leading-4 text-uikit-muted">
            Applies to your next message. App authorizations, project grants and
            host permissions still apply.
          </p>
        </ChatAnchoredPopup>
      )}
    </>
  );
}
