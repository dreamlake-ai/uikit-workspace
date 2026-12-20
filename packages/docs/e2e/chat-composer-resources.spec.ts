import { expect, test } from "@playwright/test";

test("insert an authorized resource at the caret and choose native permissions", async ({
  page,
}) => {
  await page.goto("/chat/chat-composer/");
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
    text.setSelectionRange(15, 15);
    text.dispatchEvent(new Event("select", { bubbles: true }));
  });
  // Move the caret with a real keyboard event to refresh the list in each engine.
  await input.press("ArrowRight");
  const row = page.getByRole("option", { name: /Test results/ });
  await expect(row).toBeVisible();
  const last = page.getByRole("listbox", { name: "Insert a resource" });
  const keyHint = last.getByText("Close", { exact: false });
  for (const target of [row, keyHint]) {
    // A clipped popup can have a full bounding rectangle and still hide a row.
    await expect
      .poll(() =>
        target.evaluate((node) => {
          const r = node.getBoundingClientRect();
          const hit = document.elementFromPoint(
            r.left + r.width / 2,
            r.top + r.height / 2,
          );
          return !!hit && (node.contains(hit) || hit.contains(node));
        }),
      )
      .toBe(true);
  }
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
  ).toBeEnabled();
  await input.press("Enter");
  await expect(input).toHaveValue("");
  await expect(page.locator("[data-chat-role=user]").first()).toContainText(
    "Ask @release",
  );
});

for (const width of [1194, 390]) {
  test(`inline namespace follows native scrolling and shrinking at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 834 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/e2e/fixtures/chat-composer-prefix.html", (route) =>
      route.fulfill({
        path: new URL("./fixtures/chat-composer-prefix.html", import.meta.url)
          .pathname,
        contentType: "text/html",
      }),
    );
    await page.goto("/e2e/fixtures/chat-composer-prefix.html");
    const input = page.getByRole("textbox", { name: "Message" });
    const prefix = page.locator("[data-chat-editor-context]");
    await expect(input, errors.join("\n")).toBeVisible();
    const alignment = () =>
      input.evaluate((node) => {
        const editor = node as HTMLTextAreaElement;
        const label = document.querySelector<HTMLElement>(
          "[data-chat-editor-context]",
        )!;
        const transform = getComputedStyle(label).transform;
        const y = transform === "none" ? 0 : new DOMMatrix(transform).m42;
        return {
          offset: editor.scrollTop,
          delta: Math.abs(y + editor.scrollTop),
          indent: parseFloat(getComputedStyle(editor).textIndent),
          padding: parseFloat(getComputedStyle(editor).paddingInlineStart),
          prefixWidth: label.getBoundingClientRect().width,
          height: editor.clientHeight,
          scrollHeight: editor.scrollHeight,
        };
      });
    const initial = await alignment();
    expect(initial.indent).toBeGreaterThan(initial.prefixWidth);
    expect(initial.padding).toBeLessThan(initial.indent);
    await input.fill(
      "A wrapped draft that continues underneath the namespace. ".repeat(8),
    );
    await expect.poll(async () => (await alignment()).delta).toBeLessThan(1);
    await input.fill(
      "A long line of conversation text for overflow.\n".repeat(45),
    );
    await input.evaluate((node) => {
      node.scrollTop = node.scrollHeight;
    });
    await expect
      .poll(async () => (await alignment()).offset)
      .toBeGreaterThan(0);
    await expect.poll(async () => (await alignment()).delta).toBeLessThan(1);
    await input.evaluate((node) => {
      node.scrollTop = 0;
    });
    await expect.poll(async () => (await alignment()).offset).toBe(0);
    await expect.poll(async () => (await alignment()).delta).toBeLessThan(1);
    await input.press("ArrowLeft");
    await input.press("ArrowRight");
    await expect
      .poll(async () => (await alignment()).offset)
      .toBeGreaterThan(0);
    await expect.poll(async () => (await alignment()).delta).toBeLessThan(1);
    await input.fill("Short again");
    await expect.poll(async () => (await alignment()).offset).toBe(0);
    await expect.poll(async () => (await alignment()).delta).toBeLessThan(1);
    await expect(prefix).toBeVisible();
    expect((await alignment()).height).toBeLessThan(160);
  });
}
