import { Children, type ReactNode, useEffect, useRef } from "react";
import { cn } from "../../lib/utils";

export interface PreviewStackProps {
  /** Ordered covers: the first is the sharp front cover. At most three render. */
  previews: ReactNode[];
  className?: string;
}

/** Listen on the owning action because the decorative pages are inert. */
function useBookPreview(layerCount: number) {
  const stackRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stack = stackRef.current;
    const action = stack?.closest("button, a, [role='button']");
    if (!stack || !action || layerCount < 2) return;

    const motion = window.matchMedia(
      "(hover: hover) and (prefers-reduced-motion: no-preference)",
    );
    const reset = () => {
      delete stack.dataset.page;
    };
    const flip = (event: Event) => {
      const pointer = event as PointerEvent;
      if (pointer.pointerType === "touch" || pointer.buttons || !motion.matches)
        return;
      // Read the fixed wrapper, never a moving page or the whole folder tile.
      // Reverse the three poses so the deck responds against pointer movement.
      const bounds = stack.getBoundingClientRect();
      if (!bounds.width) return;
      const page = String(
        2 -
          Math.max(
            0,
            Math.min(
              2,
              Math.floor(((pointer.clientX - bounds.left) / bounds.width) * 3),
            ),
          ),
      );
      if (stack.dataset.page !== page) stack.dataset.page = page;
    };
    action.addEventListener("pointermove", flip, { passive: true });
    action.addEventListener("pointerleave", reset);
    return () => {
      action.removeEventListener("pointermove", flip);
      action.removeEventListener("pointerleave", reset);
      reset();
    };
  }, [layerCount]);

  return stackRef;
}

/** Decorative collection covers. The surrounding link/button owns navigation and naming. */
export function PreviewStack({ previews, className }: PreviewStackProps) {
  const layers = Children.toArray(previews).slice(0, 3);
  const stackRef = useBookPreview(layers.length);

  if (!layers.length) return null;
  return (
    <span
      ref={stackRef}
      className={cn("uikit-preview-stack", className)}
      aria-hidden="true"
      inert
      data-layers={layers.length}
    >
      {layers.length > 1 && <span className="uikit-preview-stack-frame" />}
      {layers.map((preview, index) => (
        <span
          key={index}
          className="uikit-preview-stack-layer"
          data-depth={index}
        >
          {preview}
        </span>
      ))}
    </span>
  );
}
