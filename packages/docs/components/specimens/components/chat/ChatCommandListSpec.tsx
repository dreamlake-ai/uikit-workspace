import { useState } from "react";
import { ChatCommandList } from "@dreamlake/uikit";

const commands = [
  { key: "tests", label: "Find tests" },
  { key: "report", label: "Open report" },
];
export function ChatCommandListSpec() {
  const [value, setValue] = useState("");
  const [selection, setSelection] = useState(0);
  const rows = commands.filter((row) =>
    row.label.toLowerCase().includes(value.toLowerCase()),
  );
  const pick = (index: number) => setValue(rows[index].label);
  return (
    <div className="w-full max-w-md">
      <input
        aria-label="Find a command"
        role="combobox"
        aria-controls="sample-commands"
        aria-expanded={true}
        aria-autocomplete="list"
        autoComplete="off"
        aria-activedescendant={
          rows[selection] ? `sample-commands-${selection}` : undefined
        }
        className="mb-1 w-full rounded border border-uikit-rule bg-uikit-bg px-2 py-1"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setSelection(0);
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || !rows.length) return;
          if (event.key === "Enter") {
            event.preventDefault();
            pick(selection);
            setSelection(0);
          }
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setSelection(
              (selection + (event.key === "ArrowDown" ? 1 : rows.length - 1)) %
                rows.length,
            );
          }
        }}
      />
      <ChatCommandList
        id="sample-commands"
        label="Commands"
        rows={rows}
        selected={selection}
        match={value}
        empty="No matching commands."
        hint="choose"
        onPick={(index) => {
          pick(index);
          setSelection(0);
        }}
      />
    </div>
  );
}
