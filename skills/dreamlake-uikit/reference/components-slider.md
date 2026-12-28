# Slider

A horizontal slider with one or more thumbs. `value` is always a `number[]`,
so a single-thumb slider holds one entry and a range holds two. Pointer drag
and arrow-key stepping are built in. Click the track to focus the nearest thumb.
Use Home and End to reach the limits, even when the final step is shorter.

The thumb is an upright bar, 8px wide and 18px tall with 3px corners, centered
on its value. It has the shape of the playback handle in
[MediaScrubber](/components/media-transport/). It keeps its accent fill, grows by a
quarter on hover, and turns gray when disabled. Keyboard focus adds a
translucent ink ring that follows the bar.

The bar takes the pointer over an invisible area 16px wide. Give the slider a
height, such as `className="h-7"`, to make the whole row draggable. In a slider with a height
below 18px, the bar shrinks to fit, down to 14px.

To resize the bar, set these CSS variables on the slider or on any parent:

| Variable | Default | Use |
| --- | --- | --- |
| `--uikit-slider-handle-width` | `8px` | Width of the bar. |
| `--uikit-slider-handle-height` | `18px`, or less in a low slider | Height of the bar. |

## Basic

A single-thumb controlled slider. Pass `value` and `onValueChange` to drive it
from state.

## Range

Provide two entries in `value` for a two-thumb range. Thumbs stay ordered, so
they never cross.

## Steps

Set `step` to a coarser interval and pass `showStep` to draw tick markers along
the track. Values snap to the nearest step.

Use `continuous` to drag between steps. For example, a slider can follow
a robot between recorded frames while the arrow keys still move one frame.

## Props

For media or chart surfaces, `usePointerDrag` shares the same press-and-drag
interaction. Hover does not change the value. The pointer is captured until
release; cancellation, Escape, loss of capture, and window blur end the gesture.
The host supplies `touchAction` and keyboard controls. `onDrag` receives press,
held movement, and release; `onCancel` ends without a release callback.

| Prop            | Type                        | Default | Description                                   |
| --------------- | --------------------------- | ------- | --------------------------------------------- |
| `value`         | `number[]`                  | —       | Controlled thumb values. One entry per thumb. |
| `defaultValue`  | `number[]`                  | `[min]` | Initial values in uncontrolled mode.          |
| `onValueChange` | `(value: number[]) => void` | —       | Called when a thumb moves.                    |
| `min`           | `number`                    | `0`     | Minimum value of the track.                   |
| `max`           | `number`                    | `100`   | Maximum value of the track.                   |
| `step`          | `number`                    | `1`     | Snap interval for thumb values.               |
| `disabled`      | `boolean`                   | `false` | Disable pointer and keyboard interaction.     |
| `continuous`    | `boolean`                   | `false` | Allow pointer positions between steps.        |
| `showStep`      | `boolean`                   | `false` | Draw step tick markers along the track.       |
| `thumbLabel` | `string` | — | Accessible name on the thumb (the `role="slider"` element). |
| `getValueText` | `(value: number) => string` | — | `aria-valuetext` for a value, e.g. a time readout. |
| `className`     | `string`                    | —       | Extra classes on the container.               |
