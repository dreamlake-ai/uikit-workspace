import { test, expect, type Locator } from "@playwright/test";

/**
 * Extremes of everything drawn inside a status stack, in viewBox units and
 * after CSS transforms. Samples the real outline of every shape rather than
 * reading bounding boxes: a tilted diamond's box over-reports by its corners,
 * and Chrome's client rects add the stroke, which the icon lets overflow.
 */
const drawnBounds = (icon: Locator, selector = "path, circle") =>
  icon.evaluate((el, selector) => {
    const svg = el as SVGSVGElement;
    const toUser = svg.getScreenCTM()!.inverse();
    const bounds = {
      minX: Infinity,
      minY: Infinity,
      maxX: -Infinity,
      maxY: -Infinity,
    };
    for (const shape of svg.querySelectorAll<SVGGeometryElement>(selector)) {
      const matrix = toUser.multiply(shape.getScreenCTM()!);
      const length = shape.getTotalLength();
      for (let i = 0; i <= 48; i++) {
        const point = shape.getPointAtLength((length * i) / 48);
        const user = new DOMPoint(point.x, point.y).matrixTransform(matrix);
        bounds.minX = Math.min(bounds.minX, user.x);
        bounds.maxX = Math.max(bounds.maxX, user.x);
        bounds.minY = Math.min(bounds.minY, user.y);
        bounds.maxY = Math.max(bounds.maxY, user.y);
      }
    }
    return bounds;
  }, selector);
const expectInsideViewBox = async (icon: Locator) => {
  const bounds = await drawnBounds(icon);
  expect(bounds.minX).toBeGreaterThanOrEqual(-0.05);
  expect(bounds.minY).toBeGreaterThanOrEqual(-0.05);
  expect(bounds.maxX).toBeLessThanOrEqual(24.05);
  expect(bounds.maxY).toBeLessThanOrEqual(24.05);
};
/** A fanned stack may reach a little past its box; the row padding absorbs it. */
const FAN_OVERFLOW = 3.5;
const expectNearViewBox = async (icon: Locator) => {
  const bounds = await drawnBounds(icon);
  expect(bounds.minX).toBeGreaterThanOrEqual(-FAN_OVERFLOW);
  expect(bounds.minY).toBeGreaterThanOrEqual(-FAN_OVERFLOW);
  expect(bounds.maxX).toBeLessThanOrEqual(24 + FAN_OVERFLOW);
  expect(bounds.maxY).toBeLessThanOrEqual(24 + FAN_OVERFLOW);
};

