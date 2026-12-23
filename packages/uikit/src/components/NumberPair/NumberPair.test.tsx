import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NumberPair, NumberPairHead, formatNumber } from "./index";

describe("NumberPair", () => {
  it("uses a true minus, suppresses negative zero and handles missing data", () => {
    expect(formatNumber(-2, 2)).toBe("−2.00");
    expect(formatNumber(-0.04, 1)).toBe("0.0");
    expect(formatNumber(0, -10)).toBe("0");
    expect(formatNumber(2, 1000)).toBe("2.00000000000000000000");
    expect(formatNumber(2, NaN)).toBe("2.0");
    for (const value of [null, undefined, NaN, Infinity, -Infinity])
      expect(formatNumber(value, 2)).toBe("–");
  });

  it("distinguishes an unpaired reading from a missing target", () => {
    const single = renderToStaticMarkup(
      <NumberPair label="Milk" measured={0} />,
    );
    const missing = renderToStaticMarkup(
      <NumberPair label="Grip" measured={0} target={null} />,
    );
    expect(single).not.toContain("np-target");
    expect(missing).toContain("np-target");
    expect(missing).toContain("–");
    expect(
      renderToStaticMarkup(<NumberPairHead targetLabel={null} />),
    ).not.toContain("Target");
  });

  it("clamps only the rail, handles invalid bounds, and treats zero as a target", () => {
    const row = renderToStaticMarkup(
      <NumberPair
        label="Force"
        unit="N"
        measured={32}
        target={0}
        range={[0, 30]}
      />,
    );
    expect(row).toContain("32.0");
    expect(row).toContain("--np-value:1");
    expect(row).toContain("--np-goal:0");
    expect(row).toContain("<b>");
    for (const range of [
      [1, 1],
      [NaN, 2],
      [2, 1],
      [0, Infinity],
    ] as const) {
      expect(
        renderToStaticMarkup(
          <NumberPair label="Force" measured={1} range={range} />,
        ),
      ).not.toContain("np-track");
    }
    const bad = renderToStaticMarkup(
      <NumberPair
        label="Force"
        measured={NaN}
        target={Infinity}
        range={[0, 30]}
      />,
    );
    expect(bad).not.toMatch(/NaN|Infinity|<b>/);
  });

  it("keeps labels and units accessible in an insert without drawing a line", () => {
    const row = renderToStaticMarkup(
      <NumberPair
        label="Tool"
        variant="insert"
        unit="mm"
        measured={3.141}
        target={4}
        targetPrecision={0}
        targetLabel="Command"
        range={[0, 5]}
      />,
    );
    expect(row).not.toContain("np-track");
    expect(row).toContain("Tool");
    expect(row).toContain("3.1");
    expect(row).toContain("Command");
    expect(row).toContain("mm");
  });
});
