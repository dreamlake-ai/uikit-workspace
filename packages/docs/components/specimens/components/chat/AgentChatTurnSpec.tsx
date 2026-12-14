import {
  AgentChatTurn,
  ChatResource,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@dreamlake/uikit";

export function AgentChatTurnSpec() {
  return (
    <Tabs defaultValue="result" className="grid w-full min-w-0 gap-3">
      <TabsList aria-label="Turn snapshots">
        <TabsTrigger value="result">Result</TabsTrigger>
        <TabsTrigger value="running">In progress</TabsTrigger>
        <TabsTrigger value="short">Short answer</TabsTrigger>
      </TabsList>
      <TabsContent value="running">
        <AgentChatTurn
          request={{
            sender: "You",
            source: "Did the integration checks pass?",
          }}
          activity={{
            items: [
              {
                id: "report",
                kind: "tool",
                label: "Read integration report",
                status: "running",
                progress: "Checking the latest run",
              },
            ],
          }}
        />
      </TabsContent>
      <TabsContent value="short">
        <AgentChatTurn
          request={{ sender: "You", source: "Which PR is open?" }}
          answer={{ sender: "Assistant", source: "PR #42 is open." }}
        />
      </TabsContent>
      <TabsContent value="result">
        <AgentChatTurn
          request={{
            sender: "You",
            source: "Did the unit and integration checks pass?",
          }}
          activity={{
            label: "Worked · 2 tool calls · 1 failed",
            items: [
              {
                id: "units",
                kind: "tool",
                label: "Read unit results",
                status: "complete",
                detail: "18 tests passed.",
              },
              {
                id: "report",
                kind: "tool",
                label: "Read integration report",
                status: "failed",
                detail: "The report expired before the check finished.",
              },
            ],
          }}
          results={
            <ChatResource
              title="Unit test report"
              description="18 passed"
              collapsible
            >
              The run completed with 18 passes and no failures.
            </ChatResource>
          }
          answer={{
            sender: "Assistant",
            source:
              "All 18 unit tests passed. The integration result is unavailable.",
          }}
        />
      </TabsContent>
    </Tabs>
  );
}
