import {
  ChatAttentionSummary,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@dreamlake/uikit";
export function ChatAttentionSummarySpec() {
  return (
    <Tabs defaultValue="items" className="grid w-full min-w-0 gap-2">
      <TabsList aria-label="Attention feed states">
        <TabsTrigger value="items">Waiting</TabsTrigger>
        <TabsTrigger value="empty">Empty</TabsTrigger>
        <TabsTrigger value="loading">Loading</TabsTrigger>
        <TabsTrigger value="error">Error</TabsTrigger>
      </TabsList>
      <TabsContent value="empty">
        <ChatAttentionSummary groups={[]} />
      </TabsContent>
      <TabsContent value="loading">
        <ChatAttentionSummary status="loading" />
      </TabsContent>
      <TabsContent value="error">
        <ChatAttentionSummary
          status="error"
          error="The session list could not be loaded."
        />
      </TabsContent>
      <TabsContent value="items">
        <ChatAttentionSummary
          groups={[
            {
              id: "input",
              label: "Needs Your Input",
              items: [
                {
                  id: "review",
                  title: "Review PR 42",
                  detail:
                    "A maintainer asked whether to retry the missing test.",
                  at: "2 hours ago",
                },
              ],
            },
            {
              id: "failed",
              label: "Failures",
              items: [
                {
                  id: "tests",
                  title: "Integration report",
                  detail: "The report expired.",
                },
              ],
            },
          ]}
          note="Only recorded sessions are included."
        />
      </TabsContent>
    </Tabs>
  );
}
