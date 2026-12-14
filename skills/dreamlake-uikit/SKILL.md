---
name: dreamlake-uikit
description: DreamLake uikit is the React component library and design contract — surfaces, ink, semantic color, type, geometry, and the zebra-list patterns shared by every DreamLake page. Use when answering questions about DreamLake (Overview, Style guide, LLM-Readable Docs, Color, Typography, Spacing & layout, Iconography, Elevation & depth, Border & radius, Motion, Loading & progress, Zebra lists, Tab surfaces, Button, Split Button, Toggle, Toolbar, Form Layout, Field, Label, Input, TextField, Number Inputs, Select, Checkbox, Switch, Slider, Dial, Chat, ChatPanel, ChatPanelHeader, ChatPanelAction, ChatEmpty, ChatAttentionSummary, ChatHistory, ChatViewport, ChatTranscript, AgentChatTurn, ChatContent, ChatMessage, ActivityTimeline, ReasoningBlock, ToolCall, AgentTree, AgentDetails, ChatQuote, ChatAttachment, ChatOutput, ChatPlayback, ChatResource, ChatDecision, ChatInputRequest, ChatComposer, ChatComposerChoice, ChatCommandList, ChatUsage, Chat sources, FilterBar, ListSearchInput, CollectionList, ListDivider, Tree View, AgentChatToolbar, Compact tree list, VirtualList, VirtualListFlow, SideNav, BreadcrumbTree, OutlineRail, Tabs, Tab Row, Panel tabs, Layout, ResizableLayout, PanelLayout, Layout controller, TabbedContainer, ProfileLayout, Collapsible, Sync Scroll, Menu, Dropdown Menu, Context Menu, Popover, Tooltip, Dialog, Alert Dialog, Modal, Drawer, File Drop Overlay, Card, ProfileCard, PreviewStack, Avatar, Badge, Tag, UIKit Badge, Toast, Spinner, Skeleton, ProgressRail, StatusStackIcon, PdfView, Media Viewer, Media Transport, VideoAnnotator, CodeBlock, LogViewer, Waterfall, Version history, Theme, useIsMobile, Mouse Cursor Icons, Pipeline Graph, Anatomy, Pipeline Graph JSON, Architecture & Roadmap, Subtask Annotation, Workflow Canvas, Node Types).
---
# DreamLake

DreamLake uikit is the React component library and design contract — surfaces, ink, semantic color, type, geometry, and the zebra-list patterns shared by every DreamLake page.

This skill bundles the DreamLake documentation. Read the reference
file that matches the question; each is a self-contained markdown page.

## Reference

**Get started**

- `reference/overview.md` — Overview: Surfaces, ink, color, type, geometry, and the zebra-list patterns shared by every DreamLake page.
- `reference/llm-readable.md` — LLM-Readable Docs: Every page is available as clean markdown, plus an llms.txt index, a full-corpus dump, and an importable agent skill.

**Introduction**

- `reference/style-guide.md` — Style guide: The DreamLake design contract, organized into foundations, interaction, and patterns.

**Foundations**

- `reference/style-guide-color.md` — Color: DreamLake style guide: color.
- `reference/style-guide-typography.md` — Typography: DreamLake style guide: typography.
- `reference/style-guide-spacing-layout.md` — Spacing & layout: DreamLake style guide: spacing & layout.
- `reference/style-guide-iconography.md` — Iconography: DreamLake style guide: iconography.
- `reference/style-guide-elevation.md` — Elevation & depth: DreamLake style guide: elevation & depth.
- `reference/style-guide-border-radius.md` — Border & radius: DreamLake style guide: border & radius.

**Interaction**

- `reference/style-guide-motion.md` — Motion: DreamLake style guide: motion.
- `reference/style-guide-loading.md` — Loading & progress: One Braille spinner for every indeterminate wait; static labels and placeholders.

**Patterns**

- `reference/style-guide-zebra-lists.md` — Zebra lists: DreamLake style guide: zebra lists.
- `reference/style-guide-tab-surfaces.md` — Tab surfaces: Compare document, panel, workspace-background tabs and list headings, with matching tab and content fills.

**Actions**

- `reference/components-button.md` — Button: Action button with primary, secondary, ghost and danger variants.
- `reference/components-split-button.md` — Split Button: A direct action and dropdown alternatives joined with the shared Button variants.
- `reference/components-toggle.md` — Toggle: Two-state toggle button, a segmented ToggleButtons group, and the outlined pill rows.
- `reference/components-toolbar.md` — Toolbar: Horizontal container for grouped actions, with separators.

**Forms & inputs**

