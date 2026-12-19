import { Command } from "lucide-react";
import { useRef, useState, type ComponentProps } from "react";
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
const releaseResources = {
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
  const [sent, setSent] = useState<string[]>([]);
  const [workspace, setWorkspace] = useState("release");
  const resources =
    workspace === "release"
      ? releaseResources
      : {
          scopeKey: "qa/review",
          options: [
            {
              id: "sign-in-trace",
              kind: "memo",
              label: "Sign-in trace",
              description: "Memo · QA",
              insertText: ":memo[qa/sign-in-trace]",
            },
          ],
        };
  const [model, setModel] = useState("default");
  const [effort, setEffort] = useState("Medium");
  const [choosingEffort, setChoosingEffort] = useState(false);
  const modelLabel =
    model === "reasoning"
      ? "Reasoning · " + effort
      : model === "fast"
        ? "Fast"
        : "Default";
  const [preview, setPreview] = useState(false);
  const [permission, setPermission] = useState<Permission>("read-only");
  const input = useRef<HTMLTextAreaElement>(null);
  const [commandsOpen, setCommandsOpen] = useState(false);
  return (
    <ChatPanel
      aria-label="Release review"
      heading={{ title: "Release review" }}
      followOutput
      className="mx-auto h-[min(26rem,80svh)] w-full max-w-xl"
      composer={
        <ChatComposer
          inputRef={input}
          nativeFieldSizing
          className="[&_textarea]:[field-sizing:content] [&_textarea]:min-h-[84px] [&_textarea]:max-h-[240px]"
          maxLength={4000}
          value={draft}
          onValueChange={(text) => {
            setCommandsOpen(false);
            setDraft(text);
          }}
          onSend={() => {
            setSent([...sent, draft]);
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
            open: commandsOpen,
            onOpenChange: setCommandsOpen,
            scopeKey: resources.scopeKey,
            options: [
              {
                name: "review",
                description: "Draft a release review for PR #42",
              },
              { name: "tests", description: "Compare unit and browser checks" },
            ],
            onSelect(name, args) {
              const task =
                workspace === "qa"
                  ? (name === "review"
                      ? "Review the login flow in "
                      : "Check the failing assertions in ") +
                    ":memo[qa/sign-in-trace]."
                  : name === "review"
                    ? "Review **" +
                      (args?.trim() || "PR #42") +
                      "** against :memo[release-checklist]."
                    : "Compare the unit and browser checks in :memo[test-results].";
              setDraft(
                commandsOpen && draft && !draft.startsWith("/")
                  ? task + "\n" + draft
                  : task,
              );
              setPreview(true);
              input.current?.focus({ preventScroll: true });
            },
          }}
          namespace={{
            value: workspace,
            options: [
              { slug: "release", name: "Release engineering" },
              { slug: "qa", name: "Quality assurance" },
            ],
            onChange: (slug) => {
              setWorkspace(slug);
              setCommandsOpen(false);
              setPermission("read-only");
            },
          }}
          toolbar={
            <ChatComposer.Toolbar namespace={workspace}>
              <button
                type="button"
                className={ChatComposer.toolbarButtonClass(commandsOpen)}
                aria-label="Open in-chat slash commands"
                aria-expanded={commandsOpen}
                title="Slash commands in this chat"
                onClick={() => {
                  setCommandsOpen(true);
                }}
              >
                <Command size={13} aria-hidden />
              </button>
              <ChatComposer.Permissions
                value={permission}
                onChange={setPermission}
              />
              <ChatComposer.Choice
                label={choosingEffort ? "Reasoning effort" : "Model"}
                valueLabel={modelLabel}
                triggerLabel={"Model, " + modelLabel}
                value={choosingEffort ? effort : model}
                onOpenChange={(open) => {
                  if (!open) setChoosingEffort(false);
                }}
                onBack={
                  choosingEffort ? () => setChoosingEffort(false) : undefined
                }
                onValueChange={(choice) => {
                  if (choosingEffort) {
                    setEffort(choice);
                    setModel("reasoning");
                  } else setModel(choice);
                }}
                options={
                  choosingEffort
                    ? ["Low", "Medium", "High"].map((level) => ({
                        value: level,
                        label: level,
                      }))
                    : [
                        {
                          value: "default",
                          label: "Default",
                          description: "Use the workspace model.",
                        },
                        {
                          value: "fast",
                          label: "Fast",
                          description: "Summarize short reports.",
                        },
                        {
                          value: "reasoning",
                          label: "Reasoning",
                          onAdvance: () => setChoosingEffort(true),
                          description: "Compare changes across test runs.",
                        },
                      ]
                }
              />
            </ChatComposer.Toolbar>
          }
          resources={resources}
          placeholder="Write a message or type / for commands…"
        />
      }
    >
      <ChatReply
        className="px-[25px]"
        sender="PR reviewer"
        source="I found two release Memos. Should I compare PR #42 with the checklist or the test results?"
      />
      {sent.map((text, index) => (
        <ChatBubble
          key={index}
          source={text}
          format="markdown"
          sender="You"
          status="Sent"
        />
      ))}
      {preview && draft && (
        <ChatBubble source={draft} format="markdown" sender="Draft" readOnly />
      )}
    </ChatPanel>
  );
}
