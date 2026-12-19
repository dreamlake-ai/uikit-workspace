import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export interface PreviewSurfaceProps {
  /** Preview, optionally wrapped in its own native navigation button or link. */
  children: ReactNode;
  /** Independent controls over the visible card, outside the primary action. */
  actions?: ReactNode;
  className?: string;
}

/** Owns preview-action geometry and paint order, including inset 3D stacks. */
export function PreviewSurface({
  children,
  actions,
  className,
}: PreviewSurfaceProps) {
  return (
    <span className={cn("uikit-preview-surface", className)}>
      {children}
      {actions && (
        <span
          className="uikit-preview-surface-actions"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {actions}
        </span>
      )}
    </span>
  );
}
