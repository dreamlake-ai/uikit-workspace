import { ChatThink, ChatReply } from "@dreamlake/uikit/chat";

export function ChatThinkSpec() {
  return (
    <div className="mx-auto grid w-full max-w-xl gap-1 px-3">
      <ChatThink
        record={{
          text: "I compared the commit IDs on both reports. The unit tests ran on the latest commit, but the last passing browser run predates the sign-in change.",
          status: "complete",
        }}
      />
      <ChatReply
        className="px-0"
        sender="Release reviewer"
        source="**Rerun sign-in on build 421.** The last passing report is from build 420."
      />
    </div>
  );
}
