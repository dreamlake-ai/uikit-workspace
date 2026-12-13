import { ChatResource } from "@dreamlake/uikit";

export function ChatResourceSpec() {
  return (
    <ChatResource
      title="Unit test report"
      description="PR #42 · 18 passed"
      collapsible
    >
      All 18 unit tests passed on build 301.
    </ChatResource>
  );
}
