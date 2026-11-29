import { test, expect } from "@playwright/test";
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
          center: box.y + box.height / 2,
          opacity: getComputedStyle(path).fillOpacity,
        };
      }),
    );
  expect(pairGeometry).toEqual([
    { center: 14.5, opacity: "1" },
    { center: 9.5, opacity: "1" },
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
    // Exercise the largest category counts at full spread as well as rest.
    await all.evaluate((el) => el.setAttribute("data-open", "true"));
    await running.evaluate((el) => el.setAttribute("data-open", "true"));
    await page.waitForTimeout(200);
    const fits = await all.evaluate((el) => {
      const svg = el as SVGSVGElement;
      const box = svg.getBBox();
      return (
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= 24 &&
        box.y + box.height <= 24
      );
    });
    expect(fits).toBe(true);
    expect(
      await running.evaluate((el) => {
        const box = (el as SVGSVGElement).getBBox();
        return (
          box.x >= 0 &&
          box.y >= 0 &&
          box.x + box.width <= 24 &&
          box.y + box.height <= 24
        );
      }),
    ).toBe(true);
    for (const layer of await running.locator("[data-status-layer]").all())
      await expect(layer).toHaveCSS("fill-opacity", "1");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("collection layers hint on hover and hold expansion without moving labels", async ({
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
  const layer = icon.locator("[data-stack-layer]").first();
  const label = row.locator("span");
  await row.scrollIntoViewIfNeeded();
  const baseline = await label.boundingBox();
  const fan = () =>
    icon.evaluate((el) =>
      getComputedStyle(el).getPropertyValue("--uikit-stack-fan").trim(),
    );
  const rest = await layer.evaluate((el) => getComputedStyle(el).transform);
  await row.hover();
  await expect.poll(fan).toBe("0.4");
  await page.waitForTimeout(210);
  const hint = await layer.evaluate((el) => getComputedStyle(el).transform);
  expect(hint).not.toBe(rest);
  await row.click();
  await expect.poll(fan).toBe("1");
  await page.waitForTimeout(210);
  const spread = await layer.evaluate((el) => getComputedStyle(el).transform);
  expect(spread).not.toBe(hint);
  await page.mouse.move(0, 0);
  await expect.poll(fan).toBe("1");
  await expect(row).toHaveAttribute("aria-expanded", "true");
  expect(await label.boundingBox()).toEqual(baseline);
  await expect(icon).toHaveCSS("width", "18px");
  for (const stack of await demo.locator(".uikit-stack-motion").all()) {
    await expect(stack).toHaveAttribute("data-open", "true");
    const bounds = await stack.boundingBox();
    for (const child of await stack.locator("[data-stack-layer]").all()) {
      const box = await child.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(bounds!.x - 0.1);
      expect(box!.y).toBeGreaterThanOrEqual(bounds!.y - 0.1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(
        bounds!.x + bounds!.width + 0.1,
      );
      expect(box!.y + box!.height).toBeLessThanOrEqual(
        bounds!.y + bounds!.height + 0.1,
      );
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(layer).toHaveCSS("transition-duration", "0s");
  await row.click();
  await page.mouse.move(0, 0);
  await expect.poll(fan).toBe("0");
  await expect(row).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(row).toBeFocused();
  await expect.poll(fan).toBe("0.4");
  await page.keyboard.press("Enter");
  await expect.poll(fan).toBe("1");
  for (const theme of ["light", "dark"]) {
    await page.evaluate(
      (t) => document.documentElement.setAttribute("data-theme", t),
      theme,
    );
    await demo.screenshot({
      path: `../../artifacts/collection-motion-20261129/after-${theme}.png`,
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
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
  await row.tap();
  await expect.poll(fan).toBe("1");
  await row.tap();
  await expect.poll(fan).toBe("0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await row.tap();
  await expect.poll(fan).toBe("1");
  await expect(icon.locator("[data-stack-layer]").first()).toHaveCSS(
    "transition-duration",
    "0s",
  );
});
