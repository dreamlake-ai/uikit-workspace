import { ChatMessage, ChatTranscript } from "@dreamlake/uikit";
import {
  claudeLogSource,
  codexLogSource,
  readChatSource,
} from "@dreamlake/uikit/chat-sources";

const claude = { sourceId: "import-a", sessionId: "room-a", turnId: "turn-a" };
const codex = { sourceId: "import-b", sessionId: "room-b", turnId: "turn-b" };
const claudeTurn = readChatSource(claudeLogSource, claude, [
  {
    ...claude,
    seq: 2,
    value: {
      type: "assistant",
      uuid: "answer-a",
      sessionId: "room-a",
      message: {
        role: "assistant",
        content: [{ type: "text", text: "The release report is ready." }],
      },
    },
  },
]);
const codexTurn = readChatSource(codexLogSource, codex, [
  {
    ...codex,
    seq: 3,
    value: {
      type: "event_msg",
      payload: { type: "agent_message", message: "All 18 unit tests passed." },
    },
  },
]);

export function VendorLogSpec() {
  return (
    <div className="grid gap-4">
      {[
        { label: "Imported Claude transcript", turn: claudeTurn },
        { label: "Imported Codex rollout", turn: codexTurn },
      ].map(({ label, turn }) => (
        <ChatTranscript key={label} label={label}>
          {turn.messages.map((message) => (
            <ChatMessage
              key={message.id}
              appearance="conversation"
              role={message.role}
              label={label}
            >
              {message.text}
            </ChatMessage>
          ))}
        </ChatTranscript>
      ))}
    </div>
  );
}
