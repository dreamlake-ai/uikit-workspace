# VideoAnnotator

A video player with an **editable, contiguous segment timeline** — the labeling
surface for splitting a clip into consecutive phases and captioning each one.
It owns the `<video>` element, a transport bar (prev/next segment, frame-step,
play/pause, playback speed) and a percentage-positioned timeline strip with
drag-to-move boundaries and click-to-scrub. The transport is always one row,
sized to the player's own width rather than the window's. Play / pause always
sits on the bar's exact centre, under the centred video and the timeline's zoom
pill, with the step buttons symmetric around it; the left and right groups sit
at the edges and never push it. As the player narrows it gives things up in
order, as soon as the wider side group no longer fits beside the centred cluster. First the time readout hides. Then speed, merge and
the hand-pose toggle fold into a "⋯" menu, which repeats the readout at its
top. Then frame step joins them, and last segment prev / next. Play / pause,
split and "⋯" always stay. Keyboard shortcuts keep working for anything folded.
Controls never overlap, wrap or run past the video. The slim progress rail
under the video fills in the accent blue as the clip plays — the same blue as
the timeline playhead and the selected segment — over a quiet rail mixed from
the page tokens, and its upright handle, shaped like the kit Slider's (8 by 14px in this low rail), shows on hover
a quarter larger and, only while you drag, wears a thin 2px accent ring. Hovering a segment shows its caption only when the lane cuts it off (or
its pre-edit caption, for an edited segment), in a chip above the ruler. The playback-speed
menu is the kit dropdown menu: its surface and elevation, a wedge aimed at the
speed button, a check on the current rate, and arrow-key navigation. Segments always tile the whole clip
with no gaps or overlaps (`end === next.start`); any structural edit resets the
`verified` flag on the affected segments. Playback runs **continuously across
segments** — the selection follows the playhead and stops at the last segment's
end (no per-segment loop).

