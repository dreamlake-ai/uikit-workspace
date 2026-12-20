import { useState } from "react";
import { SectionedList, ListSection, ListShowMore } from "@dreamlake/uikit";

export function Demo() {
  const [expanded, setExpanded] = useState(false);
  return <SectionedList>
    <ListSection title="Mentions">
      <a href="#mention" data-sectioned-list-row="" className="block rounded-lg px-1.5 py-2">Tom · Launch review</a>
    </ListSection>
    <ListSection title="Threads">
      <a href="#workspace" data-sectioned-list-row="" className="block rounded-lg px-1.5 py-2">Launch workspace</a>
      {expanded && <a href="#research" data-sectioned-list-row="" className="block rounded-lg px-1.5 py-2">Research notes</a>}
    </ListSection>
    <ListShowMore aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : "Show more"}</ListShowMore>
  </SectionedList>;
}
