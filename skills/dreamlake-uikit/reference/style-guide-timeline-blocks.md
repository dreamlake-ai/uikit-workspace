# Timeline blocks

A block spans a duration. A diamond marks one instant. Choose a phase or seek on any ruler to compare the four palettes at the same time. Select the diamond at 1.72 s to inspect the grip, or the one at 3.32 s to see two actions together.

## Picking a palette

Start with **Brand**. It uses the DreamLake accent token, `--uikit-accent` (#23aaff). Choose **Outline** when the background should remain visible through every state. Iris and Ember repeat every four intervals in source order. A phase keeps its color as you zoom. Keep status and errors in separate labels so these colors can describe sequence.

Use `timelinePadding` to reserve space after the ruler and all its lanes. The example keeps at least 300 px for the plot when space allows. The recording still ends at five seconds.

## Custom content

[Timeline](/components/timeline/) and [Waterfall](/components/waterfall/) accept the same functions. Leave them out to use the standard diamond and metadata list. Keep the returned decorations non-interactive. The component handles focus, selection, keyboard commands and seeking.

```tsx
const [actions] = useState(() => createUserActions())
const onGrip = () => actions.record(1.72, "Grip", "Closed the left gripper", { opening: 18 })

return <WaterfallTimeline
  currentTime={time} duration={5} onSeek={setTime}
  phases={phases} userActions={actions} blockPalette="outline"
  renderSegment={(phase, { index }) => <>{index + 1} · {phase.label}</>}
  actionPlugins={{
    renderMarker: items => <span style={{ color: items.length > 1 ? "var(--uikit-accent)" : undefined }}>◆</span>,
    renderMetadata: event => event.metadata?.opening != null
      ? <small>Opening {String(event.metadata.opening)} mm</small>
      : null,
  }}
/>
```

Keep the action store stable across renders. Record inputs when they happen. Seeking through history should never replay a physical command.