- `reference/components-form-layout.md` — Form Layout: Pairs a label with a control, stacked or side-by-side.
- `reference/components-field.md` — Field: Form-field wrapper — label, required marker, hint and error.
- `reference/components-label.md` — Label: Form label with size variants, associated via htmlFor.
- `reference/components-input.md` — Input: Styled text input with optional left/right slots.
- `reference/components-text-field.md` — TextField: Controlled text input with prefix, multiline, mono and invalid states.
- `reference/components-number-inputs.md` — Number Inputs: Drag-to-adjust numeric, vector, color, and text inputs for the Dial system.
- `reference/components-select.md` — Select: Composable single-select with a trigger, value, and grouped items.
- `reference/components-checkbox.md` — Checkbox: Native checkbox with an accent checkmark and a box only on hover or keyboard focus.
- `reference/components-switch.md` — Switch: Binary on/off toggle. Controlled or uncontrolled.
- `reference/components-slider.md` — Slider: Horizontal range slider with single or multiple thumbs, optional step ticks, and controlled/uncontrolled state.
- `reference/components-dial.md` — Dial: Schema-driven control panel that renders typed inputs (numbers, vectors, colors, booleans, buttons) from a single schema array.

**Chat / Overview**

- `reference/components-chat.md` — Chat: Assemble a Built-in Agent panel for live work, recent conversations and saved results.
- `reference/components-chat-chat-sources.md` — Chat sources: Read an authorized DSH turn or a direct vendor log and pass display data to UIKit Chat.

**Chat / Panel and history**

- `reference/components-chat-chat-panel.md` — ChatPanel: Place an agent conversation in a window or existing app panel.
- `reference/components-chat-chat-panel-header.md` — ChatPanelHeader: Use the panel header for the current conversation title or a row of open tabs.
- `reference/components-chat-chat-panel-action.md` — ChatPanelAction: Use this compact icon button for a panel or composer action.
- `reference/components-chat-chat-empty.md` — ChatEmpty: Give a new conversation a useful starting point.
- `reference/components-chat-chat-history.md` — ChatHistory: Show recent conversations in groups.
- `reference/components-chat-chat-viewport.md` — ChatViewport: Follow new output and keep the reading position when loading earlier messages.

**Chat / Questions and approvals**

- `reference/components-chat-chat-attention-summary.md` — ChatAttentionSummary: Group recorded items that need a reply or review.
- `reference/components-chat-chat-decision.md` — ChatDecision: Show a manual approval request or its confirmed outcome beside the conversation.
- `reference/components-chat-chat-input-request.md` — ChatInputRequest: Ask for missing information or show the recorded state of a question.

**Chat / Messages and results**

- `reference/components-chat-chat-transcript.md` — ChatTranscript: Give a conversation an accessible name.
- `reference/components-chat-agent-chat-turn.md` — AgentChatTurn: Present the request, work, produced files and reply for one Built-in Agent turn.
- `reference/components-chat-chat-content.md` — ChatContent: Render Markdown, DreamLake references and layout directives in a chat message.
- `reference/components-chat-chat-message.md` — ChatMessage: Use ChatMessage to show one author’s message.
- `reference/components-chat-chat-attachment.md` — ChatAttachment: Show attached context and open its preview inside the conversation.
- `reference/components-chat-chat-output.md` — ChatOutput: Inspect a result and its recorded source in place.
- `reference/components-chat-chat-resource.md` — ChatResource: Show a file, Memo or report that belongs to the conversation.

**Chat / Work and agents**

- `reference/components-chat-activity-timeline.md` — ActivityTimeline: Group the work for one turn.
- `reference/components-chat-reasoning-block.md` — ReasoningBlock: Use ReasoningBlock for a short progress summary the provider released for display.
- `reference/components-chat-tool-call.md` — ToolCall: Use ToolCall to show one tool attempt.
- `reference/components-chat-agent-tree.md` — AgentTree: Show who worked on a task.
- `reference/components-chat-agent-details.md` — AgentDetails: Use AgentDetails to explain a selected agent or tool beside its conversation.

**Chat / Composer and controls**

- `reference/components-chat-chat-quote.md` — ChatQuote: Keep selected source lines attached to a conversation draft.
- `reference/components-chat-chat-playback.md` — ChatPlayback: Control reply playback and its settings inside the conversation.
- `reference/components-chat-chat-composer-choice.md` — ChatComposerChoice: Let the reader choose an available composer setting in place, such as a model or permission level.
- `reference/components-chat-chat-command-list.md` — ChatCommandList: Offer commands, people or resources beside the message input.
- `reference/components-chat-chat-usage.md` — ChatUsage: Show recorded usage and an optional breakdown.
- `reference/components-chat-agent-chat-toolbar.md` — AgentChatToolbar: Show the Built-in Agent's resource namespace and the controls available in this conversation.

