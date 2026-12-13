import { useState } from "react";
import { Eye, ShieldAlert } from "lucide-react";
import { ChatComposerChoice } from "@dreamlake/uikit";

export function ChatComposerChoiceSpec() {
  const [value, setValue] = useState("read-only");
  return (
    <ChatComposerChoice
      label="Permission level"
      compact
      icon={
        value === "read-only" ? <Eye size={13} /> : <ShieldAlert size={13} />
      }
      triggerLabel={
        value === "read-only"
          ? "Permissions: Read only"
          : "Permissions: Full access"
      }
      value={value}
      options={[
        {
          value: "read-only",
          label: "Read only",
          icon: <Eye size={15} />,
          description:
            "Read DreamLake resources and connected accounts. Draft replies in this chat.",
        },
        {
          value: "full",
          label: "Full access",
          icon: <ShieldAlert size={15} />,
          description:
            "Allow changes, commands on authorized hosts, and actions in connected accounts.",
        },
      ]}
      onValueChange={setValue}
    />
  );
}
