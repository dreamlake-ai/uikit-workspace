import { useState } from "react";
import { ChatPanelHeader } from "@dreamlake/uikit";

export function ChatPanelHeaderSpec() {
  const [tab, setTab] = useState("checks");
  return (
    <ChatPanelHeader
      tabs={{
        tabs: [
          { value: "checks", label: "Test results" },
          { value: "notes", label: "Release notes" },
        ],
        value: tab,
        onValueChange: setTab,
      }}
    />
  );
}
