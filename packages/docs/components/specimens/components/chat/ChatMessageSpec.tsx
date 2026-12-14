import {
  ChatMessage,
  ChatTranscript,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@dreamlake/uikit";

export function ChatMessageSpec() {
  return (
    <Tabs defaultValue="conversation" className="grid w-full min-w-0 gap-2">
      <TabsList aria-label="Message snapshots">
        <TabsTrigger value="conversation">Conversation</TabsTrigger>
        <TabsTrigger value="interrupted">Interrupted</TabsTrigger>
        <TabsTrigger value="archive">Saved</TabsTrigger>
      </TabsList>
      <TabsContent value="interrupted">
        <ChatMessage
          role="assistant"
          sender="PR reviewer"
          status="Interrupted"
          source="I found the unit test report."
        />
      </TabsContent>
      <TabsContent value="archive">
        <ChatTranscript label="Saved conversation">
          <ChatMessage
            readOnly
            role="system"
            label="Session"
            source="Review resumed."
          />
          <ChatMessage
            readOnly
            role="tool"
            label="Saved tool record"
            source="18 tests passed."
            status="Outcome unknown"
          />
        </ChatTranscript>
      </TabsContent>
      <TabsContent value="conversation">
        <ChatTranscript
          label="Test report conversation"
          className="w-full space-y-2"
        >
          <ChatMessage
            role="user"
            sender="Morgan"
            source="Did the tests pass for PR #42?"
          />
          <ChatMessage
            role="assistant"
            source={
              "**PR #42** is open.\n\n- 18 unit tests passed.\n- The integration report expired."
            }
            sender="PR reviewer"
            timestamp="10:42 AM"
            dateTime="2026-12-11T10:42:00Z"
            status="Complete"
          />
        </ChatTranscript>
      </TabsContent>
    </Tabs>
  );
}
