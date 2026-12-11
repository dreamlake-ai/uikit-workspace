import { useState } from "react";
import { ReasoningBlock } from "@dreamlake/uikit";

export function ReasoningBlockSpec() {
  const [open, setOpen] = useState(false);
  return (
    <ReasoningBlock
      summary="Checked the unit test report"
      open={open}
      onOpenChange={setOpen}
      toggleLabels={{ show: "Show summary", hide: "Hide summary" }}
      status="Summary interrupted"
      note="The run ended before the browser report arrived."
    >
      The unit test job reported 18 passing tests.
    </ReasoningBlock>
  );
}
