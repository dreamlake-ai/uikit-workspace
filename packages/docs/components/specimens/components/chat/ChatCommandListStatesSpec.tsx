import { useState } from "react";
import { ChatCommandList, type ChatCommandOption } from "@dreamlake/uikit";

const rows: ChatCommandOption[] = [
  {
    key: "offline",
    label: "Browser trace",
    detail: "Offline",
    muted: true,
    hint: "details",
  },
];
export function ChatCommandListStatesSpec() {
  const [explanation, setExplanation] = useState("");
  const explain = () =>
    setExplanation("The saved trace is on an offline machine.");
  return (
    <div className="w-full max-w-md space-y-1">
      <input
        aria-label="Trace command"
        role="combobox"
        aria-expanded="true"
        aria-controls="trace-commands"
        aria-activedescendant="trace-commands-0"
        readOnly
        value="trace"
        className="w-full rounded border border-uikit-rule bg-uikit-bg px-2 py-1 text-uikit-13"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            explain();
          }
        }}
      />
      <ChatCommandList
        id="trace-commands"
        label="Trace commands"
        rows={rows}
        selected={0}
        match="trace"
        onPick={explain}
      />
      <p role="status" className="text-uikit-12 text-uikit-muted">
        {explanation}
      </p>
    </div>
  );
}
