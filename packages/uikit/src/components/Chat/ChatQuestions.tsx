import { useId, useState, type ComponentProps } from "react";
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
      key={JSON.stringify([sourceId, sessionId, turnId, callId])}
      {...props}
    />
  );
}

function QuestionGroup({
  scope,
  questions,
  onAnswer,
  readOnly = !onAnswer,
  disabled,
  className,
  ...section
}: ChatQuestionsProps) {
  const groupId = useId();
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

  if (!questions.length) return null;
  const active =
    linked.find(({ key }) => key === selection)?.key ?? linked[0]?.key;
  const tabs = linked.map(({ item, key }, index) => ({
    value: key,
    label: item.request.title,
    labelContent: item.tabLabel?.trim() || undefined,
    title: item.request.title,
    id: groupId + "-tab-" + index,
    panelId: groupId + "-panel-" + index,
  }));
  return (
    <section
      aria-label="Agent questions"
      {...section}
      className={cn(
        "min-w-0 rounded border border-uikit-faint p-3 text-sm",
        className,
      )}
    >
      {linked.length > 1 && (
        <TabRow
          tabs={tabs}
          value={active!}
          onValueChange={setSelection}
          aria-label="Questions"
          minTabWidth={72}
          preferredTabWidth={160}
          minTabHeight={32}
          startEdge="flush"
          className="uikit-tab-row-compact mb-2"
        />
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
            disabled={disabled || item.disabled}
            onAnswer={
              onAnswer &&
              ((requestId, answer) => {
                if (key === active && target.requestId === requestId)
                  onAnswer(target, answer);
              })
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
