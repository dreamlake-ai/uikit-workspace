import { useState } from "react";
import {
  ChatInputRequest,
  type ChatInformationRequest,
} from "@dreamlake/uikit";

export function ChatInputRequestSpec() {
  const [answered, setAnswered] = useState(false);
  const request: ChatInformationRequest = {
    kind: "input",
    requestId: "preview:reports",
    title: "Which test reports should I summarize?",
    status: answered ? "answered" : "pending",
    input: {
      kind: "choice",
      multiple: true,
      allowText: true,
      choices: [
        { id: "unit", label: "Unit checks" },
        { id: "browser", label: "Browser checks" },
      ],
    },
  };
  return (
    <ChatInputRequest request={request} onAnswer={() => setAnswered(true)} />
  );
}
