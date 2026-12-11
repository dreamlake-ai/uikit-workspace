import {
  ActivityTimeline,
  ChatMessage,
  ChatPanel,
  ChatPanelHeader,
  ChatTranscript,
} from "@dreamlake/uikit";
import { dshSource, readChatSource } from "@dreamlake/uikit/chat-sources";

const scope = { sourceId: "dsh", sessionId: "example", turnId: "1" };
const records = [
  {
    ...scope,
    seq: 4,
    value: {
      type: "tool/call",
      seq: 4,
      data: {
        turn: 1,
        step: 1,
        callId: "tests",
        name: "read_report",
        arguments: "{}",
      },
    },
  },
];

export function DshSpec() {
  const { activities } = readChatSource(dshSource, scope, records);
  return (
    <ChatPanel
      aria-label="DSH tool record"
      className="mx-auto h-56 w-full max-w-xl"
      header={<ChatPanelHeader title="Build report" />}
    >
      <ChatTranscript label="Build report" className="space-y-3">
        <ChatMessage appearance="conversation" role="user" label="You">
          Read the latest build report.
        </ChatMessage>
        <ActivityTimeline items={activities} />
      </ChatTranscript>
    </ChatPanel>
  );
}