**Chat**

- `reference/components-chat-chat-composer.md` — ChatComposer: Place a multiline composer at the foot of a conversation.

**Lists & search**

- `reference/components-filter-bar.md` — FilterBar: Filter chips + search input + sort dropdown for list/table toolbars.
- `reference/components-list-search-input.md` — ListSearchInput: Underlined list search with an optional category badge and strong active baseline.
- `reference/components-collection-list.md` — CollectionList: One row pattern for folders, Bindrs, projects and other resource inventories.
- `reference/components-list-divider.md` — ListDivider: Non-selectable, non-collapsible labelled boundaries in ordinary and virtualized lists.
- `reference/components-tree-view.md` — Tree View: Flat-rendered hierarchical tree for scene graphs and file trees, with expand/collapse, selection, and searchable label highlighting.
- `reference/components-compact-tree-list.md` — Compact tree list: One-line collection rows with explicit tree connections, independent selection and source links.
- `reference/components-virtual-list.md` — VirtualList: Windowed list — fixed or dynamic item height, plus infinite-scroll for very large row sets.
- `reference/components-virtual-list-flow.md` — VirtualListFlow: Flow-layout virtual list — items in CSS normal flow, so sticky / gap / scroll stability work like a non-virtual list.

**Navigation**

- `reference/components-side-nav.md` — SideNav: Sidebar shell with pinned header/footer and a scrollable body of titled, sticky groups.
- `reference/components-breadcrumb-tree.md` — BreadcrumbTree: Breadcrumb selector whose panel navigates deep hierarchies as Miller columns or as a column-wrapped tree.
- `reference/components-outline-rail.md` — OutlineRail: A curved outline rail showing the visible document span, with a top dot and terminal square.
- `reference/components-tabs.md` — Tabs: Animated tab switcher with underline or segment variants, multiple sizes, and controlled/uncontrolled state.
- `reference/components-tab-row.md` — Tab Row: Closable document tabs that compress to a configurable minimum width before scrolling horizontally.
- `reference/components-panel-tabs.md` — Panel tabs: The shared panel-tab design for lists, documents, terminals, sessions and chats.

**Layout & panels**

- `reference/components-layout.md` — Layout: Studio layout shells — an edge-docked dock layout and a pointer-transparent liquid layout for floating panels over a 3D canvas.
- `reference/components-resizable-layout.md` — ResizableLayout: Three-column drag-to-resize layout with optional persistence and fixed-px column modes.
- `reference/components-panel-layout.md` — PanelLayout: Recursive tiling panel workspace — split, drag-to-dock, and tab groups over a pure tree model.
- `reference/components-layout-controller.md` — Layout controller: Declarative panel destinations, spawn policies and agent control, with forkable executable examples.
- `reference/components-tabbed-container.md` — TabbedContainer: A neutral framed tabbed surface for examples, scenarios and arbitrary content, based on CodeTabs.
- `reference/components-profile-layout.md` — ProfileLayout: Full-page profile layout — sticky top bar with animated tabs, a fixed left rail, and a scrollable main column.
- `reference/components-collapsible.md` — Collapsible: Expand/collapse region with an animated-height content area.
- `reference/components-sync-scroll.md` — Sync Scroll: Synchronize scroll position across multiple panes — a master drives its slaves, with optional drag-to-scroll on either axis.

**Menus & overlays**

- `reference/components-menu.md` — Menu: Trigger-anchored dropdown menu with sections, items, dividers, and a destructive variant.
- `reference/components-dropdown-menu.md` — Dropdown Menu: Click-triggered action menu with labels, separators, radio items and submenus.
- `reference/components-context-menu.md` — Context Menu: Right-click menu composed from a trigger area and content items, with labels, groups, shortcuts, and a danger tone.
- `reference/components-popover.md` — Popover: Click-triggered floating panel anchored to its trigger.
- `reference/components-tooltip.md` — Tooltip: Hover/focus tooltip with anchored, viewport-aware positioning.
- `reference/components-dialog.md` — Dialog: Modal dialog with backdrop, Escape-to-dismiss, and a footer action row.
- `reference/components-alert-dialog.md` — Alert Dialog: Modal confirmation dialog for destructive or consequential actions.
- `reference/components-modal.md` — Modal: General-purpose modal dialog with a trigger and close button.
- `reference/components-drawer.md` — Drawer: Edge-anchored panel (sheet) that slides in from any side.
- `reference/components-file-drop-overlay.md` — File Drop Overlay: Neutral drag feedback that exactly covers a panel or destination row.

**Cards & badges**

