import { expect, test } from "@playwright/test";

for (const direction of ["ltr", "rtl"] as const) {
  test(`the Copy announcement stays inside the message footer in ${direction}`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async () => undefined },
      });
    });
    await page.goto("/components/chat/#assembled-chat");
    await page.waitForLoadState("networkidle");
    const message = page
      .locator("[data-chat-specimen] [data-chat-role=assistant]")
      .first();
    const footer = message.locator("[data-chat-message-footer]");
    await footer.evaluate(
      (element, dir) => element.setAttribute("dir", dir),
      direction,
    );
    const status = footer.getByRole("status");
    const contained = () =>
      status.evaluate((node) => {
        const footer = node.closest<HTMLElement>("[data-chat-message-footer]")!;
        const frame = footer.getBoundingClientRect();
        const box = node.getBoundingClientRect();
        return (
          footer.clientWidth === footer.scrollWidth &&
          box.left >= frame.left &&
          box.right <= frame.right
        );
      });
    await expect(status).toHaveText("");
    expect(await contained()).toBe(true);
    await footer.getByRole("button", { name: "Copy message" }).click();
    await expect(status).toHaveText("Message copied.");
    expect(await contained()).toBe(true);
  });
}
