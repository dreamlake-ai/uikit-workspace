import { useState } from "react";
import { ChatHistory } from "@dreamlake/uikit";

export function ChatHistorySpec() {
  const [selectedId, setSelected] = useState("pr");
  return (
    <ChatHistory
      groups={[
        {
          id: "today",
          label: "Today",
          items: [
            {
              id: "pr",
              title: "PR and test review",
              description: "18 unit tests passed.",
            },
            {
              id: "trace",
              title: "Browser traces",
              status: "Running",
              running: true,
            },
          ],
        },
      ]}
      selectedId={selectedId}
      onSelect={setSelected}
    />
  );
}
