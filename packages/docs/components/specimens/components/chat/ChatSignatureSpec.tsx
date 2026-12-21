import { useState } from "react";
import { ChatBubble, ChatReply } from "@dreamlake/uikit/chat";
import { Check, ListTodo, Pencil, Send, Trash2 } from "lucide-react";

export function ChatSignatureSpec() {
  const [selected, setSelected] = useState("None");
  return (
    <div data-chat-signature-specimen="" className="grid gap-4">
      <p className="text-uikit-12 text-uikit-muted">
        Resize the panel: secondary controls fold into More, while Fork and Copy
        stay beside the author.
      </p>
      {[290, 620].flatMap((width) =>
        ["own", "other", "agent"].map((identity) => {
          const Message = identity === "agent" ? ChatReply : ChatBubble;
          return (
            <div
              key={`${width}:${identity}`}
              data-signature-identity={identity}
              data-signature-width={width}
              style={{ width, maxWidth: "100%" }}
            >
              <Message
                sender={
                  identity === "own"
                    ? "Ge"
                    : identity === "other"
                      ? "Tom"
                      : "geyang · Embr"
                }
                avatar={
                  identity === "own" ? undefined : (
                    <span className="inline-flex size-4 items-center justify-center rounded bg-uikit-accent text-[9px] text-white">
                      E
                    </span>
                  )
                }
                source="The checklist is ready for review."
                onFork={() => setSelected("Fork")}
                timestamp="09:01 AM"
                status="Not confirmed"
                actions={
                  <>
                    {[
                      [Check, "Resolve discussion"],
                      [Send, "Send a direct message"],
                      [ListTodo, "Start task"],
                      [Pencil, "Edit"],
                      [Trash2, "Delete"],
                    ].map(([Icon, label]) => {
                      const Glyph = Icon as typeof Check;
                      return (
                        <button
                          type="button"
                          className="inline-flex size-5 shrink-0 items-center justify-center rounded text-uikit-muted pointer-coarse:size-9 [&_svg]:size-3"
                          key={String(label)}
                          aria-label={String(label)}
                          onClick={() => setSelected(String(label))}
                        >
                          <Glyph aria-hidden="true" />
                        </button>
                      );
                    })}
                  </>
                }
              />
            </div>
          );
        }),
      )}
      <output aria-label="Selected signature action">{selected}</output>
    </div>
  );
}
