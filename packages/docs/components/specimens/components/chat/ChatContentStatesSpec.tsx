import { ChatContent, ChatResource } from "@dreamlake/uikit";

const source =
  "See :memo[older-review] for prior context.\n\n::memo[release-handoff]";
export function ChatContentStatesSpec() {
  return (
    <ChatContent
      text={source}
      mode="live"
      renderDirective={(directive) => {
        if (
          directive.form === "leaf" &&
          directive.name === "note" &&
          directive.label === "release-handoff"
        ) {
          return (
            <ChatResource title="Release handoff" kind="Memo" collapsible>
              Two browser checks need another run.
            </ChatResource>
          );
        }
      }}
    />
  );
}
