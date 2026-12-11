import { useState } from "react";
import { ChatResource } from "@dreamlake/uikit";

export function ChatResourceSpec() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ChatResource
        title="Unit test report"
        description="PR #42 · 18 passed"
        onOpen={() => setOpen(!open)}
      />
      {open && <p>18 tests passed. No tests failed or skipped.</p>}
    </>
  );
}
