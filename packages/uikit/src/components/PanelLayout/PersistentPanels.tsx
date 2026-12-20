import { usePanelConfig } from "./config";
import { useLayoutEffect, useRef, type PointerEvent } from "react";
import { PanelLeaf } from "./PanelLeaf";
import { splitChildBox, type PanelBox } from "./panel-box";
import type { LeafNode, PanelNode } from "./panel-tree";

/** Stable siblings, never reparented: even iframe browsing contexts survive docking.
 * The recursive tree owns chrome and geometry; these connected surfaces fill its slots.
 */
export function PersistentPanels({
  root,
  compactId,
  rootBox,
  draggingId,
  onFocus,
  onClose,
  onHandleDown,
  onMoveDown,
}: {
  compactId?: string;
  root: PanelNode;
  rootBox: PanelBox;
  draggingId: string | null;
  onFocus: (id: string) => void;
  onClose: (id: string) => void;
  onHandleDown: (leaf: LeafNode, event: PointerEvent) => void;
  onMoveDown: (
    leaf: LeafNode,
    event: globalThis.PointerEvent,
    from: HTMLElement,
  ) => void;
}) {
  const { showSingleTab, tabbed, dividerPx } = usePanelConfig();
  const layer = useRef<HTMLDivElement>(null);
  const mountOrder = useRef(new Map<string, number>());
  const sequence = useRef(0);
  const leaves: { leaf: LeafNode; box: PanelBox; inGroup: boolean }[] = [];
  const walk = (node: PanelNode, box: PanelBox) => {
    if (node.kind === "leaf")
      leaves.push({
        leaf: node,
        box,
        inGroup: !!tabbed && !!showSingleTab?.(node),
      });
    else if (node.kind === "group")
      node.children.forEach((leaf) =>
        leaves.push({
          leaf,
          box,
          inGroup:
            node.children.length > 1 || (!!tabbed && !!showSingleTab?.(leaf)),
        }),
      );
    else
      node.children.forEach((child, i) =>
        walk(child, splitChildBox(box, node.sizes, i, node.dir, dividerPx)),
      );
  };
  walk(root, rootBox);
  // Tree order may change, but moving a connected iframe with insertBefore
  // reloads its document. Keep the physical sibling order fixed as well.
  for (const { leaf } of leaves)
    if (!mountOrder.current.has(leaf.id))
      mountOrder.current.set(leaf.id, sequence.current++);
  leaves.sort(
    (a, b) =>
      mountOrder.current.get(a.leaf.id)! - mountOrder.current.get(b.leaf.id)!,
  );
  useLayoutEffect(() => {
    const el = layer.current;
    const area = el?.parentElement;
    if (!el || !area) return;
    const slots = Array.from(
      area.querySelectorAll<HTMLElement>("[data-panel-slot]"),
    );
    const tabSlots = Array.from(
      area.querySelectorAll<HTMLElement>("[data-panel-tab-slot]"),
    );
    const toolbars = Array.from(
      el.querySelectorAll<HTMLElement>("[data-panel-toolbar]"),
    );
    const measure = () => {
      const origin = area.getBoundingClientRect();
      const focused = document.activeElement;
      let hidingFocus = false;
      const rects = new Map(
        slots.map((slot) => [
          slot.dataset.panelSlot,
          slot.getBoundingClientRect(),
        ]),
      );
      Array.from(el.children).forEach((child) => {
        const surface = child as HTMLElement;
        const rect = rects.get(surface.dataset.surface);
        if (!rect && focused && surface.contains(focused)) hidingFocus = true;
        if (surface.hidden !== !rect) surface.hidden = !rect;
        if (surface.inert !== !rect) surface.inert = !rect;
        surface.style.display = rect ? "block" : "none";
        if (rect)
          Object.assign(surface.style, {
            left: `${rect.left - origin.left}px`,
            top: `${rect.top - origin.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
          });
      });
      // A breakpoint can hide the focused editor (e.g. restoring a group's
      // original desktop tab). Move focus to visible content, never leave it in
      // an inert surface. Switching via the selector keeps focus on its tab.
      if (hidingFocus) {
        const firstVisible = Array.from(el.children).find(
          (child) => !(child as HTMLElement).hidden,
        );
        firstVisible
          ?.querySelector<HTMLElement>("[data-leaf-id]")
          ?.focus({ preventScroll: true });
      }
      for (const tabSlot of tabSlots) {
        const toolbar = toolbars.find(
          (node) => node.dataset.panelToolbar === tabSlot.dataset.panelTabSlot,
        );
        const spread = toolbar?.querySelector<HTMLElement>("[data-panel-header-spread]");
        if (toolbar) {
          if (spread) {
            const region = tabSlot.parentElement?.getBoundingClientRect();
            const tabs = Array.from(tabSlot.querySelectorAll<HTMLElement>("[data-tab-id]"));
            const tabsWidth = tabs.reduce((sum, tab) => sum + tab.getBoundingClientRect().width + 2, 0);
            const controlsWidth = Array.from(spread.querySelectorAll<HTMLElement>("[data-panel-header-control]"))
              .reduce((sum, control) => sum + control.scrollWidth, 0) + 16;
            const width = Math.max(controlsWidth, (region?.width ?? 0) - tabsWidth - 12);
            toolbar.style.width = `${width}px`;
          } else toolbar.style.removeProperty("width");
        }
        // Reserve the controls' actual footprint, including the host's gutter.
        // A fixed gutter over-reserves space when a host removes header padding.
        const controls = toolbar?.getBoundingClientRect();
        const region = tabSlot.parentElement?.getBoundingClientRect();
        tabSlot.style.right = `${controls?.width && region ? Math.max(0, region.right - controls.left) + 4 : 0}px`;
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    slots.forEach((slot) => observer.observe(slot));
    toolbars.forEach((toolbar) => observer.observe(toolbar));
    // Portal content can add/remove leading controls without changing the tree.
    const mutations = new MutationObserver(measure);
    toolbars.forEach((toolbar) => mutations.observe(toolbar, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-panel-header-spread"] }));
    return () => { observer.disconnect(); mutations.disconnect(); };
  }, [root, showSingleTab, compactId, tabbed]);
  return (
    <div
      ref={layer}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {leaves.map(({ leaf, box, inGroup }) => (
        <div
          key={leaf.id}
          data-surface={leaf.id}
          className={compactId === leaf.id ? "uikit-panel-enter" : undefined}
          style={{ position: "absolute", pointerEvents: "auto" }}
        >
          <PanelLeaf
            leaf={leaf}
            box={compactId ? rootBox : box}
            inGroup={compactId ? false : inGroup}
            tabRole={compactId ? true : inGroup}
            dragging={draggingId === leaf.id}
            onFocus={() => onFocus(leaf.id)}
            onClose={() => onClose(leaf.id)}
            onHandleDown={(event) => onHandleDown(leaf, event)}
            onMoveDown={(event, from) => onMoveDown(leaf, event, from)}
          />
        </div>
      ))}
    </div>
  );
}
