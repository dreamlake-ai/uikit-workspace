import { useState, type ComponentProps } from "react";
import { ChatComposer } from "@dreamlake/uikit/chat";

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
    <div className="w-full max-w-xl">
      <ChatComposer
        value={draft}
        onValueChange={setDraft}
        context="@release"
        contextPlacement="gutter"
        permissions={{ value: permission, onChange: setPermission }}
        resources={resources}
        placeholder="Write a message…"
      />
    </div>
  );
}
