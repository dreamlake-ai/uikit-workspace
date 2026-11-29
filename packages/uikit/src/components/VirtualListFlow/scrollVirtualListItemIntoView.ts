/** Reveal a fixed-height flow row using only its explicitly supplied ancestor pane.
 * Focus the mounted row after the range updates (preventScroll), not before. */
export function scrollVirtualListItemIntoView(
  list: HTMLElement,
  scrollElement: HTMLElement,
  index: number,
  itemHeight: number,
): void {
  if (
    !scrollElement.contains(list) ||
    !Number.isInteger(index) ||
    index < 0 ||
    !Number.isFinite(itemHeight) ||
    itemHeight <= 0
  )
    return;
  const rows = list.querySelector<HTMLElement>("[data-virtual-flow-rows]");
  if (!rows) return;
  const paneTop =
    scrollElement.getBoundingClientRect().top + scrollElement.clientTop;
  const rowTop = rows.getBoundingClientRect().top + index * itemHeight;
  const delta =
    rowTop < paneTop
      ? rowTop - paneTop
      : Math.max(0, rowTop + itemHeight - paneTop - scrollElement.clientHeight);
  if (delta)
    scrollElement.scrollTo({
      top: scrollElement.scrollTop + delta,
      behavior: "instant",
    });
}
