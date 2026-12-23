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
