import { useState } from "react";
import { ReasoningBlock } from "@dreamlake/uikit";

export function ReasoningBlockSpec() {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid min-w-0 gap-3">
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
      <ReasoningBlock
        summary="Comparing the two reports"
        status="In progress"
      />
      <ReasoningBlock
        summary="Summary withheld"
        note="This record contains no public summary."
      />
    </div>
  );
}
