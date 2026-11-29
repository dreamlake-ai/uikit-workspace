import { useEffect, useRef, useState } from "react";
import {
  Button,
  VirtualListFlow,
  scrollVirtualListItemIntoView,
} from "@dreamlake/uikit";
export function ExternalScrollSpec() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [pane, setPane] = useState<HTMLDivElement | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [short, setShort] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const requestedFocus = useRef<number | null>(null);
  return (
    <section
      aria-label="External scroll example"
      data-ready={ready || undefined}
    >
      <div
        style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}
      >
        <Button onClick={() => setExpanded(!expanded)}>
          Toggle preceding content
        </Button>
        <Button onClick={() => setShort(!short)}>Toggle short inventory</Button>
        <Button
          onClick={() => {
            requestedFocus.current = short ? 4 : 450;
            if (pane && list.current)
              scrollVirtualListItemIntoView(
                list.current,
                pane,
                short ? 4 : 450,
                32,
              );
          }}
        >
          Reveal distant row
        </Button>
      </div>
      <div
        ref={setPane}
        aria-label="Shared content pane"
        tabIndex={0}
        style={{
          height: 300,
          overflow: "auto",
          border: "1px solid var(--faint)",
        }}
      >
        <div data-prefix style={{ height: expanded ? 700 : 360 }}>
          Preceding content
        </div>
        <VirtualListFlow
          ref={list}
          scrollElement={pane}
          items={Array.from({ length: short ? 5 : 500 }, (_, i) => i)}
          itemHeight={32}
          onRangeChange={() => {
            if (requestedFocus.current === null) return;
            const target = list.current?.querySelector<HTMLElement>(
              `[data-external-row="${requestedFocus.current}"]`,
            );
            if (target) {
              target.focus({ preventScroll: true });
              requestedFocus.current = null;
            }
          }}
        >
          {(i, _index, style) => (
            <div data-external-row={i} tabIndex={-1} style={style}>
              Recorded test {i}
            </div>
          )}
        </VirtualListFlow>
        <div data-suffix style={{ height: 600 }}>
          Following results
        </div>
      </div>
    </section>
  );
}
