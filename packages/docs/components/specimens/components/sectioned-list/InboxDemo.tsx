import { useState } from "react";
import {
  SectionedList,
  ListSection,
  ListShowMore,
  CollectionRow,
} from "@dreamlake/uikit";
import { Lock, MessageSquare, SquareTerminal } from "lucide-react";

const inbox = [
  { name: "Launch review", icon: MessageSquare, badge: "@2" },
  { name: "Unread planning", icon: MessageSquare, badge: "1" },
  { name: "Tom", icon: Lock },
  { name: "Quiet planning", icon: MessageSquare },
  { name: "Design notes", icon: MessageSquare },
];

export function InboxDemo() {
  const [all, setAll] = useState(false);
  return (
    <SectionedList>
      <ListSection
        title="Inbox"
        end={`${inbox.length}`}
        footer={
          <ListShowMore aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? "Show less" : "Show more"}
          </ListShowMore>
        }
      >
        {(all ? inbox : inbox.slice(0, 3)).map(({ name, icon: Icon, badge }) => (
          <CollectionRow
            key={name}
            compact
            icon={<Icon size={18} />}
            name={<a href={`#${name}`}>{name}</a>}
            nameText={name}
            badge={badge && <span className="text-xs">{badge}</span>}
          />
        ))}
      </ListSection>
      <ListSection title="Threads">
        <CollectionRow
          compact
          icon={<SquareTerminal size={18} />}
          name={<a href="#workspace">Launch workspace</a>}
          nameText="Launch workspace"
          meta="2h"
        />
      </ListSection>
    </SectionedList>
  );
}
