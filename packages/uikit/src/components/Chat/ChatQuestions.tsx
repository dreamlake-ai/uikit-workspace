import {
  useId,
  useState,
  useLayoutEffect,
  useRef,
  type ComponentProps,
} from "react";
import { Check } from "lucide-react";
import { cn } from "../../lib/utils";
import { TabRow } from "../TabRow";
import { ChatInputRequest } from "./ChatInputRequest";
import type { ChatInformationRequest, ChatInputAnswer } from "./types";

export interface ChatQuestionScope {
  sourceId: string;
  sessionId: string;
  turnId: string;
  /** Required for a group. A single question may have no tool call. */
  callId?: string;
}

export interface ChatQuestionTarget extends ChatQuestionScope {
  requestId: string;
  questionId?: string;
}

export interface ChatQuestionItem {
  request: ChatInformationRequest;
  /** Optional short text for the tab. The full question remains its accessible name and title. */
  tabLabel?: string;
  busy?: boolean;
  disabled?: boolean;
  error?: string;
}

export interface ChatQuestionsProps extends Omit<
  ComponentProps<"section">,
  "children"
> {
  scope: ChatQuestionScope;
  questions: readonly ChatQuestionItem[];
  readOnly?: boolean;
  disabled?: boolean;
  /** Collect one call locally. The host confirms the complete set in one action. */
  onSubmitAnswers?: (
    answers: readonly { target: ChatQuestionTarget; answer: ChatInputAnswer }[],
  ) => void;
  onAnswer?: (target: ChatQuestionTarget, answer: ChatInputAnswer) => void;
}

const hasId = (id: unknown): id is string =>
  typeof id === "string" && id.trim() !== "";

