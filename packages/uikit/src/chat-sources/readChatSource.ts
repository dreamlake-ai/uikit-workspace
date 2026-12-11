import type { ChatActivityItem } from "../components/Chat/types";

/** The host binds records to an authorized conversation before reading them. */
export interface ChatSourceScope {
  /** Identifies one input stream or log. Two imports of different logs need different IDs. */
  sourceId: string;
  sessionId: string;
  turnId: string;
}

export interface ChatSourceRecord extends ChatSourceScope {
  /** Immutable position in this source, including when delivery is retried. */
  seq: number;
  value: unknown;
}

export interface ChatSourceMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export type ChatSourceChange =
  | { type: "message"; message: ChatSourceMessage }
  | {
      type: "activity";
      item: Omit<ChatActivityItem, "label"> & { label?: string };
    };

/** A trusted frontend reader. It projects data the viewer may already read. */
export interface ChatSourcePlugin {
  id: string;
  read(record: Readonly<ChatSourceRecord>): readonly ChatSourceChange[];
}

export interface ChatSourceView {
  messages: ChatSourceMessage[];
  activities: ChatActivityItem[];
}

function validId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/** Fold one turn. Pass the same source positions when replaying another copy. */
export function readChatSource(
  plugin: ChatSourcePlugin,
  scope: Readonly<ChatSourceScope>,
  records: readonly ChatSourceRecord[],
): ChatSourceView {
  const view: ChatSourceView = { messages: [], activities: [] };
  if (
    !validId(scope.sourceId) ||
    !validId(scope.sessionId) ||
    !validId(scope.turnId) ||
    !validId(plugin.id)
  )
    return view;

  const ordered = records
    .filter(
      (record) =>
        record?.sourceId === scope.sourceId &&
        record.sessionId === scope.sessionId &&
        record.turnId === scope.turnId &&
        Number.isSafeInteger(record.seq) &&
        record.seq >= 0,
    )
    .sort((a, b) => a.seq - b.seq);
  const messages = new Map<string, ChatSourceMessage>();
  const activities = new Map<string, ChatActivityItem>();
  const key = (kind: string, id: string) =>
    JSON.stringify([
      plugin.id,
      scope.sourceId,
      scope.sessionId,
      scope.turnId,
      kind,
      id,
    ]);

  let previous = -1;
  for (const record of ordered) {
    if (record.seq === previous) continue;
    previous = record.seq;
    for (const change of plugin.read(record)) {
      if (change.type === "message") {
        const { id, role, text } = change.message;
        if (!validId(id) || !text) continue;
        const scopedId = key("message", id);
        messages.set(scopedId, { id: scopedId, role, text });
        continue;
      }
      const item = change.item;
      if (!validId(item.id)) continue;
      const id = key("activity", item.id);
      const prior = activities.get(id);
      if (prior && prior.status !== "pending" && prior.status !== "running")
        continue;
      const parentId = item.parentId
        ? key("activity", item.parentId)
        : prior?.parentId;
      activities.set(id, {
        id,
        kind: item.kind,
        label:
          item.label ??
          prior?.label ??
          (item.kind === "tool" ? "Tool" : item.kind),
        status: item.status,
        ...(parentId ? { parentId } : {}),
        ...(item.detail ? { detail: item.detail } : {}),
        ...(item.progress ? { progress: item.progress } : {}),
      });
    }
  }
  return {
    messages: Array.from(messages.values()),
    activities: Array.from(activities.values()),
  };
}
