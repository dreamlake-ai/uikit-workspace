import { useId, useState, type ComponentProps } from "react";
import { Button } from "../Button";
import { cn } from "../../lib/utils";
import { RequestStatus } from "./RequestStatus";
import { ChatHoverSurface } from "./ChatHoverSurface";
import { chatItemStyle, chatHoverItem } from "./chatItemStyles";
import type {
  ChatInformationRequest,
  ChatInputAnswer,
  ChatInputRequestStatus,
} from "./types";

export interface ChatInputRequestProps extends Omit<
  ComponentProps<"section">,
  "children" | "onSubmit"
> {
  request: ChatInformationRequest;
  readOnly?: boolean;
  disabled?: boolean;
  busy?: boolean;
  error?: string;
  submitLabel?: string;
  draft?: ChatInputAnswer;
  onDraft?: (answer: ChatInputAnswer, advance: boolean) => void;
  onAnswer?: (requestId: string, answer: ChatInputAnswer) => void;
}
const labels: Record<ChatInputRequestStatus, string> = {
  pending: "Waiting for your answer",
  continued: "Waiting for a follow-up answer",
  answered: "Answered",
  cancelled: "Cancelled",
  expired: "Expired",
  failed: "Request failed",
  unknown: "Status unavailable",
};

export function ChatInputRequest(props: ChatInputRequestProps) {
  const {
    request,
    readOnly,
    onAnswer,
    draft,
    onDraft,
    submitLabel,
    ...attributes
  } = props;
  const status =
    request.kind === "input" &&
    typeof request.requestId === "string" &&
    request.requestId.trim() !== "" &&
    typeof request.status === "string" &&
    Object.prototype.hasOwnProperty.call(labels, request.status)
      ? request.status
      : "unknown";
  const active =
    !!onAnswer && !readOnly && (status === "pending" || status === "continued");
  const labelId = useId();
  const choices = request.input.kind === "choice" ? request.input.choices : [];
  const { busy, error, disabled, className, ...sectionProps } = attributes;
  const label =
    readOnly && status === "pending"
      ? "Recorded as waiting for an answer"
      : readOnly && status === "continued"
        ? "Recorded as waiting for a follow-up answer"
        : labels[status];
  return (
    <section
      {...sectionProps}
      aria-labelledby={labelId}
      aria-busy={busy || undefined}
      className={cn(
        "min-w-0 px-1.5 py-1.5 [overflow-wrap:anywhere]",
        className,
      )}
    >
      <p id={labelId} className="m-0 text-uikit-13 font-medium">
        {request.title}
      </p>
      <RequestStatus
        title={request.title}
        label={label}
        className="my-1 block text-uikit-12 text-uikit-muted"
      />
      {error && (
        <p role="alert" className="my-1 text-uikit-12 text-uikit-danger">
          {error}
        </p>
      )}
      {active && onAnswer ? (
        <AnswerForm
          key={request.requestId}
          request={request}
          busy={busy}
          disabled={disabled}
          draft={draft}
          onDraft={onDraft}
          submitLabel={submitLabel}
          onAnswer={onAnswer}
        />
      ) : (
        choices.length > 0 && (
          <div className="text-uikit-12 text-uikit-muted">
            <p id={labelId + "-choices"} className="m-0">
              Original choices
            </p>
            <ul
              aria-labelledby={labelId + "-choices"}
              className="m-0 list-disc ps-5"
            >
              {choices.map((choice) => (
                <li key={choice.id}>{choice.label}</li>
              ))}
            </ul>
          </div>
        )
      )}
    </section>
  );
}

function AnswerForm({
  request,
  busy,
  disabled,
  onAnswer,
  draft,
  onDraft,
  submitLabel,
}: Pick<
  ChatInputRequestProps,
  "request" | "busy" | "disabled" | "draft" | "onDraft" | "submitLabel"
> & {
  onAnswer: NonNullable<ChatInputRequestProps["onAnswer"]>;
}) {
  const fieldId = useId();
  const [local, setLocal] = useState<ChatInputAnswer>({ choiceIds: [] });
  const { text = "", choiceIds: selected } = draft ?? local;
  const update = onDraft ?? setLocal;
  const choices = request.input.kind === "choice" ? request.input.choices : [];
  const multiple =
    request.input.kind === "choice" && request.input.multiple === true;
  const freeText =
    request.input.kind === "text" || request.input.allowText === true;
  const choiceIds = choices
    .filter((choice) => selected.includes(choice.id))
    .map((choice) => choice.id);
  const answerText = freeText && text.trim() ? text : undefined;
  return (
    <form
      data-chat-request-action=""
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy && !disabled && (choiceIds.length || answerText)) {
          onAnswer(
            request.requestId,
            answerText ? { choiceIds, text: answerText } : { choiceIds },
          );
        }
      }}
    >
      <ChatHoverSurface>
        <fieldset
          disabled={busy || disabled}
          className="m-0 min-w-0 border-0 p-0 [color-scheme:light_dark] [[data-theme$=light]_&]:[color-scheme:light] [[data-theme$=dark]_&]:[color-scheme:dark]"
        >
          <legend className="sr-only">{request.title}</legend>
          {choices.map((choice, index) => (
            <label
              key={choice.id}
              className={cn(
                !disabled && !busy && chatItemStyle,
                "flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-uikit-13 has-checked:bg-uikit-ink-5 has-focus-visible:outline-2 has-focus-visible:outline-uikit-accent",
              )}
            >
              <input
                type={multiple ? "checkbox" : "radio"}
                name={fieldId}
                value={choice.id}
                checked={selected.includes(choice.id)}
                aria-labelledby={fieldId + "-option-" + index}
                aria-describedby={
                  choice.description ? fieldId + "-hint-" + index : undefined
                }
                className="mt-[3px] shrink-0 accent-[var(--uikit-accent)]"
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  const ids = multiple
                    ? checked
                      ? [...selected, choice.id]
                      : selected.filter((id) => id !== choice.id)
                    : [choice.id];
                  update(
                    {
                      choiceIds: choices
                        .filter((c) => ids.includes(c.id))
                        .map((c) => c.id),
                      ...(multiple && text ? { text } : {}),
                    },
                    !multiple,
                  );
                }}
              />
              <span className="min-w-0">
                <span id={fieldId + "-option-" + index}>{choice.label}</span>
                {choice.description && (
                  <span
                    id={fieldId + "-hint-" + index}
                    className="mt-0.5 block text-uikit-12 leading-4 text-uikit-muted"
                  >
                    {choice.description}
                  </span>
                )}
              </span>
            </label>
          ))}
          {freeText && (
            <label className="mt-2 block text-uikit-12 text-uikit-muted">
              {choices.length ? "Other answer" : "Your answer"}
              <textarea
                rows={choices.length ? 1 : 2}
                placeholder={
                  choices.length
                    ? "Type a different answer…"
                    : "Write your answer…"
                }
                value={text}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  update(
                    {
                      text: value,
                      choiceIds: !multiple && value ? [] : selected,
                    },
                    false,
                  );
                }}
                className="mt-1 block w-full resize-y rounded-md border border-uikit-faint bg-transparent px-2 py-2 text-uikit-13 text-uikit-ink focus-visible:outline-2 focus-visible:outline-uikit-accent"
              />
            </label>
          )}
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={!choiceIds.length && !answerText}
            className={cn("mt-3 ms-auto flex", chatHoverItem)}
          >
            {submitLabel ?? "Submit answer"}
          </Button>
        </fieldset>
      </ChatHoverSurface>
    </form>
  );
}
