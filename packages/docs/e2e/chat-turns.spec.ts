import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test.describe(`Chat at ${width}px`, () => {
    test.use({
      viewport: { width, height: 880 },
      colorScheme: width === 390 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    test("a command previews Markdown without sending and preserves the original source", async ({
      page,
    }) => {
      await page.goto("/components/chat/chat-composer/");
      await page.waitForLoadState("networkidle");
      const input = page
        .getByRole("textbox", { name: "Message", exact: true })
        .first();
      await input.fill("/rev");
      await expect(page.getByRole("option", { name: /review/ })).toBeVisible();
      await input.press("Enter");
      await expect(input).toHaveValue(
        "Review **PR #42** against :memo[release-checklist].",
      );
      const message = page.locator("[data-chat-user-bubble]").first();
      await expect(message.locator("strong")).toHaveText("PR #42");
      await expect(message.locator("[data-chat-directive=note]")).toContainText(
        "release-checklist",
      );
      await input.press("Enter");
      await expect(input).toHaveValue("");
      await expect(page.locator("[data-chat-role=user]").first()).toContainText(
        "Sent",
      );
    });
    test("edits related answers before confirming once", async ({ page }) => {
      await page.goto("/components/chat/chat-questions/");
      await page.waitForLoadState("networkidle");
      const group = page
        .getByRole("region", { name: "Agent questions" })
        .first();
      await group.getByLabel("Latest main build").click();
      await expect(group.getByRole("tab").nth(1)).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await group.getByLabel("Unit tests").click();
      await group.getByLabel("Mobile layout").click();
      await group.getByRole("button", { name: "Next question" }).click();
      await group.getByRole("textbox").fill("Release risks");
      await group.getByRole("tab").nth(1).click();
      await expect(group.getByLabel("Mobile layout")).toBeChecked();
      await group.getByRole("tab").nth(2).click();
      await expect(group.getByRole("textbox")).toHaveValue("Release risks");
      await group.getByRole("button", { name: "Submit answers" }).click();
      await expect(
        page.getByText("All three answers submitted together."),
      ).toBeVisible();
    });
    test("two session drafts and ten frames produce a single reply", async ({
      page,
    }) => {
      await page.goto("/components/chat/");
      await page.waitForLoadState("networkidle");
      const panel = page.locator("[data-chat-specimen]");
      const input = panel.getByRole("textbox");
      await input.fill("Save this draft");
      await panel.getByRole("tab", { name: "Release notes" }).click();
      await expect(input).toHaveValue("");
      await input.fill("Other session");
      await panel.getByRole("tab", { name: "PR and test review" }).click();
      await expect(input).toHaveValue("Save this draft");
      const next = page.getByRole("button", { name: "Next event" });
      for (let i = 0; i < 10; i++) await next.click();
      await page
        .locator("summary")
        .filter({ hasText: "Merged view data" })
        .click();
      const data = JSON.parse(
        await page
          .locator("details[open] pre")
          .filter({ hasText: "file_not_found" })
          .innerText(),
      );
      expect(data.items.map((item: { status: string }) => item.status)).toEqual(
        ["complete", "failed"],
      );
      expect(data.reply).toBe(
        "**Wait to merge.** 18 unit tests passed. The browser report is missing.",
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    });
    test("inspect attachments, retry, and expand the long request in place", async ({
      page,
    }) => {
      await page.goto("/components/chat/chat-bubble/");
      await page.waitForLoadState("networkidle");
      await page.getByRole("button", { name: /unit-tests.csv/ }).click();
      await expect(page.getByText("18 passed · 0 failed · 32 s")).toBeVisible();
      const toggle = page.getByRole("button", { name: "View source" });
      await toggle.click();
      await expect(page.locator("[data-chat-role=user]").nth(1)).toContainText(
        "**PR #42**",
      );
      await page.getByRole("button", { name: "Preview Markdown" }).click();
      await page.getByRole("button", { name: "Retry" }).click();
      await expect(page.getByText("Sent", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Show all" }).click();
      await expect(
        page.getByRole("button", { name: "Show less" }),
      ).toBeVisible();
    });
  });
}
