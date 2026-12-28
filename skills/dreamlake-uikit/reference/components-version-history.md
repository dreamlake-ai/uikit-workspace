# Version history

Use `VersionList` to display saved versions and `VersionDiff` to show a text
comparison. The consumer owns version identifiers, selection, pagination, and
the diff calculation.

```tsx
import { VersionDiff, VersionList } from "@dreamlake/uikit";

<VersionList
  label="Version history"
  entries={[{ id: "v2", title: "Review notes", detail: "Version 2" }]}
  selectedId="v2"
  onSelect={setSelectedVersion}
/>

<VersionDiff
  parts={[
    { kind: "same", text: "Review\n" },
    { kind: "removed", text: "First draft\n" },
    { kind: "added", text: "Ready for review\n" },
  ]}
/>
```

A selected version uses a tinted fill and the same border as the other versions.
