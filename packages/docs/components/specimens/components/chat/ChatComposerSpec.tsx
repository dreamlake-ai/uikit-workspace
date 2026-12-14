import { useState, type ComponentProps } from "react";
import {
  ChatBubble,
  ChatComposer,
  ChatPanel,
  ChatReply,
} from "@dreamlake/uikit/chat";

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
  const [draft, setDraft] = useState("Compare **PR #42** with :memo");
  const [sent, setSent] = useState("");
  const [preview, setPreview] = useState(false);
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
          onSend={() => {
            setSent(draft);
            setDraft("");
            setPreview(false);
          }}
          actions={
            <button
              type="button"
              className="text-uikit-12 text-uikit-muted hover:underline disabled:opacity-50"
              disabled={!draft}
              aria-pressed={preview}
              onClick={() => setPreview(!preview)}
            >
              {preview ? "Hide preview" : "Preview"}
            </button>
          }
          commands={{
            scopeKey: resources.scopeKey,
            options: [
              {
                name: "review",
                description: "Draft a release review for PR #42",
              },
              { name: "tests", description: "Compare unit and browser checks" },
            ],
            onSelect(name) {
              setDraft(
                name === "review"
                  ? "Review **PR #42** against :memo[release-checklist]."
                  : "Compare the unit and browser checks in :memo[test-results].",
              );
              setPreview(true);
            },
          }}
          context="@release"
          contextPlacement="gutter"
          permissions={{ value: permission, onChange: setPermission }}
          resources={resources}
          placeholder="Write a message or type / for commands…"
        />
      }
    >
      <ChatReply
        sender="PR reviewer"
        source="PR #42 is open. Use the release Memos to check the test results."
      />
      {sent && (
        <ChatBubble
          source={sent}
          format="markdown"
          sender="You"
          status="Sent"
        />
      )}
      {preview && draft && (
        <ChatBubble source={draft} format="markdown" sender="Draft" readOnly />
      )}
    </ChatPanel>
  );
}
