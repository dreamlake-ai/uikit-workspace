# Number Pair

When you send a command to a robot, how close does it get? `NumberPair` puts the
measurement next to the target. Both columns stay aligned as the values change.

The left gripper is still closing. It is 68.5% open and the target is 55%.
The line shows the measured opening. The small tick marks the target.

## Add readings to a row

If your table already has row labels, use `variant="insert"`. It keeps the
label available to screen readers and fits both readings on one line.
Use `NumberPairHead` once above the group. See [Dyna topics in Waterfall](/components/waterfall/#compare-measurements-with-commands)
for a working example.

```tsx
<NumberPairHead variant="insert" label="/observations/" />
<NumberPair variant="insert" label="Left gripper opening in percent"
  measured={68.5} target={55} />
```

To show just one measurement, omit `target`. Pass `null` when a sample is
missing. Inserts keep the numbers aligned across rows even if the target is empty. Use [Number Inputs](/components/number-inputs/)
when the reader can edit a value.

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `label` | Required on rows | Names the signal or group. Accepts a React node. |
| `measured` | Required on rows | Measured number. A missing or nonfinite value displays as a dash. |
| `target` | Omitted | Adds a second column. A null target displays as a dash. |
| `range` | Omitted | Sets the line endpoints as `[min, max]`. Only the line and tick clip to the range. |
| `unit` | Omitted | Places a unit after the label or before the two inserted readings. |
| `precision` | `1` | Fractional digits from 0 to 20. |
| `targetPrecision` | `precision` | Fractional digits in the target column. |
| `variant` | `"row"` | Use `"insert"` for a 24px line without a track. |
| `measuredLabel`, `targetLabel` | `"Measured"`, `"Target"` | Column names for the header and for screen readers. |
| `title`, `className` | Omitted | Native title and extra classes on the row. |

`NumberPairHead` accepts `label`, `unit`, `variant`, `measuredLabel` and
`targetLabel`. Set `targetLabel={null}` for a single column.
