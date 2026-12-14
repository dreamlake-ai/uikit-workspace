import { expect, test } from "@playwright/test";

test("insert an authorized resource at the caret and choose native permissions", async ({
  page,
}) => {
  await page.goto("/components/chat/chat-composer/");
  await page.waitForLoadState("networkidle");
  const composer = page
    .getByRole("group", { name: "Message composer", exact: true })
    .first();
  const input = composer.getByRole("textbox", { name: "Message" });
  const trigger = composer.getByRole("button", {
    name: "Permissions: Read only",
  });
  await trigger.click();
  const menu = page.getByRole("menu", { name: "Permission level" });
  const full = menu.getByRole("menuitemradio", { name: "Full access" });
  await expect(
    menu.getByRole("menuitemradio", { name: "Read only" }),
  ).toBeFocused();
  await page.keyboard.press("End");
  await expect(full).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    composer.getByRole("button", { name: "Permissions: Full access" }),
  ).toBeFocused();
  await input.fill("Compare :memo[tes] first");
  await input.evaluate((node) => {
    const text = node as HTMLTextAreaElement;
    text.setSelectionRange(17, 17);
    text.dispatchEvent(new Event("select", { bubbles: true }));
  });
  // Move the caret with a real keyboard event to refresh the list in each engine.
  await input.press("ArrowLeft");
  const row = page.getByRole("option", { name: /Test results/ });
  await expect(row).toBeVisible();
  await row.click();
  await expect(input).toHaveValue("Compare :memo[test-results] first");
  await expect(input).toBeFocused();
  expect(
    await input.evaluate(
      (node) => (node as HTMLTextAreaElement).selectionStart,
    ),
  ).toBe("Compare :memo[test-results]".length);
  await input.fill("Ask @rel");
  await expect(
    page.getByRole("option", { name: /Release project/ }),
  ).toBeVisible();
  await input.press("Enter");
  await expect(input).toHaveValue("Ask @release");
  await expect(
    composer.getByRole("button", { name: "Send message" }),
  ).toBeDisabled();
});