- `reference/components-card.md` — Card: Panel container with padding, hairline border, and an optional collapse toggle.
- `reference/components-profile-card.md` — ProfileCard: Bordered card for a resource row — title, tag, meta, description, footer, optional hover actions.
- `reference/components-preview-stack.md` — PreviewStack: A readable front cover with translucent preview layers for a collection.
- `reference/components-avatar.md` — Avatar: Image-or-initials avatar with adjustable size and corner radius.
- `reference/components-badge.md` — Badge: Small inline status/category chip — neutral container, tone in the ink.
- `reference/components-tag.md` — Tag: Hashtag or pill tag with a six-color tone palette, accent override, and removable variant.
- `reference/components-uikit-badge.md` — UIKit Badge: Version chip showing the @dreamlake/uikit package name and version.

**Status & feedback**

- `reference/components-toast.md` — Toast: Transient notifications via an imperative toast() API and a Toaster.
- `reference/components-spinner.md` — Spinner: Shared Braille loading spinner for every indeterminate wait.
- `reference/components-skeleton.md` — Skeleton: Static placeholder block that reserves layout space.
- `reference/components-progress-rail.md` — ProgressRail: A narrow vertical rail of explicitly reported progress stages.
- `reference/components-status-stack-icon.md` — StatusStackIcon: Compact group status layers with explicit counts and completeness.

**Files & media**

- `reference/components-pdf-view.md` — PdfView: An edge-to-edge PDF document inside its existing tab.
- `reference/components-media-viewer.md` — Media Viewer: The shared full-window viewer for editor media, attachments and interactive plots.
- `reference/components-media-transport.md` — Media Transport: The shared playback cluster — sharp ⏮ ‹ ▶ › ⏭ glyphs, quiet transport buttons with kit tooltips, and scoped keyboard shortcuts.
- `reference/components-video-annotator.md` — VideoAnnotator: Video player with an editable, contiguous segment timeline — split, merge, drag boundaries, and frame-step transport.

**Developer tools**

- `reference/components-code-block.md` — CodeBlock: Syntax-highlighted code surface that can switch into an editor.
- `reference/components-log-viewer.md` — LogViewer: Selectable log rows with bounded previews and parent-owned scrolling.
- `reference/components-waterfall.md` — Waterfall: A zoomable, pannable timeline waterfall — a tree of events on the left, a time axis with duration bars and instant-event dots on the right.
- `reference/components-version-history.md` — Version history: Controlled version list and inline text diff for saved documents and releases.

**Utilities**

- `reference/components-theme.md` — Theme: ThemeProvider, the useTheme hook, and theme toggle controls.
- `reference/components-use-is-mobile.md` — useIsMobile: SSR-safe viewport hook with a configurable breakpoint (768px by default).
- `reference/components-mouse-cursor.md` — Mouse Cursor Icons: Cursor-pointer icons (outline and filled) that inherit currentColor.

**Pipeline**

- `reference/pipeline-view-pipeline-graph.md` — Pipeline Graph: The presentational component that renders a traced DreamLake pipeline — what it's for, the Python↔visual↔JSON round-trip, and the interactive canvas.
- `reference/pipeline-view-anatomy.md` — Anatomy: Every field mapped to a pixel — the node card, the two connector tags (data vs mask), and the six connector states — each as visual + TypeScript + JSON, side by side.
- `reference/pipeline-view-pipeline-graph-json.md` — Pipeline Graph JSON: The data format PipelineGraph renders — pipeline, node, and edge shapes, static vs runtime fields, the output artifact, and how status drives edge flow.
- `reference/pipeline-view-architecture.md` — Architecture & Roadmap: How PipelineGraph is built — the file split, the design principles, the render pipeline, and what it deliberately leaves out — plus the current stage and what's planned next.
- `reference/pipeline-view-subtask-annotation.md` — Subtask Annotation: A worked example — the Macrodata Labs robot-video subtask annotation pipeline (contact-sheet segmentation → windowed labeling with Gemini) rendered as a PipelineGraph.

**Workflow**

- `reference/workflow-view-workflow-canvas.md` — Workflow Canvas: The presentational component that renders a typed Workflow v2 spec — stages as hubs, four node families, a live run overlay with fanned-out agents, and two orientations, in PipelineGraph's visual language.
- `reference/workflow-view-node-types.md` — Node Types: The typed node vocabulary of a Workflow v2 spec — stage, compute (UDF), uda (agent), sampler, control flow, the artifact type lattice on every edge, and the run states — each rendered with the real card components.

## Canonical source

These docs live at https://uikit.dreamlake.ai. Each page is also fetchable as markdown
at `<page-url>.md`, and the full corpus at https://uikit.dreamlake.ai/llms-full.txt.
