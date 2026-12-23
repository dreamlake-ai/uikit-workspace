import { expect, test } from "@playwright/test";

test("wide reading headings fit above compact Waterfall columns", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  const player = page.locator("[data-dyna-topics] [data-waterfall-player]");
  await expect(player.locator("[data-waterfall-row]")).toHaveCount(8);
  await page.evaluate(() => document.fonts.ready);

  for (const width of [234, 298, 299, 370, 371, 404, 455, 456, 588, 598]) {
    const result = await player.evaluate((root, width) => {
      root.style.width = width + "px";
      const header = root.querySelector(".wf-head")!;
      const marker = root.querySelector("[data-time-ruler]")!;
      const reading = root.querySelector(".wf-reading .np-measured")!;
      const bounds = (column: string) => {
        const range = document.createRange();
        range.selectNodeContents(header.querySelector(column)!);
        return range.getBoundingClientRect();
      };
      // Emulate a host that uses a wider fallback font. Measure the text
      // itself because its grid cell can look fine while the glyphs overlap.
      const positions = () => [
        marker.getBoundingClientRect().left,
        reading.getBoundingClientRect().right,
      ];
      const before = positions();
      root.style.setProperty("--font-uikit-ui", "monospace");
      const measured = bounds(".np-measured");
      const target = bounds(".np-target");
      const after = positions();
      const units = [...root.querySelectorAll(".wf-unit")];
      const clipped = units.filter((unit) => {
        const name = unit.closest(".wf-name")!;
        return (
          unit.getBoundingClientRect().right >
          name.getBoundingClientRect().right + 0.5
        );
      });
      root.style.removeProperty("--font-uikit-ui");
      return {
        gap: target.left - measured.right,
        spaceBeforeRuler: after[0] - target.right,
        clipped: clipped.map((unit) => unit.textContent),
        units: units.length,
        before,
        after,
      };
    }, width);
    expect(result.gap, `reading labels at ${width}px`).toBeGreaterThanOrEqual(
      3,
    );
    expect(result.spaceBeforeRuler).toBeGreaterThan(0);
    expect(result.after).toEqual(result.before);
    expect(result.units).toBeGreaterThan(0);
    expect(result.clipped, `clipped units at ${width}px`).toEqual([]);
  }
});

test("signed joint angles keep their precision and fit side by side", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  const player = page.locator("[data-dyna-topics] [data-waterfall-player]");
  const joint = player.locator('[data-waterfall-row="right-j1"]');
  await expect(joint).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  // Coffee Pick stores angles in degrees. Exercise those wider numbers in
  // the same inserts as Dyna, keeping their screen-reader labels intact.
  const results = await joint.evaluate((row) => {
    const root = row.closest<HTMLElement>("[data-waterfall-player]")!;
    const value = (column: string, text: string) => {
      const cell = row.querySelector(column)!;
      const number = Array.from(cell.childNodes).find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      )!;
      number.textContent = text;
      const range = document.createRange();
      range.selectNodeContents(number);
      return () => range.getBoundingClientRect();
    };
    const measured = value(".np-measured", "−131.4");
    const target = value(".np-target", "−130.8");
    const name = row.querySelector(".wf-name")!;
    const plot = row.querySelector(".wf-plot")!;
    const widths = [220, 234, 296, 298, 299, 320, 370, 371, 455, 456, 588, 598];
    return widths.map((width) => {
      root.style.width = width + "px";
      return {
        width,
        gap: target().left - measured().right,
        afterName: measured().left - name.getBoundingClientRect().right,
        beforePlot: plot.getBoundingClientRect().left - target().right,
      };
    });
  });
  for (const result of results) {
    const at = `at ${result.width}px`;
    expect(result.gap, `angle spacing ${at}`).toBeGreaterThanOrEqual(3);
    expect(result.afterName, `name spacing ${at}`).toBeGreaterThan(0);
    expect(result.beforePlot, `plot spacing ${at}`).toBeGreaterThan(0);
  }
});
