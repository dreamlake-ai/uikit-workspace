import { test, expect } from "@playwright/test";
test("external pane owns scrolling through bounded rows and changing surrounding layout", async ({
  page,
}) => {
  await page.goto("/components/virtual-list-flow");
  const example = page.getByRole("region", { name: "External scroll example" });
  await expect(example).toHaveAttribute("data-ready", "true");
  const pane = example.getByLabel("Shared content pane");
  await pane.scrollIntoViewIfNeeded();
  const rows = pane.locator("[data-external-row]");
  await expect.poll(() => rows.count()).toBeLessThan(20);
  const list = pane.locator("[data-virtual-flow-rows]").locator("..");
  await expect(list).toHaveCSS("overflow-y", "visible");
  await example.getByRole("button", { name: "Reveal distant row" }).click();
  await expect(pane.locator('[data-external-row="450"]')).toBeVisible();
  await expect(pane.locator('[data-external-row="450"]')).toBeFocused();
  expect(await pane.evaluate((el) => el.scrollTop)).toBeGreaterThan(14000);
  await expect.poll(() => rows.count()).toBeLessThan(25);
  await example
    .getByRole("button", { name: "Toggle preceding content" })
    .click();
  await expect
    .poll(async () => {
      const r = await rows.first().getAttribute("data-external-row");
      return Number(r);
    })
    .toBeGreaterThan(400);
  await pane.evaluate((el) => {
    el.style.height = "180px";
    el.scrollTop = el.scrollHeight;
  });
  await expect
    .poll(() => list.evaluate((el) => el.getBoundingClientRect().height))
    .toBe(16000);
  await expect.poll(() => rows.count()).toBeLessThan(10);
  await example.getByRole("button", { name: "Toggle short inventory" }).click();
  await expect
    .poll(() => list.evaluate((el) => el.getBoundingClientRect().height))
    .toBe(160);
  await pane.evaluate((el) => {
    el.scrollTop = 0;
  });
  await expect.poll(() => rows.count()).toBeLessThan(6);
  if (
    !test.info().project.name.includes("iPhone") &&
    !test.info().project.name.includes("iPad")
  ) {
    await example
      .getByRole("button", { name: "Toggle short inventory" })
      .click();
    await pane.evaluate((el) => {
      el.scrollTop = 800;
    });
    await pane.hover();
    const before = await pane.evaluate((el) => el.scrollTop);
    await page.mouse.wheel(0, 400);
    await expect
      .poll(() => pane.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(before + 200);
    expect(await list.evaluate((el) => el.scrollTop)).toBe(0);
  }
});
