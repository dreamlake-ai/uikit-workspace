import { expect, test } from "@playwright/test";

async function expectAllMenusOnTheirCards(
  page: import("@playwright/test").Page,
) {
  for (const surface of await page.locator(".uikit-preview-surface").all()) {
    await surface.scrollIntoViewIfNeeded();
    const stack = surface.locator(".uikit-preview-stack");
    const layers = stack.locator(".uikit-preview-stack-layer");
    const card = (await (
      (await layers.count()) > 1
        ? stack.locator(".uikit-preview-stack-frame")
        : layers.first()
    ).boundingBox())!;
    const menu = surface.getByRole("button", { name: /^More actions for/ });
    const bounds = (await menu.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(card.x + 4);
    expect(bounds.y).toBeGreaterThanOrEqual(card.y + 4);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(
      card.x + card.width - 4,
    );
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(
      card.y + card.height - 4,
    );
    expect(
      await menu.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      }),
    ).toBe(true);
  }
}

async function expectRestingCues(example: import("@playwright/test").Locator) {
  const stacks = example.locator(".uikit-preview-stack");
  for (let index = 0; index < 3; index++) {
    const stack = stacks.nth(index);
    await stack.scrollIntoViewIfNeeded();
    const layers = stack.locator(".uikit-preview-stack-layer");
    await expect(layers).toHaveCount(3 - index);
    const wrapper = (await stack.boundingBox())!;
    const front = (await layers.first().boundingBox())!;
    const ratio = index === 2 ? 1 : 0.96;
    expect(Math.abs(front.width / wrapper.width - ratio)).toBeLessThan(0.002);
    expect(Math.abs(front.height / wrapper.height - ratio)).toBeLessThan(0.002);
    if (index === 2) continue;
    const frame = (await stack
      .locator(".uikit-preview-stack-frame")
      .boundingBox())!;
    expect(front).toEqual(frame);
    const second = (await layers.nth(1).boundingBox())!;
    // Real preview bounds, not a shadow, peek out even with only two cards.
    expect(second.x + second.width - front.x - front.width).toBeGreaterThan(2);
    expect(second.y + second.height - front.y - front.height).toBeGreaterThan(
      3,
    );
    if (index === 0) {
      const third = (await layers.nth(2).boundingBox())!;
      expect(third.x + third.width).toBeGreaterThan(
        second.x + second.width + 2,
      );
      expect(third.y + third.height).toBeGreaterThan(
        second.y + second.height + 2,
      );
    }
  }
}

