# Toolbar

A toolbar keeps the actions you need close to the thing you’re working on.
Use `ToolbarGroup` to keep related buttons together. A `ToolbarSeparator`
marks the start of another group.

Keyboard focus on scene tools uses a neutral outline. A selected canvas slot retains its tinted background.

## Dock controls on a canvas

Keep the subject in view while you arrange the controls. Drag a grip to a
corner, then move another group beside or below it. Each corner grows into
the canvas. On the right, the next group goes to the left. At the bottom,
the next row goes up. The outlines show which positions fit.

Focus a grip and press **Space** to move it with the keyboard. Use the arrows
to choose a position. Press **Enter** to drop or **Escape** to cancel.
You can drag a different grip immediately after either action.

Give `CanvasDock` a positioned parent and an `items` array. Each item has
a stable `id`, an accessible `label`, its starting `corner` and its `content`.
The default `axis` is `row`. Use `column` to start a new row at that wall.
Choose a unique `storageKey` to remember the arrangement in this browser.
Use `onInsetsChange(top, bottom)` to frame the scene clear of the controls.
The canvas keeps receiving pointer events between groups.

## Scene controls

Drag the number between **−** and **+** to zoom in small steps. Double-click
it to return to 1×. Turn on **Pan** to drag the view, or focus the scene
and use the arrow keys. **Reset view** restores both position and zoom.

`SceneToolbar` reads its zoom and pan mode from your viewer. Keep the camera
position there too, so a touch gesture updates the same number as a button
press. Put your own actions before the controls as children and after them in
`end`. For a fixed camera, omit `zoom` to hide the navigation group.

Use `viewKeyDown` on the viewport’s `onKeyDownCapture`. The arrow keys move
the camera, **Shift** increases the step, **+** and **−** zoom, and **0**
resets the view. Pass a `pan(dx, dy)` callback that shifts the picture in
screen pixels. The helper leaves keys in adjacent controls to those controls.

## Props

### `Toolbar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'default' \| 'floating'` | `'default'` | `floating` adds a shadow. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Only `lg` enlarges the padding and corner radius; `sm` and `md` are identical. |
| `className` | `string` | — | Extra classes. |

`ToolbarGroup` and `ToolbarSeparator` accept `className` and native `<div>`
attributes.

### `SceneToolbar`

| Prop | Type | Description |
| --- | --- | --- |
| `zoom` | `ZoomControlProps` | Show the zoom controls and any optional navigation buttons. |
| `pan`, `onPanChange` | `boolean`, `(active: boolean) => void` | Add a button to switch drag mode. |
| `onResetView` | `() => void` | Restore the initial camera. |
| `children`, `end` | `ReactNode` | Actions before and after the navigation controls. |
| `className` | `string` | Position the toolbar inside the viewer. |

### `ZoomControl`

Use this control on its own in a timeline or pass the same props to `SceneToolbar`.

| Prop | Type | Description |
| --- | --- | --- |
| `zoom`, `minZoom`, `maxZoom` | `number` | Current ratio and positive limits. Use `1` for the original scale. |
| `onZoom` | `(ratio: number) => void` | Receive the new absolute ratio. |
| `stepFactor` | `number` | Each button multiplies or divides the ratio by this amount. Defaults to `1.22`. |
| `buttons` | `'signs' \| 'chevrons'` | Choose plus and minus (default) or the compact timeline controls. |
| `className` | `string` | Extra classes for the control. |
