import { Folder, FolderOpen } from "lucide-react";
import "./CollectionList.css";
import "./CollectionMotion.css";

export interface CollectionIconProps {
  size?: number;
  strokeWidth?: number;
  /** Hold the active state for an expanded or selected collection. */
  open?: boolean;
}

/** Upstream Lucide silhouettes crossfade inside a stable icon slot. */
export function FolderCollectionIcon({
  size = 18,
  strokeWidth = 1.5,
  open = false,
}: CollectionIconProps) {
  return (
    <span
      className="uikit-collection-glyph uikit-folder-glyph"
      data-open={open}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Folder
        size={size}
        strokeWidth={strokeWidth}
        className="uikit-folder-closed"
        fill="currentColor"
        fillOpacity={0.1}
      />
      <FolderOpen
        size={size}
        strokeWidth={strokeWidth}
        className="uikit-folder-open"
        fill="currentColor"
        fillOpacity={0.16}
      />
    </span>
  );
}

/** Layered collection cards inherit the surrounding icon tint. */
export function BindrCollectionIcon({
  size = 18,
  strokeWidth = 1.5,
  open = false,
}: CollectionIconProps) {
  return (
    <span
      className="uikit-collection-glyph uikit-bindr-glyph uikit-stack-motion"
      data-open={open}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width={size} height={size} focusable="false">
        {[2, 1, 0].map((index) => (
          <rect
            key={index}
            data-stack-layer=""
            x={1}
            y={3 + index}
            width={11}
            height={18 - index * 2}
            rx={2}
            fill="color-mix(in srgb, currentColor 8%, var(--bg, #fff))"
            stroke="color-mix(in srgb, currentColor 50%, var(--bg, #fff))"
            strokeWidth={strokeWidth}
            style={{
              transform: `translateX(calc(${index * 3}px + var(--uikit-stack-fan) * ${index * 2}px))`,
            }}
          />
        ))}
      </svg>
    </span>
  );
}
