import type { ComponentPropsWithRef } from "react";

export interface TreeBranchListProps extends ComponentPropsWithRef<"ul"> {
  /** CSS length from the parent row's start edge to its icon slot. */
  parentIconInset: string;
  /** CSS width of the slot, including any space around the glyph. */
  parentIconSize: string;
}

/** Place a nested list's guide column under the center of the parent icon.
 * Keep this independent of TreeBranchGuides.step, which sizes the elbow. */
export function TreeBranchList({
  parentIconInset,
  parentIconSize,
  style,
  ...props
}: TreeBranchListProps) {
  return (
    <ul
      {...props}
      style={{
        ...style,
        marginInlineStart: `calc(${parentIconInset} + ${parentIconSize} / 2)`,
        paddingInlineStart: 0,
      }}
    />
  );
}
