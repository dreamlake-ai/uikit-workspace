import { test, expect } from "@playwright/test";
test("log preview is bounded and selectable; full reader wraps without inner scrolling", async ({
  page,
}, info) => {
  await page.goto("/components/log-viewer");
  await expect(page.locator("[data-log-example-ready]")).toHaveAttribute(
    "data-log-example-ready",
    "true",
  );
  const log = page.getByLabel("Example log", { exact: true });
  await expect(log.locator(".uikit-log-row")).toHaveCount(12);
  await expect(log).toHaveCSS("overflow-y", "visible");
  expect(
    await log.evaluate((el) => {
      const css = getComputedStyle(el);
      return css.userSelect || css.getPropertyValue("-webkit-user-select");
    }),
  ).toBe("text");
  await expect(log.locator(".uikit-log-text").first()).toHaveAttribute(
    "title",
    /worker-process-with-a-long-recorded-identifier/,
  );
  const before = await log.evaluate((el) => ({
    width: el.clientWidth,
    scroll: el.scrollWidth,
  }));
  expect(before.scroll).toBeLessThanOrEqual(before.width);
  await page.getByRole("button", { name: "Read available lines" }).click();
  await expect(log.locator(".uikit-log-row")).toHaveCount(300);
  await expect(log.locator(".uikit-log-text").first()).toContainText(
    "[worker-process-with-a-long-recorded-identifier]",
  );
  const selected = await log
    .locator(".uikit-log-text")
    .first()
    .evaluate((el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(r);
      return getSelection()?.toString();
    });
  expect(selected).toContain(
    "[worker-process-with-a-long-recorded-identifier]",
  );
  await log.locator(".uikit-log-row").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("log-viewer.png") });
});
