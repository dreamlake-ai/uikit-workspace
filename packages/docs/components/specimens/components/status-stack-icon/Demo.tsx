import { useState } from "react";
import {
  Button,
  BindrCollectionIcon,
  CollectionEntry,
  StatusStackIcon,
  type StatusStackCounts,
} from "@dreamlake/uikit";
const examples: {
  label: string;
  counts: StatusStackCounts;
  complete: boolean;
}[] = [
  {
    label: "All passed",
    counts: { passed: 12, failed: 0, other: 0 },
    complete: true,
  },
  {
    label: "Mixed outcomes",
    counts: { passed: 7, failed: 2, other: 3 },
    complete: true,
  },
  {
    label: "Failures and passes",
    counts: { passed: 8, failed: 2, other: 0 },
    complete: true,
  },
  {
    label: "Running with mixed outcomes",
    counts: { passed: 4, failed: 1, running: 2, other: 1 },
    complete: false,
  },
  {
    label: "Running without failures",
    counts: { passed: 4, failed: 0, running: 2, other: 1 },
    complete: false,
  },
  {
    label: "Other outcomes",
    counts: { passed: 0, failed: 0, other: 4 },
    complete: true,
  },
  {
    label: "Incomplete inventory",
    counts: { passed: 5, failed: 0, other: 0 },
    complete: false,
  },
  {
    label: "Empty inventory",
    counts: { passed: 0, failed: 0, other: 0 },
    complete: true,
  },
];
/** Groups a row can select: a terminal failure, a terminal pass, and a run in progress. */
const groups: {
  id: string;
  name: string;
  counts: StatusStackCounts;
  complete: boolean;
}[] = [
  {
    id: "quality",
    name: "Model quality",
    counts: { passed: 8, failed: 2, other: 0 },
    complete: true,
  },
  {
    id: "smoke",
    name: "Smoke tests",
    counts: { passed: 6, failed: 0, other: 0 },
    complete: true,
  },
  {
    id: "nightly",
    name: "Nightly evaluation",
    counts: { passed: 4, failed: 0, running: 2, other: 1 },
    complete: false,
  },
];
export function Demo() {
  const [complete, setComplete] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <section aria-label="Status stack example" className="space-y-4 p-4">
      <ul className="space-y-3">
        {examples.map((item) => (
          <li key={item.label} className="flex items-center gap-3">
            <StatusStackIcon {...item} />
            <span className="text-uikit-12">{item.label}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <StatusStackIcon
          label="Interactive group"
          counts={{ passed: 3, failed: 0, other: 0 }}
          complete={complete}
        />
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={complete}
          onClick={() => setComplete(!complete)}
        >
          Inventory complete
        </Button>
      </div>
      <section
        aria-label="Collection disclosure motion"
        className="space-y-3 max-w-sm"
      >
        <p className="text-uikit-12 text-uikit-muted">
          Hover for a hint; click to select a group. Finished groups trade their
          layers for one full-size mark; a running group stays fanned.
        </p>
        {groups.map((group) => {
          const open = selected === group.id;
          return (
            <button
              key={group.id}
              type="button"
              data-collection-motion=""
              aria-pressed={open}
              onClick={() => setSelected(open ? null : group.id)}
              className="flex items-center gap-3 w-full text-left text-uikit-12"
            >
              <StatusStackIcon
                active={open}
                counts={group.counts}
                complete={group.complete}
                label={group.name}
              />
              <span>{group.name}</span>
            </button>
          );
        })}
        <button
          type="button"
          data-collection-motion=""
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-3 w-full text-left text-uikit-12"
        >
          <BindrCollectionIcon open={expanded} />
          <span>Linked Bindrs</span>
        </button>
        <CollectionEntry
          label="All Bindrs"
          expanded={expanded}
          onExpandedChange={setExpanded}
          size="sm"
        />
      </section>
    </section>
  );
}
