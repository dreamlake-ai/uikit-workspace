import { useState } from "react";
import { ChatComposer, ChatReply, ChatBubble } from "@dreamlake/uikit/chat";

export function ChatComposerStatesSpec() {
  const [workspace, setWorkspace] = useState("release");
  const [draft, setDraft] = useState("");
  const [request, setRequest] = useState(
    "Compare the failing sign-in run with build 420.",
  );
  const [running, setRunning] = useState(true);
  const [queued, setQueued] = useState<string[]>([]);
  return (
    <div className="mx-auto grid w-full max-w-xl gap-2">
      <p className="text-uikit-muted">Focus the composer to see its neutral inset outline.</p>
      <ChatBubble sender="You" source={request} />
      <ChatReply
        sender="Release reviewer"
        source={
          running
            ? "Reading the two browser traces…"
            : "Stopped before the comparison finished."
        }
      />
      {queued.map((message, index) => (
        <ChatBubble key={index} sender="You" source={message} status="Queued" />
      ))}
      <ChatComposer
        value={draft}
        onValueChange={setDraft}
        namespace={{
          value: workspace,
          options: [
            { slug: "release", name: "Release engineering" },
            { slug: "qa", name: "Quality assurance" },
          ],
          onChange: setWorkspace,
        }}
        status={running ? "streaming" : "idle"}
        onQueue={() => {
          setQueued([...queued, draft]);
          setDraft("");
        }}
        onStop={() => {
          setRunning(false);
          setDraft([...queued, draft].filter(Boolean).join("\n"));
          setQueued([]);
        }}
        onSend={() => {
          setRequest(draft);
          setDraft("");
          setRunning(true);
        }}
        placeholder={running ? "Queue a follow-up…" : "Start a new comparison…"}
      />
      <ChatComposer placeholder="Saved review · read only" />
    </div>
  );
}