test("book covers share one left edge, turn on hover, and keep one folder action", async ({
  page,
}, testInfo) => {
  test.skip(
    Boolean(testInfo.project.use.hasTouch),
    "Desktop pointer and keyboard contract",
  );
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/components/preview-stack");
  await page.waitForLoadState("networkidle");
  const example = page.getByRole("region", { name: "Preview stack example" });
  const first = example.getByRole("button", {
    name: "Load plates into dish rack 198 episodes",
  });
  const stack = first.locator(".uikit-preview-stack");
  const layers = stack.locator(".uikit-preview-stack-layer");
  const front = layers.nth(0);
  const middle = layers.nth(1);
  const frame = stack.locator(".uikit-preview-stack-frame");
  const rear = layers.nth(2);
  const surface = first.locator("..");
  const well = surface.locator("..");
  const menu = surface.getByRole("button", {
    name: "More actions for Load plates into dish rack",
  });
  const assertMenuInsideCard = async () => {
    const card = (await frame.boundingBox())!;
    const control = (await menu.boundingBox())!;
    expect(control.x).toBeGreaterThanOrEqual(card.x + 4);
    expect(control.y).toBeGreaterThanOrEqual(card.y + 4);
    expect(control.x + control.width).toBeLessThanOrEqual(
      card.x + card.width - 4,
    );
    expect(control.y + control.height).toBeLessThanOrEqual(
      card.y + card.height - 4,
    );
    expect(
      await menu.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      }),
    ).toBe(true);
  };
  await expect(layers).toHaveCount(3);
  await expect(stack).toHaveAttribute("aria-hidden", "true");
  await expect(stack).toHaveAttribute("inert", "");
  await expect(well).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(well).toHaveCSS("overflow", "visible");
  await expect(front).toHaveCSS("filter", "none");
  await expect(frame).toHaveCSS("border-top-width", "4px");
  // WebKit can honor explicit paint order instead of sorting these page planes.
  await expect(front).toHaveCSS("z-index", "4");
  await expect(rear).toHaveCSS("z-index", "3");
  await expect(middle).toHaveCSS("z-index", "1");
  await expectRestingCues(example);
  await example.scrollIntoViewIfNeeded();
  const wrapperBounds = (await stack.boundingBox())!;
  const wellBounds = await well.boundingBox();
  const frameBounds = await frame.boundingBox();
  const rest = await front.evaluate((el) => getComputedStyle(el).transform);
  await assertMenuInsideCard();
  const menuBounds = await menu.boundingBox();
  const widths: number[] = [];
  for (const [pose, fraction] of [0.15, 0.5, 0.85].entries()) {
    await page.mouse.move(
      wrapperBounds.x + wrapperBounds.width * fraction,
      wrapperBounds.y + wrapperBounds.height / 2,
    );
    await expect(stack).toHaveAttribute("data-page", String(2 - pose));
    await page.waitForTimeout(420);
    await assertMenuInsideCard();
    expect(await menu.boundingBox()).toEqual(menuBounds);
    widths.push((await front.boundingBox())!.width);
    expect(await stack.boundingBox()).toEqual(wrapperBounds);
    expect(await well.boundingBox()).toEqual(wellBounds);
    expect(await frame.boundingBox()).toEqual(frameBounds);
    const hinges = await layers.evaluateAll((elements) =>
      elements.map((el) => {
        const style = getComputedStyle(el);
        const matrix = new DOMMatrixReadOnly(style.transform);
        return {
          origin: style.transformOrigin,
          left: (el as HTMLElement).offsetLeft,
          top: (el as HTMLElement).offsetTop,
          height: (el as HTMLElement).offsetHeight,
          // Pure Y rotation leaves every point on the shared left edge fixed.
          shift: [
            matrix.m12,
            matrix.m21,
            matrix.m23,
            matrix.m32,
            matrix.m41,
            matrix.m42,
            matrix.m43,
          ],
        };
      }),
    );
    expect(hinges[0]).toEqual(hinges[1]);
    expect(hinges[2]).toEqual(hinges[1]);
    expect(hinges[0].origin.startsWith("0px ")).toBe(true);
    expect(hinges[0].shift).toEqual([0, 0, 0, 0, 0, 0, 0]);
    await example.screenshot({
      path: testInfo.outputPath(`preview-stack-page-${pose}.png`),
    });
  }
  expect(widths[0]).toBeLessThan(widths[1] - 10);
  expect(widths[1]).toBeLessThan(widths[2] - 10);
  const two = example.locator('.uikit-preview-stack[data-layers="2"]');
  const twoFrame = two.locator(".uikit-preview-stack-frame");
  const twoBounds = (await two.boundingBox())!;
  const fixedTwoFrame = await twoFrame.boundingBox();
  for (const fraction of [0.15, 0.5, 0.85]) {
    await page.mouse.move(
      twoBounds.x + twoBounds.width * fraction,
      twoBounds.y + twoBounds.height / 2,
    );
    await page.waitForTimeout(420);
    expect(await twoFrame.boundingBox()).toEqual(fixedTwoFrame);
    expect(await two.locator('[data-depth="1"]').boundingBox()).toEqual(
      fixedTwoFrame,
    );
    await expectAllMenusOnTheirCards(page);
  }
  await expect(example.getByRole("status")).toHaveText("Choose a collection");
  await menu.click();
  await expect(
    page.getByRole("menuitem", { name: "Open collection" }),
  ).toBeVisible();
  await expect(example.getByRole("status")).toHaveText("Choose a collection");
  await page.keyboard.press("Escape");
  await page.mouse.move(0, 0);
  await expect(stack).not.toHaveAttribute("data-page");
  await first.focus();
  await expect
    .poll(() => front.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe(rest);
  await page.keyboard.press("Enter");
  await expect(example.getByRole("status")).toHaveText(
    "Opened: Load plates into dish rack",
  );
  await page.keyboard.press("Tab");
  await expect(menu).toBeFocused();
  const single = example
    .getByRole("button", { name: "Single environment 1 environment" })
    .locator(".uikit-preview-stack-layer");
  await expect(single).toHaveCount(1);
  await expect(single).toHaveCSS("transform", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await first.hover();
  await expect(front).toHaveCSS("transform", rest);
  await expect(rear).toHaveCSS("transition-duration", "0s");
  await expect(stack).not.toHaveAttribute("data-page");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() =>
    document.documentElement.setAttribute("data-theme", "dark"),
  );
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await assertMenuInsideCard();
  await expectAllMenusOnTheirCards(page);
  await expectRestingCues(example);
  await example.screenshot({
    path: testInfo.outputPath("preview-stack-dark-narrow.png"),
  });
  expect(errors).toEqual([]);
});

test("touch opens the collection without turning decorative pages", async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, "Touch contract");
  await page.goto("/components/preview-stack");
  await page.waitForLoadState("networkidle");
  const example = page.getByRole("region", { name: "Preview stack example" });
  const first = example.getByRole("button", {
    name: "Load plates into dish rack 198 episodes",
  });
  const stack = first.locator(".uikit-preview-stack");
  const front = stack.locator('[data-depth="0"]');
  const rest = await front.evaluate((el) => getComputedStyle(el).transform);
  const menu = first.locator("..").getByRole("button", {
    name: "More actions for Load plates into dish rack",
  });
  await expectAllMenusOnTheirCards(page);
  await expectRestingCues(example);
  await menu.tap();
  await expect(
    page.getByRole("menuitem", { name: "Open collection" }),
  ).toBeVisible();
  await expect(example.getByRole("status")).toHaveText("Choose a collection");
  await page.keyboard.press("Escape");
  await first.tap();
  await expect(example.getByRole("status")).toHaveText(
    "Opened: Load plates into dish rack",
  );
  await expect(stack).not.toHaveAttribute("data-page");
  await expect(front).toHaveCSS("transform", rest);
});
