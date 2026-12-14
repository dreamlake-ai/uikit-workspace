import { ChatQuote } from "@dreamlake/uikit";

export function ChatQuoteStatesSpec() {
  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-2"
      aria-label="Recorded source references"
      role="group"
    >
      <ChatQuote title="Release handoff" lines={[8, 8]} readOnly />
      <ChatQuote title="Earlier review" readOnly />
    </div>
  );
}
