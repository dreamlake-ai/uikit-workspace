import { Hand, Crosshair } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { Toolbar, ToolbarSeparator } from "./Toolbar";
import { ZoomControl, type ZoomControlProps } from "./ZoomControl";

export type SceneToolbarProps = {
  children?: ReactNode;
  end?: ReactNode;
  className?: string;
  zoom?: ZoomControlProps;
  pan?: boolean;
  onPanChange?: (active: boolean) => void;
  onResetView?: () => void;
};

/** The host owns its camera, gesture mapping and projection. Omit zoom for a fixed sensor. */
export function SceneToolbar({
  children,
  end,
  className,
  zoom,
  pan,
  onPanChange,
  onResetView,
}: SceneToolbarProps) {
  return (
    <Toolbar
      role="group"
      aria-label="Scene controls"
      variant="floating"
      data-scene-toolbar=""
      className={className}
    >
      {children}
      {zoom && (
        <div data-scene-navigation="">
          {children && <ToolbarSeparator />}
          {onPanChange && (
            <button
              type="button"
              aria-label="Pan"
              aria-pressed={!!pan}
              title="Pan · drag the view"
              onClick={() => onPanChange(!pan)}
            >
              <Hand size={15} aria-hidden />
            </button>
          )}
          <ZoomControl {...zoom} />
          {onResetView && (
            <button
              type="button"
              aria-label="Reset view"
              title="Reset view (0)"
              onClick={onResetView}
            >
              <Crosshair size={15} aria-hidden />
            </button>
          )}
        </div>
      )}
      {end}
    </Toolbar>
  );
}

export type ViewKeys = {
  /** Move the image by the given number of screen pixels. */
  pan: (dx: number, dy: number) => void;
  zoom: (factor: number) => void;
  reset: () => void;
  stepFactor?: number;
};

/** Attach to the focusable viewport, so adjacent sliders and media controls keep their keys. */
export function viewKeyDown(event: KeyboardEvent, view: ViewKeys) {
  if (
    event.target !== event.currentTarget ||
    event.defaultPrevented ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey ||
    event.nativeEvent.isComposing
  )
    return;
  const distance = event.shiftKey ? 72 : 24;
  const step = view.stepFactor ?? 1.22;
  switch (event.key) {
    case "ArrowLeft":
      view.pan(distance, 0);
      break;
    case "ArrowRight":
      view.pan(-distance, 0);
      break;
    case "ArrowUp":
      view.pan(0, distance);
      break;
    case "ArrowDown":
      view.pan(0, -distance);
      break;
    case "+":
    case "=":
      view.zoom(step);
      break;
    case "_":
    case "-":
      view.zoom(1 / step);
      break;
    case "0":
      view.reset();
      break;
    default:
      return;
  }
  event.preventDefault();
  event.stopPropagation();
}
