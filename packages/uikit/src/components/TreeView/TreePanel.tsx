import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

/** A height-constrained tree with a stationary title and toolbar. The tree owns scrolling. */
export function TreePanel({ header, children, className, label }: {
  header: ReactNode;
  children: ReactNode;
  className?: string;
  label: string;
}) {
  return (
    <section aria-label={label} className={cn("flex min-h-0 flex-col overflow-hidden", className)}>
      <div className="shrink-0">{header}</div>
      <div data-tree-scroll="" className="min-h-0 flex-1 overflow-auto overscroll-contain">
        {children}
      </div>
    </section>
  );
}
