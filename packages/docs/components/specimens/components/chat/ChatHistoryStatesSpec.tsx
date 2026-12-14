import { useState } from "react";
import { ChatHistory, type ChatHistoryItem } from "@dreamlake/uikit";

const archived: ChatHistoryItem[] = [
  { id: "release", title: "December release", status: "Archived" },
];
export function ChatHistoryStatesSpec() {
  const [canRead, setCanRead] = useState(false);
  const [current, setCurrent] = useState<string>();
  return (
    <ChatHistory
      label="Older reviews"
      groups={[
        {
          id: "older",
          label: "Earlier",
          items: canRead ? archived : [],
          emptyText: canRead ? undefined : "No earlier records loaded.",
        },
      ]}
      selectedId={current}
      onSelect={setCurrent}
      error={canRead ? undefined : "The earlier page was unavailable."}
      onRetry={() => setCanRead(true)}
    />
  );
}
