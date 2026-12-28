# Tabs

An animated tab switcher with two visual variants. Both share the same
controlled / uncontrolled API — only the appearance changes. Content rendering
is left to the caller.

## Underline (default)

The default `underline` variant: a sliding bottom indicator under the active
tab.

## Controlled

## Count badges

Add `count` to any tab to show a pill badge. Badge opacity and background
respond to active and hover state.

## Small size

Use `size="sm"` for a compact 12px tab bar.

## Segment variant

A classic segmented control: tinted container background, active tab gets a
raised pill filled with `--uikit-segment-thumb` — the page background, in both
themes. The track is a recess below the page: ink-5 in light, and in dark
`--uikit-segment-track` (32% black over `--bg`), since a dark ink-5 tint would sit
*above* the page and leave the pill looking sunken. The pill is
re-measured whenever a tab changes size (a label that loads late, a font swap, a
container resize), so it never lags behind the tab it marks. `label` accepts any
`ReactNode` — pass icons or text.

The segment control is **square by default**: small per-size radii (3px at
`xs` up to 8px at `lg`). Pass `shape="round"`, or use the `TabsRound` preset
(a segment `Tabs` with `shape="round"`), for a stadium track, thumb and
segments. The example shows both side by side. `shape` has no effect on the
`underline` variant.

## Keyboard and screen readers

- **Underline** is a WAI-ARIA tablist. The row is one Tab stop — the selected
  tab (or the first, if none is). `←` / `→` move along the row and wrap,
  `Home` / `End` jump to the ends, and selection follows focus; `Enter` and
  `Space` also select.
- **Segment** is a set of toggle buttons, not tabs: a `role="group"` whose
  buttons carry `aria-pressed`. Each button is its own Tab stop. Give
  icon-only segments a `title` — it is the button's accessible name as well
  as its tooltip.
- Both show an inset 2px neutral ring on **keyboard** focus only
  (`:focus-visible`); pointer users never see it.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tabs` | `Tab[]` | — | Array of tab descriptors. |
| `variant` | `'underline' \| 'segment'` | `'underline'` | Visual style. |
| `value` | `string` | — | Controlled active tab value. |
| `defaultValue` | `string` | `tabs[0]` | Initial tab in uncontrolled mode. |
| `onChange` | `(value: string) => void` | — | Called when the user picks a tab — by click, arrow keys, `Enter` or `Space`. |
| `onValueChange` | `(value: string) => void` | — | Alias for `onChange`. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `'md'` | Controls text size and button dimensions across all variants. |
| `indicatorHeight` | `number` | `4` | Indicator thickness in px. `underline` variant only. |
| `shape` | `'square' \| 'round'` | `'square'` | Corner shape. `segment` variant only. `round` = stadium track and pill (`TabsRound`). |
| `className` | `string` | — | Extra classes on the container. |

### Tab

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` | Unique identifier for the tab. |
| `label` | `ReactNode` | Content rendered inside the tab — string, icon, or any element. |
| `count` | `number` | Count badge shown next to the label. `underline` variant only. |
| `title` | `string` | Tooltip text and accessible name. Set it on icon-only segment tabs. |

## Compound API

Instead of the data-driven `tabs` prop, you can compose the tab bar and its
panels from sub-components. Pass `value` / `defaultValue` and
`onValueChange` (or `onChange`) to `Tabs`, then place `TabsList` /
`TabsTrigger` / `TabsContent` as children. Each `TabsContent` renders only
when its `value` matches the active tab.

```tsx
<Tabs defaultValue="overview" onValueChange={setTab}>
  <TabsList>
    <TabsTrigger value="overview">Overview</TabsTrigger>
    <TabsTrigger value="activity">Activity</TabsTrigger>
  </TabsList>
  <TabsContent value="overview">…</TabsContent>
  <TabsContent value="activity">…</TabsContent>
</Tabs>
```

### `TabsList`

Row container for the triggers. Accepts any `<div>` props plus `className`.

### `TabsTrigger`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | Identifier this trigger activates. Required. |
| `className` | `string` | — | Extra classes on the button. |

Also forwards native `<button>` attributes (`onClick`, `disabled`, …).

### `TabsContent`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | Panel is shown only when this matches the active tab. Required. |
| `className` | `string` | — | Extra classes on the panel. |
