# Panel patterns

Four ways DreamLake arranges panels, each built from components on this site.
All names and content in the examples are made up, and nothing is fetched.

| You want to | Use | Built from |
| --- | --- | --- |
| Look at an item without leaving a list | [Quick view](#quick-view-for-scenes-and-bundles) | [Dialog](reference/components-dialog.md) |
| Work on one item with memos or chat beside it | [Full page with docked panels](#full-page-with-docked-panels) | [PanelLayout](reference/components-panel-layout.md) |
| Keep a list beside the selected item | [List and detail columns](#list-and-detail-columns) | [ResizableLayout](reference/components-resizable-layout.md) |
| Switch between related views in one place | [Tabs in one panel](#tabs-in-one-panel) | [TabbedContainer](reference/components-tabbed-container.md) |

For a short side task over the current page, see [Drawer](reference/components-drawer.md);
for one image, video or plot over a dark backdrop, see
[Media Viewer](reference/components-media-viewer.md).

## Quick view for Scenes and Bundles

> **Warning:** This pattern is still under review in the DreamLake app and may change. It is
> not a uikit component. The example composes `Dialog` and `Button` to show the
> layout; the app's version also covers artifacts and loads real viewers and data.

A modal over the list that opened it. The list stays mounted and dimmed, so
closing returns to the same place. Open a sample card:

- **One shell.** One outer radius and one seam between the two sides. No inset
  card around the viewer and no title bar above it.
- **Large side.** A Scene's live viewer, edge to edge, or a Bundle's entries
  with space around them. A still image says that it is one.
- **Details pane.** Owner, title, type and version, description, then the
  actions. **Try** starts the live view and **Stop** ends it.
- **Open** leaves the quick view for the item's full page, which has the
  [docking panels](#full-page-with-docked-panels). The quick view does not dock
  anything itself. In this example, Open jumps to the docked example below.
- **Close** sits at the outer top-right; when stacked it has its own strip above
  the viewer. Escape and the backdrop also close;
  `managedFocus` keeps focus inside and returns it to the card.
- **Narrow** (below 768px) the sides stack. Each side scrolls on its own.
- **Loading, failed and empty** entries each say so, and a failure offers
  Retry. Use the selector above to see each in the Bundle.

Not shown here: the 3D and artifact viewers need the app, its permissions and
their runtime assets, so this site shows a labelled placeholder.

## Full page with docked panels

The item's own page takes the wide panel; memo and chat share a tab group beside
it. Drag the divider, or drag a tab to re-dock it. Below 768px one panel shows
at a time. Here the panels hold sample text: memo and chat themselves, and the
app's saved layouts and addresses, are app features and are not part of uikit.

## List and detail columns

Drag the divider to resize. Below 768px one column shows at a time: choosing a
row moves to Details, and the tabs go back to the list.

## Tabs in one panel

Group related views as tabs in one panel rather than stacking panels, and put
the view's actions at the right of the tab row.