Drag the zoom value left or right to change the time scale. With the number
focused, press an arrow key to adjust it or **0** to return to 1×. The
[shared zoom control](reference/components-toolbar.md#scene-controls) uses chevrons here.

The component is **controlled** on `segments` + `selectedIndex`: it runs the
split/merge/boundary invariants internally and hands the host a fresh array via
`onSegmentsChange`, so the host owns state and persistence.

Buffering uses the shared Braille `Spinner` with a static “Loading…” label. See [Loading & progress](reference/style-guide-loading.md).

## Demo

Click the video frame to play/pause. Drag a boundary to move it, double-click a
boundary to merge, click a segment to select it and seek to its start (click the
already-selected segment again to seek to that exact spot within it), drag
anywhere on the track to scrub. On the slim progress rail, press and hold to seek,
then drag; hovering alone does not move playback. The rail captures the pointer
until release, and cancels the drag on Escape, pointer cancellation, or window blur.
Selecting never auto-plays — it preserves the current play/pause state. Use the
`− N× +` control in the transport bar to magnify the timeline 1→2→4→8→16× when
segments are crowded; the view centers on the playhead and can be scrolled
horizontally, and follows the playhead during playback. Keyboard: `Space`
play/pause, `←`/`→` step frame (`Shift` = 1s, `Alt` = nudge playhead to
boundary), `,`/`.` or `j`/`k` prev/next segment, `s` split, `Backspace` merge,
`a` approve.

## Dense timelines

The full overview keeps every segment visible as a colored cell. When a cell is
narrower than its text, the caption — and, at the smallest widths, its index —
is hidden instead of laying out unreadable text. Hover still shows the full
caption; zooming in reveals the inline text again. Near the overview, cells stay
mounted while you zoom; at higher magnification, only cells around the visible
time window are rendered. Selection, scrubbing, and boundary edits continue to
use the original segment indices.

## Multiple tracks

Pass `tracks` instead of `segments` to label several parallel lanes over the
same clip (e.g. phase / gripper / events). Each track is a full editor — its own
split / merge / boundary-drag / select — but only the **active** track (bright
lane, highlighted header) takes edits at a time. Click any lane's segment or its
header to make it active; the left `×` removes a track and `+ Track` appends a
new full-length lane. The ruler, playhead and hover readout span every lane.
Single-track callers (`segments`) are unaffected.

## Driving it from a ref

Set `enableKeyboard={false}` and drive the widget through its imperative handle
(`split`, `merge`, `stepFrame`, `gotoBoundary`, `goToSegment`, `play`, `pause`,
`toggleApprove`) when the host owns its own transport chrome or a global shortcut
scheme. `goToSegment(index)` selects a segment and seeks to its start — the same
action as clicking it — so a host list can drive selection and let the component
own the seek.

## View only

Set `readOnly` for a viewer who may watch and navigate but not edit — a signed-out
visitor on a public page, say. Split and merge leave the transport and its `⋯`
menu, the timeline drops its boundary drag handles, and lanes lose their add /
remove entries. `s`, `a` and `Backspace` are not bound at all, and the ref's
edit methods do nothing, so no edit callback ever fires. Playback, seeking,
frame and segment stepping, zoom, lane selection and the hand-pose toggle work
as usual.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `videoUrl` | `string \| null` | — | Video source URL. Empty shows a placeholder in the stage. |
| `videoTitle` | `string` | — | Title shown in a header row above the video (e.g. the clip name). |
| `videoSubtitle` | `string` | — | Monospace subtitle beside the title (e.g. the file path). |
| `headerLeading` | `ReactNode` | — | Element at the start of the header row (e.g. a "show list" button). |
| `showDescription` | `boolean` | `false` | Render the boxed description editor for the selected segment below the timeline. |
| `onDescriptionChange` | `(index: number, value: string) => void` | — | Fired when the description editor changes. Required for it to be interactive. |
| `segments` | `Segment[]` | — | Controlled segment list (single-track mode). Provide `segments` **or** `tracks`. |
| `selectedIndex` | `number` | — | Controlled index of the active segment (within the active track). |
| `onSegmentsChange` | `(next: Segment[]) => void` | — | Fired after a structural edit in single-track mode. |
| `onSelectedChange` | `(index: number) => void` | — | Fired when the active segment changes. |
| `onApproveToggle` | `(index: number, verified: boolean) => void` | — | Fired when the user toggles verification (`a`). |
| `tracks` | `Track[]` | — | Controlled track list (multi-track mode). Stacks one editable lane per track; takes precedence over `segments`. |
| `activeTrackIndex` | `number` | `0` | Controlled index of the active (editable) track. |
| `onTracksChange` | `(next: Track[]) => void` | — | Fired after a structural edit in multi-track mode (full track list). |
| `onActiveTrackChange` | `(index: number) => void` | — | Fired when the active track changes (click a lane/header, add/remove). |
| `allowAddTracks` | `boolean` | `true` | Show the `+ Track` control in multi-track mode. |
| `onAddTrack` | `() => void` | — | Custom add-track handler. If omitted, appends a default full-length track via `onTracksChange`. |
| `onRemoveTrack` | `(index: number) => void` | — | Custom remove-track handler. If omitted, drops the track by index via `onTracksChange`. |
| `duration` | `number` | — | Authoritative clip duration (s). Falls back to the video's `loadedmetadata` duration, then the largest segment end. |
| `extractFps` | `number \| null` | `30` | Frames-per-second for frame-stepping granularity (`←`/`→`). |
| `srcFps` | `number \| null` | `extractFps` → `30` | Source fps for the "· fN" frame readout. |
| `speeds` | `number[]` | `[0.25,0.5,1,1.5,2]` | Playback-speed options for the speed dropdown. |
| `enableKeyboard` | `boolean` | `true` | Install the document-level keyboard shortcuts. Set `false` to drive only via the ref. |
| `readOnly` | `boolean` | `false` | View only: no split / merge (inline or in `⋯`), boundary handles or add / remove-track entries; `s`, `a` and `Backspace` unbound; the ref's edit methods are no-ops; the description box (`showDescription`) is read-only. Viewing controls are unchanged. |
| `className` | `string` | — | Extra classes on the root element. |

### Segment

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` (optional) | Stable identity preserved across split/merge (split keeps the left id + mints one for the right half; merge keeps the earlier id). Track review flags / React keys by this, not the array index. Backfilled if omitted. |
| `start` | `number` | Segment start time in seconds. |
| `end` | `number` | Segment end time in seconds (`= next.start` after normalization). |
| `description` | `string` | Free-text caption for the phase. |
| `verified` | `boolean` | Human-confirmed flag; reset by structural edits. |

### Track

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Stable identity for the lane (used as the React key). |
| `name` | `string` | Label shown in the track header gutter. |
| `segments` | `Segment[]` | The lane's contiguous segments. |
