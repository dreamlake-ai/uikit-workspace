import { useEffect, useState } from "react";
import { Button, LogViewer, type LogViewerRow } from "@dreamlake/uikit";
const rows: LogViewerRow[] = Array.from({ length: 300 }, (_, i) => ({
  id: i,
  lineNumber: 1201 + i,
  timestamp: `12:04:${String(i % 60).padStart(2, "0")}`,
  text:
    i === 0
      ? "[worker-process-with-a-long-recorded-identifier] loading samples from a deliberately long source path /datasets/validation/images/000123.png"
      : i === 1
        ? "✓ Loaded samples"
        : i === 2
          ? "Warning: one optional metric was not recorded"
          : `epoch ${i} loss=${(1 / (i + 1)).toFixed(4)}`,
  tone: i === 2 ? "warning" : "default",
}));
export function Demo() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [full, setFull] = useState(false);
  return (
    <div data-log-example-ready={ready || undefined}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <h3 style={{ fontSize: 13, fontWeight: 500 }}>Log</h3>
        <Button size="sm" variant="ghost" onClick={() => setFull(!full)}>
          {full ? "Back to preview" : "Read available lines"}
        </Button>
      </div>
      <LogViewer
        aria-label="Example log"
        rows={rows}
        mode={full ? "full" : "preview"}
        lineNumbers
      />
      <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 8 }}>
        {full
          ? "300 available lines"
          : "Lines 1201–1212 of 300 available lines"}
        . Illustrative recorded output.
      </p>
    </div>
  );
}