function countIds(ids: (string | undefined)[]) {
  const counts = new Map<string, number>();
  for (const id of ids)
    if (hasId(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

/** Related questions from one authorized source, session, turn and call. */
export function ChatQuestions(props: ChatQuestionsProps) {
  const { sourceId, sessionId, turnId, callId } = props.scope;
  return (
    <QuestionGroup
      key={JSON.stringify([
        sourceId,
        sessionId,
        turnId,
        callId,
        props.onSubmitAnswers && [
          props.readOnly,
          props.questions.map((q) => JSON.stringify(q.request)).sort(),
        ],
      ])}
      {...props}
    />
  );
}

function QuestionGroup({
  scope,
  questions,
  onAnswer,
  onSubmitAnswers,
  readOnly = !onAnswer && !onSubmitAnswers,
  disabled,
  className,
  ...section
}: ChatQuestionsProps) {
  const groupId = useId();
  const [drafts, setDrafts] = useState<Record<string, ChatInputAnswer>>({});
  const moveFocus = useRef(false);
  const awaiting = useRef<string | undefined>(undefined);
  const [selection, setSelection] = useState<string>();
  const visible = questions.filter(
    ({ request }) =>
      !hasId(scope.callId) ||
      !hasId(request.callId) ||
      request.callId === scope.callId,
  );
  const requests = countIds(visible.map(({ request }) => request.requestId));
  const questionsById = countIds(
    visible.map(({ request }) => request.questionId),
  );
  const scopeKnown =
    [scope.sourceId, scope.sessionId, scope.turnId].every(hasId) &&
    (scope.callId === undefined || hasId(scope.callId));
  const linked: {
    item: ChatQuestionItem;
    key: string;
    target: ChatQuestionTarget;
  }[] = [];
  const unlinked: ChatQuestionItem[] = [];
  for (const item of visible) {
    const { requestId, questionId, callId } = item.request;
    const unique =
      questionId === undefined
        ? requests.get(requestId) === 1
        : hasId(questionId) && questionsById.get(questionId) === 1;
    const callMatches =
      scope.callId !== undefined
        ? callId === scope.callId
        : questions.length === 1 && (callId === undefined || hasId(callId));
    if (!scopeKnown || !hasId(requestId) || !unique || !callMatches) {
      unlinked.push(item);
      continue;
    }
    const target = {
      sourceId: scope.sourceId,
      sessionId: scope.sessionId,
      turnId: scope.turnId,
      ...(callId === undefined ? {} : { callId }),
      requestId,
      ...(questionId === undefined ? {} : { questionId }),
    };
    linked.push({
      item,
      target,
      key: JSON.stringify([callId, requestId, questionId]),
    });
  }

  const active =
    linked.find(({ key }) => key === selection)?.key ?? linked[0]?.key;
  const batch = !!onSubmitAnswers && !readOnly;
  const open = linked.filter(
    ({ item }) =>
      item.request.status === "pending" || item.request.status === "continued",
  );
  const blocked =
    batch &&
    (open.length !== questions.length ||
      open.some(({ item }) => item.disabled || item.busy));
  function answered(key: string) {
    return !!(drafts[key]?.choiceIds.length || drafts[key]?.text?.trim());
  }
  const next = open.find(
    ({ key, item }) =>
      key !== active && !item.busy && !item.disabled && !answered(key),
  );
  function advance() {
    if (!next) return;
    moveFocus.current = true;
    setSelection(next.key);
  }
  useLayoutEffect(() => {
    if (moveFocus.current) {
      moveFocus.current = false;
      const index = linked.findIndex(({ key }) => key === active);
      document
        .getElementById(groupId + "-tab-" + index)
        ?.focus({ preventScroll: true });
    }
    if (awaiting.current !== undefined) {
      const item = linked.find(({ key }) => key === awaiting.current)?.item;
      if (item?.request.status === "answered" && active === awaiting.current)
        advance();
      if (
        item?.error ||
        (item?.request.status !== "pending" &&
          item?.request.status !== "continued") ||
        active !== awaiting.current
      )
        awaiting.current = undefined;
    }
  });
  if (!questions.length) return null;
  const tabs = linked.map(({ item, key }, index) => ({
    value: key,
    label:
      batch && answered(key)
        ? item.request.title + " (ready)"
        : item.request.title,
    labelContent:
      batch && answered(key) ? (
        <span className="inline-flex max-w-full items-center gap-1">
          <span className="truncate">
            {item.tabLabel?.trim() || item.request.title}
          </span>
          <Check aria-hidden size={12} className="shrink-0" />
        </span>
      ) : (
        item.tabLabel?.trim() || undefined
      ),
    title: item.request.title,
    id: groupId + "-tab-" + index,
    panelId: groupId + "-panel-" + index,
  }));
  return (
    <section
      aria-label="Agent questions"
      {...section}
      className={cn(
        "min-w-0 overflow-hidden rounded-xl border border-uikit-faint bg-uikit-bg p-3 text-sm",
        className,
      )}
    >
      {linked.length > 1 && (
        <div className="-mx-3 -mt-3 mb-3 bg-[var(--uikit-workspace-bg)] px-2 pt-1.5">
          <TabRow
            tabs={tabs}
            value={active!}
            onValueChange={setSelection}
            aria-label="Questions"
            minTabWidth={72}
            preferredTabWidth={132}
            minTabHeight={32}
            startEdge="flush"
            className="uikit-tab-row-compact"
          />
        </div>
      )}
      {linked.map(({ item, key, target }, index) => (
        <div
          key={key}
          hidden={key !== active}
          role={linked.length > 1 ? "tabpanel" : undefined}
          id={tabs[index].panelId}
          aria-labelledby={linked.length > 1 ? tabs[index].id : undefined}
        >
          <ChatInputRequest
            request={item.request}
            className="p-0"
            error={item.error}
            busy={item.busy}
            readOnly={readOnly}
            disabled={disabled || item.disabled || blocked}
            draft={batch ? (drafts[key] ?? { choiceIds: [] }) : undefined}
            onDraft={
              batch
                ? (answer, single) => {
                    if (key !== active || blocked || disabled) return;
                    setDrafts({ ...drafts, [key]: answer });
                    if (single) advance();
                  }
                : undefined
            }
            submitLabel={
              batch && linked.length > 1
                ? next
                  ? "Next question"
                  : "Submit answers"
                : undefined
            }
            onAnswer={
              onAnswer || batch
                ? (requestId, answer) => {
                    if (
                      key !== active ||
                      target.requestId !== requestId ||
                      blocked ||
                      disabled
                    )
                      return;
                    if (onSubmitAnswers) {
                      if (next) return advance();
                      onSubmitAnswers(
                        open.map((row) => {
                          const value =
                            row.key === key ? answer : drafts[row.key];
                          return {
                            target: row.target,
                            answer: value.text?.trim()
                              ? value
                              : { choiceIds: value.choiceIds },
                          };
                        }),
                      );
                    } else {
                      awaiting.current = key;
                      onAnswer?.(target, answer);
                    }
                  }
                : undefined
            }
          />
        </div>
      ))}
      {unlinked.length > 0 && (
        <div>
          <p className="mx-1.5 my-1 text-uikit-12 text-uikit-muted">
            A question without a unique request link can only be read.
          </p>
          {unlinked.map((item, index) => (
            <ChatInputRequest
              key={index}
              request={item.request}
              error={item.error}
              readOnly
            />
          ))}
        </div>
      )}
      {visible.length !== questions.length && (
        <p className="mx-1.5 my-1 text-uikit-12 text-uikit-muted">
          Questions from a different call were excluded.
        </p>
      )}
    </section>
  );
}
