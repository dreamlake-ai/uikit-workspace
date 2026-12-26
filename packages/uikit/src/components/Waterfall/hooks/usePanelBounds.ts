import { useLayoutEffect, useState, type RefObject } from "react";

interface Bounds {
  min: number;
  max: number;
  current: number;
}

/** Read layout only when a panel changes size, never on playback ticks. */
export function usePanelBounds(
  shell: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  timeline: boolean,
  limit?: number,
): Bounds {
  const [bounds, setBounds] = useState<Bounds | null>(null);
  useLayoutEffect(() => {
    const player = shell.current;
    if (!enabled || !player) return;
    const panel = player.querySelector<HTMLElement>(
      timeline ? '.wf-panel[data-view="timeline"]' : '.wf-panel[data-view="curves"]',
    );
    const viewport = panel?.querySelector<HTMLElement>(".wf-window");
    const surface = panel?.querySelector<HTMLElement>(".wf-surface");
    const measure = () => {
      const current = player.offsetHeight;
      if (!current) return;
      let min = timeline ? 112 : 145;
      let max = Math.max(min, Math.floor(window.innerHeight * 0.75));
      if (limit != null && Number.isFinite(limit)) {
        max = Math.max(1, Math.min(max, Math.floor(limit)));
      }
      if (timeline && surface && viewport) {
        // Count actual toolbar, ruler, insets and borders. Keep a complete
        // first row reachable even when the other rows need to scroll.
        const row = surface.querySelector<HTMLElement>(".wf-lane");
        const natural = current - viewport.clientHeight + surface.offsetHeight;
        if (row) {
          const rest = surface.getBoundingClientRect().bottom - row.getBoundingClientRect().bottom;
          min = natural - Math.round(rest);
        }
        max = Math.min(max, natural);
      }
      min = Math.min(min, max);
      setBounds((prev) =>
        prev?.min === min && prev.max === max && prev.current === current
          ? prev
          : { min, max, current },
      );
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(player);
    if (viewport) observer?.observe(viewport);
    if (surface) observer?.observe(surface);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [shell, enabled, timeline, limit]);
  const min = timeline ? 112 : 145;
  return bounds ?? { min, max: 1000, current: min };
}
