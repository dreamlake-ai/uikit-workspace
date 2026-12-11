import { useState } from "react";
import {
  ChatContent,
  ChatDecision,
  ChatMessage,
  ChatOutput,
  ChatPanel,
  ChatPlayback,
  ChatPanelHeader,
  ChatResource,
  ChatTranscript,
} from "@dreamlake/uikit";

const source = [
  "### Release checks",
  "",
  "| Job | Result |",
  "| --- | --- |",
  "| Unit tests | 18 passed |",
  "| Browser log | Download timed out |",
  "",
  "The build is ready for review. See :memo[handoff] for the test owners.",
  "",
  "::artifact[release/report]",
  "",
  "::::row",
  ":::col",
  "**Passed**",
  "",
  "- Unit tests",
  "- TypeScript",
  ":::",
  ":::col",
  "**Needs attention**",
  "",
  "- The first browser-log download failed.",
  ":::",
  "::::",
  "",
  "```text",
  "browser-log: request timed out",
  "```",
].join("\n");

export function RichReplySpec() {
  const [report, setReport] = useState(false);
  return (
    <ChatPanel
      aria-label="Release report"
      followOutput={false}
      className="mx-auto h-[34rem] w-full max-w-xl"
      header={<ChatPanelHeader title="Release report" />}
    >
      <ChatTranscript label="Recorded release report" className="space-y-3">
        <ChatMessage
          role="assistant"
          source={source}
          sender="Web reviewer"
          timestamp="10:44 AM"
          dateTime="2026-12-11T10:44:00Z"
          readOnly
        >
          <ChatContent
            text={source}
            mode="live"
            renderDirective={(directive) => {
              if (
                directive.name === "artifact" &&
                directive.label === "release/report"
              ) {
                return (
                  <ChatResource
                    title="PR #42 test report"
                    description="18 unit tests passed"
                    onOpen={() => setReport(!report)}
                  >
                    {report && (
                      <ChatOutput
                        title="Unit test receipt"
                        source={'{"build":301,"passed":18,"failed":0}'}
                      >
                        Build 301 completed at 10:42 AM. The browser log was
                        unavailable.
                      </ChatOutput>
                    )}
                  </ChatResource>
                );
              }
              if (directive.name === "note" && directive.label === "handoff")
                return <span>Release handoff</span>;
              return undefined;
            }}
          />
        </ChatMessage>
        <ChatDecision
          readOnly
          title="Retry browser log download"
          status="allowed"
          description="The release owner approved a second attempt."
        />
        <ChatMessage
          role="assistant"
          source="The retry retrieved the browser log. Both browser checks passed."
          sender="Web reviewer"
          actions={
            <ChatPlayback
              status="idle"
              disabled
              onPlay={() => {}}
              onStop={() => {}}
            />
          }
          timestamp="10:46 AM"
          readOnly
        />
      </ChatTranscript>
    </ChatPanel>
  );
}
