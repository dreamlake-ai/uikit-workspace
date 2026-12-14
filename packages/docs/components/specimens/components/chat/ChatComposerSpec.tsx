import { useState, type ComponentProps } from "react";
import { ChatComposer, ChatPanel, ChatReply } from "@dreamlake/uikit/chat";

type Permission = NonNullable<
  ComponentProps<typeof ChatComposer>["permissions"]
>["value"];

// The host supplied only references this reader can access.
const resources = {
  scopeKey: "release/review",
  options: [
    {
      kind: "memo",
      id: "release-checklist",
      label: "Release checklist",
      description: "Memo · Release",
      insertText: ":memo[release-checklist]",
    },
    {
      kind: "memo",
      id: "test-results",
      label: "Test results",
      description: "Memo · Release",
      insertText: ":memo[test-results]",
    },
    {
      kind: "artifact",
      id: "report",
      label: "Browser report",
      description: "Artifact · Release",
      insertText: ":artifact[release/report]",
    },
    {
      kind: "context",
      id: "release",
      label: "Release project",
      description: "Project context",
      insertText: "@release",
    },
  ],
};

export function ChatComposerSpec() {
  const [draft, setDraft] = useState("Compare the test results in :memo");
  const [permission, setPermission] = useState<Permission>("read-only");
  return (
    <ChatPanel
      aria-label="Release review"
      appearance="embedded"
      followOutput={false}
      className="mx-auto h-[min(29rem,78svh)] w-full max-w-xl"
      composer={
        <ChatComposer
          value={draft}
          onValueChange={setDraft}
          context="@release"
          contextPlacement="gutter"
          permissions={{ value: permission, onChange: setPermission }}
          resources={resources}
          placeholder="Write a message…"
        />
      }
    >
      <ChatReply
        sender="PR reviewer"
        source="PR #42 is open. Use the release Memos to check the test results."
      />
    </ChatPanel>
  );
}