test("status stacks keep exact accessible states and completion badge in a compact slot", async ({
  page,
}) => {
  await page.goto("/components/status-stack-icon");
  await page.waitForLoadState("networkidle");
  const example = page.getByRole("region", { name: "Status stack example" });
  const all = example.getByRole("img", {
    name: "All passed: 12 passed, 0 failed, 0 running, 0 other; complete",
    exact: true,
  });
  await expect(all).toHaveAttribute("data-all-passed", "true");
  await expect(all).toHaveCSS("width", "18px");
  await expect(all.locator("[data-status-check] path:last-child")).toHaveCSS(
    "stroke",
    "rgb(35, 170, 255)",
  );
  const incomplete = example.getByRole("img", {
    name: "Incomplete inventory: 5 passed, 0 failed, 0 running, 0 other; incomplete",
    exact: true,
  });
  await expect(incomplete.locator("[data-status-check]")).toHaveCount(0);
  const empty = example.getByRole("img", {
    name: "Empty inventory: 0 passed, 0 failed, 0 running, 0 other; complete",
    exact: true,
  });
  await expect(empty.locator("[data-status-check]")).toHaveCount(0);
  await expect(
    example
      .getByRole("img", { name: /Mixed outcomes/ })
      .locator("[data-status-layer]"),
  ).toHaveCount(3);
  const pair = example.getByRole("img", { name: /Failures and passes/ });
  const pairGeometry = await pair
    .locator("[data-status-layer]")
    .evaluateAll((layers) =>
      layers.map((layer) => {
        const path = layer as SVGPathElement;
        const box = path.getBBox();
        return {
          center: Number((box.y + box.height / 2).toFixed(2)),
          opacity: getComputedStyle(path).fillOpacity,
        };
      }),
    );
  expect(pairGeometry).toEqual([
    { center: 14.75, opacity: "1" },
    { center: 9.25, opacity: "1" },
  ]);
  const running = example.getByRole("img", {
    name: /Running with mixed outcomes/,
  });
  await expect(running.locator("[data-status-layer]")).toHaveCount(4);
  await expect(running.locator('[data-status-layer="running"]')).toHaveCount(1);
  await expect(running.locator("[data-status-check]")).toHaveCount(0);
  const toggle = example.getByRole("button", {
    name: "Inventory complete",
    exact: true,
  });
  await toggle.click();
  await expect(
    example.getByRole("img", {
      name: "Interactive group: 3 passed, 0 failed, 0 running, 0 other; complete",
      exact: true,
    }),
  ).toHaveAttribute("data-all-passed", "true");
  await toggle.click();
  await expect(
    example
      .getByRole("img", { name: /Interactive group/ })
      .locator("[data-status-check]"),
  ).toHaveCount(0);
  for (const theme of ["light", "dark"]) {
    await page.evaluate(
      (theme) => document.documentElement.setAttribute("data-theme", theme),
      theme,
    );
    await expect(all.locator("[data-status-check] path:last-child")).toHaveCSS(
      "stroke",
      "rgb(35, 170, 255)",
    );
    await all.evaluate(
      (el) =>
        ((el.parentElement as HTMLElement).style.background =
          "var(--selected-bg)"),
    );
    // Exercise the largest category counts at rest and at full spread; the
    // resting stack draws inside the box and the open fan stays near it.
    await expectInsideViewBox(all);
    await expectInsideViewBox(running);
    await all.evaluate((el) => el.setAttribute("data-open", "true"));
    await running.evaluate((el) => el.setAttribute("data-open", "true"));
    await page.waitForTimeout(200);
    await expectNearViewBox(all);
    await expectNearViewBox(running);
    for (const layer of await running.locator("[data-status-layer]").all())
      await expect(layer).toHaveCSS("fill-opacity", "1");
    await all.evaluate((el) => el.setAttribute("data-open", "false"));
    await running.evaluate((el) => el.setAttribute("data-open", "false"));
    await page.waitForTimeout(200);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("collection layers fan open to the left on hover, spread a bit more when selected, and fade the mark", async ({
  page,
  isMobile,
}) => {
  test.skip(
    isMobile,
    "Pointer-hover states are checked on desktop; touch has a separate tap test.",
  );
  await page.goto("/components/status-stack-icon");
  await page.waitForLoadState("networkidle");
  const demo = page.getByRole("region", {
    name: "Collection disclosure motion",
  });
  const row = demo.getByRole("button", { name: /Model quality/ });
  const icon = row.locator(".uikit-stack-motion");
  const layers = icon.locator("[data-stack-layer]");
  const badge = icon.locator("[data-status-badge]");
  const label = row.locator("span");
  await row.scrollIntoViewIfNeeded();
  const baseline = await label.boundingBox();
  const fan = () =>
    icon.evaluate((el) =>
      getComputedStyle(el).getPropertyValue("--uikit-stack-fan").trim(),
    );
  const transforms = () =>
    layers.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).transform),
    );
  const badgeTransform = () =>
    badge.evaluate((el) => getComputedStyle(el).transform);
  const rest = await transforms();
  const restBadge = await badgeTransform();
  const restBounds = await drawnBounds(icon, "[data-stack-layer]");
  await expectInsideViewBox(icon);
  // Hover: a clearly visible fan. Every layer tilts about its right vertex, so
  // the drawn outline grows to the left, above and below, and the mark drifts.
  await row.hover();
  await expect.poll(fan).toBe("0.4");
  await page.waitForTimeout(210);
  const hint = await transforms();
  hint.forEach((t, i) => expect(t).not.toBe(rest[i]));
  expect(await badgeTransform()).not.toBe(restBadge);
  const hintBounds = await drawnBounds(icon, "[data-stack-layer]");
  expect(hintBounds.minX).toBeLessThan(restBounds.minX - 0.5);
  expect(hintBounds.minY).toBeLessThan(restBounds.minY - 1);
  expect(hintBounds.maxY).toBeGreaterThan(restBounds.maxY + 1);
  // The right edge is the pivot: it does not move outward.
  expect(hintBounds.maxX).toBeLessThanOrEqual(restBounds.maxX + 0.6);
  await expectNearViewBox(icon);
  await expect(badge).toHaveCSS("opacity", "1");
  // Selected: the layers spread a bit more than the hint and the mark fades;
  // nothing grows, and the layers stay visible.
  await row.click();
  await expect(icon).toHaveAttribute("data-open", "true");
  await expect.poll(fan).toBe("1");
  await page.mouse.move(0, 0);
  await expect.poll(fan).toBe("1");
  await page.waitForTimeout(210);
  const openBounds = await drawnBounds(icon, "[data-stack-layer]");
  expect(openBounds.minX).toBeLessThan(hintBounds.minX);
  expect(openBounds.minY).toBeLessThan(hintBounds.minY);
  expect(openBounds.maxY).toBeGreaterThan(hintBounds.maxY);
  await expectNearViewBox(icon);
  await expect(badge).toHaveCSS("opacity", "0");
  expect(await badgeTransform()).not.toContain("scale");
  for (const layer of await layers.all())
    await expect(layer).toHaveCSS("opacity", "1");
  await expect(row).toHaveAttribute("aria-pressed", "true");
  expect(await label.boundingBox()).toEqual(baseline);
  await expect(icon).toHaveCSS("width", "18px");
  // A passed group behaves the same: the blue check fades while open.
  const smoke = demo.getByRole("button", { name: /Smoke tests/ });
  await smoke.click();
  await page.mouse.move(0, 0);
  const smokeIcon = smoke.locator(".uikit-stack-motion");
  await expect(smokeIcon).toHaveAttribute("data-open", "true");
  await expect(icon).toHaveAttribute("data-open", "false");
  await expect(smokeIcon.locator("[data-status-badge]")).toHaveCSS(
    "opacity",
    "0",
  );
  await expect(
    smokeIcon.locator("[data-status-check] path:last-child"),
  ).toHaveCSS("stroke", "rgb(35, 170, 255)");
  // A running group keeps its amber layer while open; the ring fades like the others.
  const nightly = demo.getByRole("button", { name: /Nightly evaluation/ });
  await nightly.click();
  await page.mouse.move(0, 0);
  const nightlyIcon = nightly.locator(".uikit-stack-motion");
  await expect(nightlyIcon).toHaveAttribute("data-open", "true");
  await expect(
    nightlyIcon.locator('[data-status-layer="running"]'),
  ).toHaveCount(1);
  await expect(nightlyIcon.locator('[data-status-badge="running"]')).toHaveCSS(
    "opacity",
    "0",
  );
  await expect(nightlyIcon.locator("[data-stack-layer]")).toHaveCount(3);
  await expectNearViewBox(nightlyIcon);
  await nightly.click();
  await page.mouse.move(0, 0);
  await expect(nightlyIcon).toHaveAttribute("data-open", "false");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(layers.first()).toHaveCSS("transition-duration", "0s");
  await expect(badge).toHaveCSS("transition-duration", "0s");
  await expect.poll(fan).toBe("0");
  await row.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(row).toBeFocused();
  await expect.poll(fan).toBe("0.4");
  await page.keyboard.press("Enter");
  await expect(icon).toHaveAttribute("data-open", "true");
  await expect.poll(fan).toBe("1");
  await page.keyboard.press("Enter");
  await expect(icon).toHaveAttribute("data-open", "false");
  await expect.poll(fan).toBe("0.4");
  for (const theme of ["light", "dark"]) {
    await page.evaluate(
      (t) => document.documentElement.setAttribute("data-theme", t),
      theme,
    );
    await demo.screenshot({
      path: `../../artifacts/status-stack-motion-20261201/after-${theme}.png`,
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  // Let the narrow layout settle before measuring; an immediate read can
  // catch the previous width's scroll extent.
  await page.waitForTimeout(150);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("selected collection rows retain their Bindr fan without an explicit open prop", async ({
  page,
}) => {
  await page.goto("/components/collection-list");
  await page.waitForLoadState("networkidle");
  const toggle = page.getByRole("button", {
    name: "Show active icons",
    exact: true,
  });
  await toggle.click();
  const row = page
    .locator(".uikit-collection-row[aria-pressed]")
    .filter({ has: page.locator(".uikit-bindr-glyph") });
  const icon = row.locator(".uikit-bindr-glyph");
  await expect(icon).toHaveAttribute("data-open", "false");
  await icon.hover();
  await expect
    .poll(() =>
      icon.evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--uikit-stack-fan").trim(),
      ),
    )
    .toBe("1");
  await page.mouse.move(0, 0);
  await expect
    .poll(() =>
      icon.evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--uikit-stack-fan").trim(),
      ),
    )
    .toBe("1");
  await page
    .getByRole("button", { name: "Show resting icons", exact: true })
    .click();
  await expect
    .poll(() =>
      icon.evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--uikit-stack-fan").trim(),
      ),
    )
    .toBe("0");
});

test("touch collection tap closes without a sticky hover hint", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Touch-specific pointer intent");
  await page.goto("/components/status-stack-icon");
  await page.waitForLoadState("networkidle");
  const row = page
    .getByRole("region", { name: "Collection disclosure motion" })
    .getByRole("button", { name: /Model quality/ });
  const icon = row.locator(".uikit-stack-motion");
  const fan = () =>
    icon.evaluate((el) =>
      getComputedStyle(el).getPropertyValue("--uikit-stack-fan").trim(),
    );
  // A tap opens the group: the fan holds its wider spread and the mark fades;
  // a second tap returns to rest with no sticky hover hint.
  await row.tap();
  await expect(icon).toHaveAttribute("data-open", "true");
  await expect.poll(fan).toBe("1");
  await expect(icon.locator("[data-status-badge]")).toHaveCSS("opacity", "0");
  await row.tap();
  await expect(icon).toHaveAttribute("data-open", "false");
  await expect.poll(fan).toBe("0");
  const running = page
    .getByRole("region", { name: "Collection disclosure motion" })
    .getByRole("button", { name: /Nightly evaluation/ });
  const runningIcon = running.locator(".uikit-stack-motion");
  const runningFan = () =>
    runningIcon.evaluate((el) =>
      getComputedStyle(el).getPropertyValue("--uikit-stack-fan").trim(),
    );
  await running.tap();
  await expect.poll(runningFan).toBe("1");
  await running.tap();
  await expect.poll(runningFan).toBe("0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await running.tap();
  await expect.poll(runningFan).toBe("1");
  await expect(runningIcon.locator("[data-stack-layer]").first()).toHaveCSS(
    "transition-duration",
    "0s",
  );
});
