import { ChatContent } from "@dreamlake/uikit";

const report = [
  "### Test report",
  "The unit tests passed. See :memo[release-handoff] for the review.",
  "",
  "::artifact[release/ui-report]",
  "",
  "| Suite | Result |",
  "| --- | --- |",
  "| Unit | 18 passed |",
  "| Browser | 1 failed |",
  "",
  "::::row",
  ":::col",
  "**Passed**",
  "",
  "- Keyboard focus",
  "- Saved history",
  ":::",
  ":::col",
  "**Follow up**",
  "",
  "- Recheck the narrow layout.",
  ":::",
  "::::",
  "",
  "```log",
  "Documentation sample: ::artifact[release/example]",
  "```",
].join("\n");

export function ChatContentSpec() {
  return <ChatContent text={report} />;
}
