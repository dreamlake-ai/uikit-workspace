import { useState } from "react";
import { ChatComposerChoice } from "@dreamlake/uikit";

export function ChatComposerChoiceSpec() {
  const [value, setValue] = useState("default");
  return (
    <ChatComposerChoice
      label="Model"
      value={value}
      options={[
        { value: "default", label: "Default" },
        { value: "fast", label: "Fast" },
      ]}
      onValueChange={setValue}
    />
  );
}
