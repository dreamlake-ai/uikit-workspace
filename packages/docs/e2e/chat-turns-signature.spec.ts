import { expect, test } from "@playwright/test";

for (const theme of ["light", "dark"]) {
  test(`message signatures preserve compact controls and mounted actions in ${theme}`, async ({
    page,
  }) => {
    await page.goto("/chat/chat-reply");
    await page.waitForLoadState("networkidle");
    await page
      .locator("html")
      .evaluate((node, theme) => node.setAttribute("data-theme", theme), theme);
    const specimen = page.locator("[data-chat-signature-specimen]");
    const compact = specimen.locator('[data-signature-width="290"]');
    const footer = compact.locator("[data-chat-message-footer]");
    const more = compact.getByRole("button", { name: "More message actions" });
    const fork = compact.getByRole("button", { name: "Fork from here" });
    const copy = compact.getByRole("button", { name: "Copy message" });
    const task = compact.getByRole("button", {
      name: "Start task",
      exact: true,
    });
    await expect(more).toBeVisible();
    await expect(task).toBeHidden();
    const rects = await Promise.all([
      fork.boundingBox(),
      more.boundingBox(),
      copy.boundingBox(),
      footer.boundingBox(),
    ]);
    expect(rects[0]!.y).toBe(rects[1]!.y);
    expect(rects[1]!.y).toBe(rects[2]!.y);
    expect(rects[2]!.x + rects[2]!.width).toBeLessThanOrEqual(
      rects[3]!.x + rects[3]!.width,
    );
    const touch = await page.evaluate(
      () => matchMedia("(pointer: coarse)").matches,
    );
    expect(rects[2]!.width).toBe(touch ? 36 : 20);
    await more.focus();
    await page.keyboard.press("Enter");
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await expect(
      compact.getByRole("button", { name: "Resolve discussion" }),
    ).toBeFocused();
    await expect(task).toBeVisible();
    await task.click();
    await expect(specimen.getByLabel("Selected signature action")).toHaveText(
      "Start task",
    );
    const group = compact.locator("[data-chat-secondary-actions]");
    const [groupBox, timeBox, footerBox] = await Promise.all([
      group.boundingBox(),
      compact.locator("time").boundingBox(),
      footer.boundingBox(),
    ]);
    expect(timeBox!.y).toBeGreaterThanOrEqual(groupBox!.y + groupBox!.height);
    expect(
      Math.abs(
        timeBox!.x + timeBox!.width / 2 - footerBox!.x - footerBox!.width / 2,
      ),
    ).toBeLessThan(1);
    await task.focus();
    await page.keyboard.press("Escape");
    await expect(more).toBeFocused();
    await expect(task).toBeHidden();
    await compact.evaluate((node) => {
      (window as any).__signatureTask = node.querySelector(
        '[aria-label="Start task"]',
      );
      node.setAttribute("style", "width:620px;max-width:none");
    });
    await expect(more).toBeHidden();
    await expect(task).toBeVisible();
    expect(
      await task.evaluate((node) => node === (window as any).__signatureTask),
    ).toBe(true);
    const [wideFork, wideTask, wideCopy] = await Promise.all([
      fork.boundingBox(),
      task.boundingBox(),
      copy.boundingBox(),
    ]);
    expect(wideFork!.y).toBe(wideTask!.y);
    expect(wideTask!.y).toBe(wideCopy!.y);
    // A focused wide action must remain usable when its container contracts.
    await task.focus();
    await compact.evaluate((node) =>
      node.setAttribute("style", "width:290px;max-width:100%"),
    );
    await expect(task).toBeFocused();
    await expect(task).toBeVisible();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(more).toBeFocused();
    await expect(more).toBeVisible();
    await expect(task).toBeHidden();
    await more.click();
    expect(
      await task.evaluate((node) => node === (window as any).__signatureTask),
    ).toBe(true);
    // Just above the inline threshold, long labels and extra controls cannot
    // push Copy onto a separate line or overflow their container.
    await compact.evaluate(
      (node, width) => {
        node.setAttribute("style", `width:${width}px;max-width:none`);
        node.querySelector("[data-chat-message-signature]")!.textContent =
          "a-very-long-owner-name · a-very-long-agent-name";
        const group = node.querySelector("[data-chat-secondary-actions]")!;
        for (let i = 0; i < 8; i++)
          group.append(group.children[0].cloneNode(true));
      },
      touch ? 513 : 353,
    );
    const [thresholdFork, thresholdCopy, thresholdFooter] = await Promise.all([
      fork.boundingBox(),
      copy.boundingBox(),
      footer.boundingBox(),
    ]);
    expect(thresholdCopy!.y).toBe(thresholdFork!.y);
    const statusBox = (await compact
      .getByText("Not confirmed", { exact: true })
      .boundingBox())!;
    const thresholdGroup = (await group.boundingBox())!;
    expect(statusBox.y).toBeGreaterThanOrEqual(
      thresholdGroup.y + thresholdGroup.height,
    );
    expect(
      (await compact.locator("time").boundingBox())!.y,
    ).toBeGreaterThanOrEqual(statusBox.y + statusBox.height);
    expect(thresholdCopy!.x + thresholdCopy!.width).toBeLessThanOrEqual(
      thresholdFooter!.x + thresholdFooter!.width,
    );
  });
}
