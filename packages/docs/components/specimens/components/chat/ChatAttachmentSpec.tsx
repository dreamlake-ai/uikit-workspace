import { ChatAttachment } from "@dreamlake/uikit";

export function ChatAttachmentSpec() {
  return (
    <ChatAttachment label="Unit test report" kind="File">
      <p>
        31 checks passed. The browser run ended before it produced a report.
      </p>
    </ChatAttachment>
  );
}
