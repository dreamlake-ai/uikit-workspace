import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test.describe(`Chat at ${width}px`, () => {
    test.use({
      viewport: { width, height: 880 },
      colorScheme: width === 390 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    test("one command highlight and a searchable workspace preserve the draft", async ({
      page,
    }) => {
      await page.goto("/chat/chat-composer/");
      await page.waitForLoadState("networkidle");
      const panel = page.getByRole("region", { name: "Release review" });
      const input = panel.getByRole("textbox", {
        name: "Message",
        exact: true,
      });
      await input.fill("/");
      const selected = panel.getByRole("option", { selected: true });
      await expect(selected).toContainText("/review");
      await input.press("ArrowDown");
      await expect(selected).toContainText("/tests");
      await panel.getByRole("option").first().hover();
      await expect(selected).toContainText("/review");
      await input.press("ArrowUp");
      await expect(selected).toContainText("/tests");
      await input.press("Enter");
      await expect(input).toHaveValue(/Compare the unit/);
      await input.fill("Keep this draft");
      await input.press("Home");
      await input.press("Backspace");
      const search = panel.getByRole("combobox");
      await expect(search).toBeFocused();
      await search.fill("quality");
      await search.press("Enter");
      await expect(input).toBeFocused();
      await expect(input).toHaveValue("Keep this draft");
      await input.fill(":memo[");
      await expect(panel.getByRole("option")).toHaveText(/Sign-in trace/);
      await input.press("Escape");
      await panel.getByRole("button", { name: "Workspace: qa" }).click();
      await search.press("Escape");
      await expect(input).toBeFocused();
      await expect(input).toHaveValue(":memo[");
    });
    test("layout links restore closed sessions while external links keep native targets", async ({
      page,
    }) => {
      await page.goto("/chat/chat-panel/");
      await page.waitForLoadState("networkidle");
      const panel = page.getByRole("region", { name: "Release conversation" });
      const input = panel.getByRole("textbox");
      await input.fill("Inspect the session cookie");
      await expect(
        panel.getByRole("link", { name: "sign-in trace" }),
      ).toHaveAttribute("target", "_blank");
      await panel.getByRole("link", { name: "report review" }).click();
      await expect(page).not.toHaveURL(/#report-review/);
      await panel.getByRole("button", { name: "Close Report review" }).click();
      await expect(input).toHaveValue("Inspect the session cookie");
      await panel.getByRole("link", { name: "report review" }).click();
      await expect(panel.getByRole("tab")).toHaveCount(2);
      await panel.getByRole("tab", { name: "Report review" }).press("Delete");
      await panel.getByRole("button", { name: "Close Release checks" }).click();
      await expect(panel.getByRole("tab")).toHaveCount(0);
      await panel.getByRole("button", { name: /Release checks/ }).click();
      await expect(input).toHaveValue("Inspect the session cookie");
    });
    test("a command previews Markdown without sending and preserves the original source", async ({
      page,
    }) => {
      await page.goto("/chat/chat-composer/");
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
      await page.goto("/chat/chat-questions/");
      await page.waitForLoadState("networkidle");
      const group = page
        .getByRole("region", { name: "Agent questions" })
        .first();
      await expect(group.getByRole("tab")).toHaveCount(0);
      await group.getByLabel("Latest main build").click();
      await expect(
        group.locator("[data-chat-question-step]").nth(1),
      ).toHaveAttribute("aria-current", "step");
      await group.getByLabel("Unit tests").click();
      await group.getByLabel("Mobile layout").click();
      await group.getByRole("button", { name: "Next question" }).click();
      await group.getByRole("textbox").fill("Release risks");
      await group.locator("[data-chat-question-step]").nth(1).click();
      await expect(group.getByLabel("Mobile layout")).toBeChecked();
      await group.locator("[data-chat-question-step]").nth(2).click();
      await expect(group.getByRole("textbox")).toHaveValue("Release risks");
      await group.getByRole("button", { name: "Submit answers" }).click();
      await expect(
        page.getByText("All three answers submitted together."),
      ).toBeVisible();
    });
    test("two session drafts and ten frames produce a single reply", async ({
      page,
    }) => {
      await page.goto("/chat/");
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
      await next.click();
      await next.click();
      const disclosure = page
        .getByRole("button", { name: /Working.*Thinking/ })
        .first();
      await disclosure.click();
      const initial = await disclosure.elementHandle();
      for (let i = 2; i < 10; i++) await next.click();
      expect(
        await initial!.evaluate(
          (n) => n.isConnected && n.getAttribute("aria-expanded") === "false",
        ),
      ).toBe(true);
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
      await page.goto("/chat/chat-bubble/");
      await page.waitForLoadState("networkidle");
      const log = page.getByRole("button", { name: /browser.log/ });
      const position = await log.boundingBox();
      await page.getByRole("button", { name: /unit-tests.csv/ }).click();
      const preview = page.getByRole("region", {
        name: "unit-tests.csv preview",
      });
      await expect(preview).toContainText("suite,passed,failed,seconds");
      await expect(preview).toContainText("redirect,4,0,8");
      expect(await log.boundingBox()).toEqual(position);
      const right = async (element: typeof preview) =>
        element.evaluate((node) => node.getBoundingClientRect().right);
      expect(
        Math.abs(
          (await right(preview)) -
            (await right(page.getByRole("button", { name: /unit-tests.csv/ }))),
        ),
      ).toBeLessThan(1);
      const message = page.locator("[data-chat-role=user]").nth(1);
      const toggle = message.getByRole("button", { name: "View source" });
      if (!(await toggle.isVisible())) {
        await message
          .getByRole("button", { name: "More message actions" })
          .click();
      }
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
    test("preserves the draft and selection when cancelling commands and guards slash submissions", async ({
      page,
    }) => {
      await page.goto("/chat/chat-composer/");
      await page.waitForLoadState("networkidle");
      const editor = page
        .getByRole("group", { name: "Message composer", exact: true })
        .first();
      const input = editor.getByRole("textbox");
      await input.fill("Compare with main");
      await input.evaluate((node) =>
        (node as HTMLTextAreaElement).setSelectionRange(8, 12),
      );
      for (let attempt = 0; attempt < 2; attempt++) {
        await editor
          .getByRole("button", { name: "Open in-chat slash commands" })
          .click();
        await expect(
          page.getByRole("listbox", { name: "Chat commands" }),
        ).toBeVisible();
        await input.press("Escape");
        await expect(input).toBeFocused();
        await expect(input).toHaveValue("Compare with main");
        expect(
          await input.evaluate((node) => [
            (node as HTMLTextAreaElement).selectionStart,
            (node as HTMLTextAreaElement).selectionEnd,
          ]),
        ).toEqual([8, 12]);
      }
      await editor.getByRole("button", { name: /Model, Default/ }).click();
      await page.getByRole("menuitemradio", { name: "Fast" }).click();
      await expect(
        editor.getByRole("button", { name: "Model, Fast" }),
      ).toBeVisible();
      await editor.getByRole("button", { name: "Model, Fast" }).click();
      const current = page.getByRole("menuitemradio", { name: "Fast" });
      await expect(current).toBeFocused();
      await expect(current).toBeInViewport({ ratio: 0.99 });
      const reasoning = page.getByRole("menuitemradio", { name: "Reasoning" });
      await current.press("ArrowDown");
      await expect(reasoning).toBeFocused();
      await reasoning.press("ArrowRight");
      const medium = page.getByRole("menuitemradio", { name: "Medium" });
      await expect(medium).toBeFocused();
      await medium.press("Escape");
      await expect(reasoning).toBeFocused();
      await reasoning.click();
      await page.getByRole("menuitemradio", { name: "High" }).click();
      await expect(
        editor.getByRole("button", { name: "Model, Reasoning · High" }),
      ).toBeFocused();
      await input.fill("/unknown");
      await expect(
        editor.getByRole("button", { name: "Send message" }),
      ).toBeDisabled();
      await input.press("Control+Enter");
      await expect(input).toHaveValue("/unknown");
      await input.fill("/review PR #43");
      await input.press("Enter");
      await expect(input).toHaveValue(
        "Review **PR #43** against :memo[release-checklist].",
      );
      const running = page
        .getByRole("group", { name: "Message composer", exact: true })
        .nth(1);
      await running.getByRole("textbox").fill("Check the redirect.");
      await running.getByRole("button", { name: "Queue message" }).click();
      await running.getByRole("button", { name: "Stop response" }).click();
      await expect(running.getByRole("textbox")).toHaveValue(
        "Check the redirect.",
      );
      await running.getByRole("button", { name: "Send message" }).click();
      await expect(
        running.getByRole("button", { name: "Stop response" }),
      ).toBeVisible();
    });
    test("renders a single answer with linked references and separate thinking and tool records", async ({
      page,
    }) => {
      await page.goto("/chat/chat-reply/");
      await page.waitForLoadState("networkidle");
      const reply = page.locator("[data-chat-role=assistant]").first();
      await expect(reply.getByRole("tab")).toHaveCount(0);
      for (const id of ["release-checklist", "sign-in-trace"]) {
        const link = reply.locator('a[href$="#' + id + '"]');
        await expect(link.locator("svg")).toBeVisible();
        const popup = page.waitForEvent("popup");
        await link.click();
        const target = await popup;
        await expect(target.locator("#" + id)).toBeInViewport();
        await target.close();
      }
      await page.goto("/chat/chat-think/");
      await page.waitForLoadState("networkidle");
      const thinking = page.getByRole("button", {
        name: "Thinking",
        exact: true,
      });
      await thinking.hover();
      const inset = await thinking.evaluate((button) => {
        const bounds = button.getBoundingClientRect();
        const label = button.querySelector("span")!.getBoundingClientRect();
        const icon = button.querySelector("svg")!.getBoundingClientRect();
        return [
          label.left - bounds.left,
          bounds.right - icon.right,
          bounds.height,
        ];
      });
      expect(inset[0]).toBeGreaterThanOrEqual(8);
      expect(inset[1]).toBeGreaterThanOrEqual(8);
      expect(inset[2]).toBeGreaterThanOrEqual(28);
      await thinking.press("Enter");
      await expect(
        page.getByRole("region", { name: "Provider summary" }),
      ).toContainText("commit IDs");
      await thinking.press("Escape");
      await expect(thinking).toHaveAttribute("aria-expanded", "false");
      await page.goto("/chat/chat-tool-calls/");
      await page.waitForLoadState("networkidle");
      await page
        .getByRole("button", { name: "Read sign-in trace, Complete" })
        .first()
        .click();
      await expect(page.locator("[data-chat-tool-calls]")).toHaveCount(1);
      await expect(
        page.locator("[data-chat-activity],[data-reasoning-preview]"),
      ).toHaveCount(0);
      const detail = page
        .getByRole("region", { name: "Activity details" })
        .first();
      await expect(detail).toContainText("421/browser.log");
      await expect(detail).toContainText("timeout");
      await page
        .getByRole("button", { name: "Read unit tests, Complete" })
        .first()
        .click();
      await expect(
        page.getByRole("region", { name: "Activity details" }),
      ).toHaveCount(2);
    });
    test("one activity header groups a public summary and tools independently from the reply", async ({
      page,
    }) => {
      await page.goto("/chat/chat-activity/");
      await page.waitForLoadState("networkidle");
      const activity = page.locator("[data-chat-activity]").first();
      const toggle = activity.getByRole("button", {
        name: /Worked.*Thinking.*2 tool calls/,
      });
      await expect(
        activity.getByRole("region", { name: "Provider summary" }),
      ).toHaveCount(0);
      await toggle.click();
      await expect(
        activity.getByRole("region", { name: "Provider summary" }),
      ).toHaveCount(1);
      await expect(
        activity.getByRole("button", { name: "Thinking", exact: true }),
      ).toHaveCount(0);
      const call = activity.getByRole("button", {
        name: /Read browser report/,
      });
      await call.click();
      await expect(
        activity.getByText(/link to build 421 expired/),
      ).toBeVisible();
      await call.press("Escape");
      await expect(call).toBeFocused();
      await toggle.click();
      await expect(
        page.getByText("Wait to merge PR #42.", { exact: true }),
      ).toBeVisible();
      const agents = page.locator("[data-chat-activity]").nth(1);
      await agents
        .getByRole("button", { name: /Read integration report/ })
        .click();
      await expect(
        agents.getByText(/report for build 420 expired/),
      ).toBeVisible();
    });
    test("supports descriptions, full row hit areas and free answers", async ({
      page,
    }) => {
      await page.goto("/chat/chat-questions/");
      await page.waitForLoadState("networkidle");
      const group = page
        .getByRole("region", { name: "Agent questions" })
        .first();
      const option = group.getByRole("radio", { name: "Latest main build" });
      await expect(option).toHaveAccessibleDescription(/build 420/);
      const row = option.locator("..");
      const rect = await row.boundingBox();
      expect(rect!.width).toBeGreaterThan(
        (await group.boundingBox())!.width - 35,
      );
      await row.click({ position: { x: rect!.width - 12, y: 12 } });
      await expect(
        group.locator("[data-chat-question-step]").nth(1),
      ).toHaveAttribute("aria-current", "step");
      await group.locator("[data-chat-question-step]").first().click();
      await group.getByRole("textbox").fill("release/421");
      await expect(option).not.toBeChecked();
      await group.getByRole("button", { name: "Next question" }).click();
      await group.getByLabel("Unit tests").check();
      await group.getByRole("textbox").fill("Session renewal");
      await group.getByRole("button", { name: "Next question" }).click();
      await group.getByRole("textbox").fill("Report the slowest test.");
      await group.getByRole("button", { name: "Submit answers" }).click();
      await expect(
        page.getByText("Unit tests, Session renewal", { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText("release/421", { exact: true }),
      ).toBeVisible();
    });
    test("keeps prompts aligned and session drafts separate, and sends contextual follow-ups", async ({
      page,
    }) => {
      await page.goto("/chat/chat-panel/");
      await page.waitForLoadState("networkidle");
      const first = page.getByRole("region", {
        name: "New agent conversation",
      });
      const x = async (node: typeof first) =>
        node.evaluate(
          (n) =>
            n.getBoundingClientRect().left +
            parseFloat(getComputedStyle(n).paddingLeft),
        );
      expect(
        Math.abs(
          (await x(first.locator("[data-agent-session-title]"))) -
            (await x(first.getByRole("textbox"))),
        ),
      ).toBeLessThan(1);
      expect(
        Math.abs(
          (await x(first.locator("[data-agent-starters-prompt]"))) -
            (await x(first.getByRole("textbox"))),
        ),
      ).toBeLessThan(1);
      await first.getByRole("button", { name: /first failing check/ }).click();
      await first.getByRole("textbox").press("Enter");
      await expect(first.locator("[data-chat-role=user]")).toContainText(
        "first failing check",
      );
      const loaded = page.getByRole("region", { name: "Release conversation" });
      const bg = async (node: typeof first) =>
        node.evaluate((n) => getComputedStyle(n).backgroundColor);
      expect(await bg(loaded.locator("header"))).toEqual(
        await bg(loaded.locator(".uikit-document-tab-strip")),
      );
      await loaded.getByRole("tab", { name: "Report review" }).click();
      await loaded.getByRole("textbox").fill("Inspect the callback");
      await loaded.getByRole("tab", { name: "Release checks" }).click();
      await expect(loaded.getByRole("textbox")).toHaveValue(
        /Compare the cookies/,
      );
      await loaded
        .getByRole("button", { name: "Recent conversations" })
        .click();
      await loaded.getByRole("button", { name: /Report review/ }).click();
      await expect(loaded.getByRole("textbox")).toHaveValue(
        "Inspect the callback",
      );
      await page.goto("/chat/chat-prompts/");
      await page.waitForLoadState("networkidle");
      await page
        .getByRole("button", {
          name: "Show me the redirect in the browser trace",
        })
        .click();
      const draft = page
        .getByRole("textbox", { name: "Message", exact: true })
        .last();
      await expect(draft).toHaveValue(
        "Show me the redirect in the browser trace",
      );
      await draft.press("Enter");
      await expect(page.locator("[data-chat-role=user]")).toContainText(
        "Show me the redirect",
      );
    });
  });
}
