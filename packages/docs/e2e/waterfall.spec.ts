import { expect, test } from "@playwright/test";

test("wide reading headings fit above compact Waterfall columns", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  await expect(page.locator("[data-dyna-topics]")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 20000 },
  );
  const player = page.locator("[data-dyna-topics] [data-waterfall-player]");
  await expect(player.locator("[data-waterfall-row]")).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);

  for (const width of [234, 298, 299, 370, 371, 404, 455, 456, 588, 598]) {
    const result = await player.evaluate((root, width) => {
      root.style.width = width + "px";
      const header = root.querySelector(".wf-head")!;
      const marker = root.querySelector("[data-time-ruler]")!;
      const reading = root.querySelector(".wf-reading .np-measured")!;
      const bounds = (column: string) => {
        const range = document.createRange();
        range.selectNodeContents(header.querySelector(column)!);
        return range.getBoundingClientRect();
      };
      // Emulate a host that uses a wider fallback font. Measure the text
      // itself because its grid cell can look fine while the glyphs overlap.
      const positions = () => [
        marker.getBoundingClientRect().left,
        reading.getBoundingClientRect().right,
      ];
      const before = positions();
      root.style.setProperty("--font-uikit-ui", "monospace");
      const measured = bounds(".np-measured");
      const target = bounds(".np-target");
      const after = positions();
      const units = [...root.querySelectorAll(".wf-unit")];
      const clipped = units.filter((unit) => {
        const name = unit.closest(".wf-name")!;
        return (
          unit.getBoundingClientRect().right >
          name.getBoundingClientRect().right + 0.5
        );
      });
      root.style.removeProperty("--font-uikit-ui");
      return {
        gap: target.left - measured.right,
        spaceBeforeRuler: after[0] - target.right,
        clipped: clipped.map((unit) => unit.textContent),
        units: units.length,
        before,
        after,
      };
    }, width);
    expect(result.gap, `reading labels at ${width}px`).toBeGreaterThanOrEqual(
      3,
    );
    expect(result.spaceBeforeRuler).toBeGreaterThan(0);
    expect(result.after).toEqual(result.before);
    expect(result.units).toBeGreaterThan(0);
    expect(result.clipped, `clipped units at ${width}px`).toEqual([]);
  }
});

test("signed joint angles keep their precision and fit side by side", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  await expect(page.locator("[data-dyna-topics]")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 20000 },
  );
  const player = page.locator("[data-dyna-topics] [data-waterfall-player]");
  await player.getByRole("button", { name: "Joints", exact: true }).click();
  const joint = player.locator('[data-waterfall-row="right-j1"]');
  await expect(joint).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  // Coffee Pick stores angles in degrees. Exercise those wider numbers in
  // the same inserts as Dyna, keeping their screen-reader labels intact.
  const results = await joint.evaluate((row) => {
    const root = row.closest<HTMLElement>("[data-waterfall-player]")!;
    const value = (column: string, text: string) => {
      const cell = row.querySelector(column)!;
      const number = Array.from(cell.childNodes).find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      )!;
      number.textContent = text;
      const range = document.createRange();
      range.selectNodeContents(number);
      return () => range.getBoundingClientRect();
    };
    const measured = value(".np-measured", "−131.4");
    const target = value(".np-target", "−130.8");
    const name = row.querySelector(".wf-name")!;
    const plot = row.querySelector(".wf-plot")!;
    const widths = [
      196, 220, 234, 296, 298, 299, 320, 370, 371, 455, 456, 588, 598,
    ];
    return widths.map((width) => {
      root.style.width = width + "px";
      return {
        width,
        gap: target().left - measured().right,
        afterName: measured().left - name.getBoundingClientRect().right,
        beforePlot: plot.getBoundingClientRect().left - target().right,
      };
    });
  });
  for (const result of results) {
    const at = `at ${result.width}px`;
    expect(result.gap, `angle spacing ${at}`).toBeGreaterThanOrEqual(3);
    expect(result.afterName, `name spacing ${at}`).toBeGreaterThan(0);
    expect(result.beforePlot, `plot spacing ${at}`).toBeGreaterThan(0);
  }
});

test("search restores open branches and keeps both arms on the same scale", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  await expect(page.locator("[data-dyna-topics]")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 20000 },
  );
  const p = page.locator("[data-dyna-topics] [data-waterfall-player]");
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  const joints = button("Joints");
  const before = p.locator("[data-transport-time=current]");
  await expect(before).toHaveText("2.60s");
  await joints.press("ArrowRight");
  await expect(joints).toHaveAttribute("aria-expanded", "true");
  await expect(before).toHaveText("2.60s");
  const plots = p.locator('[data-waterfall-row*="-j"] .wf-plot');
  const scales = () =>
    plots.evaluateAll((items) =>
      Array.from(
        new Set(
          items.map((n) =>
            [n.getAttribute("data-y-min"), n.getAttribute("data-y-max")].join(
              ",",
            ),
          ),
        ),
      ),
    );
  await expect(plots).toHaveCount(14);
  const scale = await scales();
  expect(scale).toHaveLength(1);
  expect(scale[0]).toMatch(/^-?[0-9.]+,-?[0-9.]+$/);
  await joints.press("ArrowLeft");
  await expect(plots).toHaveCount(0);
  await expect(p.getByLabel("Search topics")).toBeVisible();
  const query = p.getByLabel("Search topics");
  await query.fill("J4");
  await expect(plots).toHaveCount(2);
  expect(await scales()).toEqual(scale);
  await expect(p.locator('[data-waterfall-row="right-j4"]')).toBeVisible();
  await button("Collapse waterfall").click();
  await expect(button("Expand waterfall")).toBeVisible();
  const slider = p.getByRole("slider", { name: "Seek", exact: true });
  await expect(slider).toBeVisible();
  await slider.press("ArrowRight");
  await expect(before).toHaveText("2.62s");
  await slider.press("ArrowLeft");
  await expect(before).toHaveText("2.60s");
  await expect(plots).toHaveCount(0);
  await button("Expand waterfall").click();
  await expect(query).toHaveValue("J4");
  await expect(plots).toHaveCount(2);
  await query.press("Escape");
  await expect(joints).toHaveAttribute("aria-expanded", "false");
  await expect(query).toBeFocused();
  await expect(before).toHaveText("2.60s");
});

test("opening a vector and changing views preserve the reading time", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  await expect(page.locator("[data-dyna-topics]")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 20000 },
  );
  const p = page.locator("[data-dyna-topics] [data-waterfall-player]");
  const btn = (name: string) => p.getByRole("button", { name, exact: true });
  const pos = btn("Left · Position");
  await pos.click();
  const plots = p.locator('[data-waterfall-row="left-position"] .wf-plot');
  await expect(plots).toHaveCount(3);
  expect(
    await plots.evaluateAll((rows) =>
      rows.map((row) => [
        row.getAttribute("data-y-min"),
        row.getAttribute("data-y-max"),
      ]),
    ),
  ).toEqual(Array(3).fill(["-275", "420"]));
  await expect(
    p.locator('[data-waterfall-row="left-quaternion"] .wf-plot'),
  ).toHaveAttribute("data-axis-count", "4");
  await btn("Timeline").click();
  await expect(p.locator("[data-waterfall-row]")).toHaveCount(0);
  await expect(p.getByLabel("Phases", { exact: true })).toBeVisible();
  const panel = p.locator('.wf-panel[data-view="timeline"]');
  const last = (await panel.locator(".wf-lane").last().boundingBox())!;
  const bounds = (await panel.boundingBox())!;
  expect(last.y + last.height).toBeCloseTo(bounds.y + bounds.height, 0);
  await btn("Curves").click();
  await expect(plots).toHaveCount(3);
  await expect(p.locator("[data-transport-time=current]")).toHaveText("2.60s");
  await expect(pos).toHaveAttribute("aria-expanded", "true");
  await pos.click();
  for (const side of ["left", "right"]) {
    const row = p.locator(`[data-waterfall-row="${side}-position"]`);
    const name = row
      .locator(".wf-name-long:visible, .wf-name-short:visible")
      .first();
    await expect(name).toHaveText(side === "left" ? /^L Pos/ : /^R Pos/);
    expect(
      await name.evaluate((el) => el.getBoundingClientRect().width),
    ).toBeGreaterThan(13);
  }
});
test("topic names stay left aligned and branch colors stay solid", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-topics]");
  await expect(demo).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  const player = demo.locator("[data-waterfall-player]");
  const left = player.getByRole("button", {
    name: "Left · Position",
    exact: true,
  });
  const first = player
    .locator(".wf-rowhead")
    .first()
    .locator(".wf-icon:visible,.wf-name:visible")
    .first();
  for (const width of [272, 320, 390, 454, 501, 720]) {
    await player.evaluate((el, n) => {
      el.style.width = n + "px";
    }, width);
    const label = await left.evaluate((button) => {
      const text = button
        .closest("[data-tree-row]")!
        .querySelector(".wf-name")!
        .getBoundingClientRect();
      const arrow = button.querySelector("svg")!.getBoundingClientRect();
      const row = button.closest("[data-tree-row]")!;
      const style = getComputedStyle(row);
      return {
        x: text.x,
        gap: arrow.left - text.right,
        room:
          (row.querySelector(".np-measured") ??
            row.querySelector(".wf-plot"))!.getBoundingClientRect().left -
          arrow.right,
        inside:
          button.closest(".wf-rowhead")!.getBoundingClientRect().right -
          arrow.right,
        lr: style.borderTopLeftRadius,
        bl: style.borderBottomLeftRadius,
        rr: style.borderTopRightRadius,
        rb: style.borderBottomRightRadius,
      };
    });
    expect(label.x).toBeCloseTo(
      await first.evaluate((el) => el.getBoundingClientRect().x),
      1,
    );
    expect(label.gap).toBeGreaterThanOrEqual(-0.5);
    expect(label.inside).toBeGreaterThanOrEqual(0);
    expect(label.room).toBeGreaterThanOrEqual(0);
    expect([label.lr, label.bl, label.rr, label.rb]).toEqual([
      "6px",
      "6px",
      "0px",
      "0px",
    ]);
  }
  await player.evaluate((el) => el.style.removeProperty("width"));
  await left.click();
  const elbows = player.locator("[data-tree-elbow]");
  await expect(elbows).toHaveCount(3);
  for (const theme of ["dark", "light"]) {
    const data = await player.evaluate((root, theme) => {
      const html = document.documentElement;
      html.dataset.theme = theme;
      html.classList.toggle("dark", theme === "dark");
      const swatch = document.createElement("span");
      swatch.style.color = "var(--tree-guide)";
      root.append(swatch);
      const color = getComputedStyle(swatch).color;
      swatch.remove();
      const strokes = [
        ...root.querySelectorAll("[data-tree-elbow],[data-tree-trunk]"),
      ].map((node) => {
        const edge = getComputedStyle(node);
        return [
          edge.borderLeftColor,
          edge.opacity,
          ...(node.hasAttribute("data-tree-elbow")
            ? [edge.borderBottomColor]
            : []),
        ];
      });
      return { color, strokes };
    }, theme);
    expect(data.color).toMatch(/^rgb\(/);
    expect(data.strokes).toHaveLength(5);
    for (const [left, opacity, bottom] of data.strokes) {
      expect(left).toBe(data.color);
      expect(opacity).toBe("1");
      if (bottom !== undefined) expect(bottom).toBe(data.color);
    }
  }
});

test("the folded contact rail visits every contact even when markers overlap", async ({
  page,
}) => {
  await page.goto("/components/media-transport");
  const demo = page.locator("[data-contact-scrubber]");
  const back = demo.locator('[data-transport-action="back"]');
  const rail = demo.getByRole("slider", { name: "Gripper contact time" });
  await expect(rail).toHaveAttribute("aria-valuenow", "2.75", {
    timeout: 20000,
  });
  await expect(demo).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  await back.click();
  await expect(rail).toHaveAttribute("aria-valuenow", "2.22");
  await rail.press("ArrowLeft");
  await expect(rail).toHaveAttribute("aria-valuenow", "2.19");
  await rail.press("ArrowUp");
  await expect(rail).toHaveAttribute("aria-valuenow", "2.2");
  await rail.press("ArrowRight");
  await expect(rail).toHaveAttribute("aria-valuenow", "2.22");
});

test("the original search and time badge stay readable all the way to both ends", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-topics]");
  await expect(demo).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  const player = demo.locator("[data-waterfall-player]");
  const ruler = player.locator("[data-time-ruler]");
  await expect(player.getByLabel("Search topics")).toBeVisible();
  await expect(
    player.locator("[data-waterfall-panel] [data-media-transport]"),
  ).toHaveCount(0);
  await expect(player.locator("[data-slot=waterfall-readout]")).toHaveText(
    "2.60s",
  );
  await page.evaluate(() => document.fonts.ready);
  for (const width of [196, 234, 320, 598]) {
    await player.evaluate((el, value) => {
      el.style.width = value + "px";
    }, width);
    for (const move of ["Home", "End", "ArrowLeft"]) {
      await ruler.press(move);
      const layout = await ruler.evaluate(async (root) => {
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
        const bounds = root.getBoundingClientRect();
        const badge = root.querySelector<HTMLElement>(
          "[data-slot=waterfall-readout]",
        )!;
        // The horizontal pointer intentionally extends outside the badge.
        // Test the text for clipping and the pointer against the ruler bounds.
        const text = badge.querySelector("span")!;
        const tip = badge.querySelector("[data-slot=waterfall-wedge]")?.getBoundingClientRect();
        const labels = [
          badge,
          ...root.querySelectorAll<HTMLElement>(
            "[data-slot=waterfall-tick-label]",
          ),
        ];
        const boxes = labels
          .map((el) => el.getBoundingClientRect())
          .sort((a, b) => a.left - b.left);
        const cursor = root
          .querySelector<HTMLElement>("[data-slot=waterfall-playhead]")!
          .getBoundingClientRect();
        return {
          cropped:
            text.scrollWidth > text.clientWidth + 1 ||
            (tip && (tip.left < bounds.left - 1 || tip.right > bounds.right + 1)) ||

            boxes.some(
              (b) => b.left < bounds.left - 1 || b.right > bounds.right + 1,
            ),
          overlap: boxes.some(
            (box, i) => i > 0 && boxes[i - 1].right > box.left,
          ),
          cursor:
            cursor.left >= bounds.left - 1 && cursor.right <= bounds.right + 1,
          marks: root.querySelectorAll("[data-slot=waterfall-minor-tick]")
            .length,
        };
      });
      expect(layout, move + " at " + width).toMatchObject({
        cropped: false,
        overlap: false,
        cursor: true,
      });
      if (width >= 320) expect(layout.marks).toBeGreaterThan(0);
    }
  }
});

test("a separate timeline interpolates motion while stepping only to actual keys", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  await expect(page.locator("[data-dyna-topics]")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 20000 },
  );
  const demo = page.locator("[data-between-samples]");
  const ruler = demo.locator("[data-time-ruler]");
  await expect(
    demo.locator("[data-waterfall-panel] [data-transport-button]"),
  ).toHaveCount(0);
  const motion = demo.locator("[data-motion=Animation] output");
  const frame = demo.locator("[data-motion=Keyframe] output");
  const reset = demo.getByRole("button", { name: "Go to 80 ms" });
  await reset.click();
  await expect(ruler).toHaveAttribute("aria-valuetext", "80 ms");
  await expect(frame).toHaveText("0.0 mm");
  await expect(motion).toHaveText("40.0 mm");
  await ruler.press("ArrowLeft");
  await expect(ruler).toHaveAttribute("aria-valuetext", "40 ms");
  await expect(motion).toHaveText("0.0 mm");
  await reset.click();
  await demo.locator('[data-transport-action="forward"]').click();
  await expect(ruler).toHaveAttribute("aria-valuetext", "120 ms");
  await expect(motion).toHaveText("80.0 mm");
  await expect(frame).toHaveText("80.0 mm");
  await ruler.press("Home");
  await demo.locator('[data-transport-action="play"]').click();
  await expect(ruler).toHaveAttribute("aria-valuetext", "160 ms", {
    timeout: 8000,
  });
  await expect(demo.locator('[data-transport-action="play"]')).toBeVisible();
});

test("the prefix stays below Search while scrolling and filtering", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-topics]");
  await expect(demo).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  const root = demo.locator("[data-waterfall-player]");
  const list = root.locator(".wf-window");
  const prefix = list.locator("[data-waterfall-prefix]");
  const button = (name: string) =>
    root.getByRole("button", { name, exact: true });
  const first = list.locator(".wf-rowhead").first();
  const ruler = list.locator("[data-time-ruler]");
  const heading = list.locator("[data-waterfall-header]");
  const before = await heading.boundingBox();
  await expect(prefix).toHaveText("/observations/");
  await expect(root.getByLabel("Show topic path")).toHaveCount(0);
  await root
    .locator('[data-waterfall-row="right-position"] .np-target')
    .click();
  await expect(prefix).toHaveText("/observations/");
  await first.dispatchEvent("wheel", {
    deltaY: -56,
    deltaMode: 0,
    bubbles: true,
    cancelable: true,
  });
  await expect(prefix).toHaveText("/observations/");
  expect((await heading.boundingBox())!.height).toBe(before!.height);
  const gap = async () => {
    const box = (await prefix.boundingBox())!;
    const top = (await ruler.boundingBox())!;
    return Math.round(box.y - top.y - top.height);
  };
  expect(Math.abs(await gap())).toBeLessThanOrEqual(1);
  expect((await first.boundingBox())!.y).toBeGreaterThan(
    (await prefix.boundingBox())!.y,
  );
  await button("Joints").press("ArrowRight");
  await list.evaluate((el) => (el.scrollTop = el.scrollHeight));
  expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(Math.abs(await gap())).toBeLessThanOrEqual(1);
  await root.getByLabel("Search topics").fill("J4");
  await expect(prefix).toHaveText("/observations/");
  await button("Timeline").click();
  await button("Curves").click();
  await expect(prefix).toHaveText("/observations/");
  await expect(root.locator("[data-waterfall-current]")).toHaveText("2.60s");
});

test("the prefix stays visible in a long list", async ({ page }) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-topics]");
  await expect(demo).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  const list = demo.locator(".wf-window");
  const prefix = list.locator("[data-waterfall-prefix]");
  await demo
    .getByRole("button", { name: "Joints", exact: true })
    .press("ArrowRight");
  await list.evaluate(async (el) => {
    el.scrollTop = el.scrollHeight;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
  await expect(prefix).toHaveText("/observations/");
  await list.evaluate((el) => (el.scrollTop = 0));
  await expect(prefix).toHaveText("/observations/");
  await expect(demo.getByLabel("Search topics")).toBeVisible();
});

test("a speed change leaves playback time and sample steps in recording seconds", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-topics]");
  await expect(demo).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  const bar = demo.locator(".wf-toolbar");
  const current = bar.locator("[data-waterfall-current]");
  const rate = bar.getByLabel("Playback speed");
  const step = bar.locator('[data-transport-action="forward"]');
  await expect(current).toHaveText("2.60s");
  await rate.selectOption("0.25");
  await expect(current).toHaveText("2.60s");
  await step.click();
  await expect(current).toHaveText("2.62s");
  await expect(demo.locator("[data-slot=waterfall-readout]")).toHaveText(
    "2.62s",
  );
  await bar.getByRole("button", { name: "Timeline", exact: true }).click();
  await expect(rate).toHaveValue("0.25");
  await bar.getByLabel("Collapse waterfall").click();
  await expect(current).toBeVisible();
  await expect(rate).toHaveValue("0.25");
  await rate.selectOption("2");
  await step.click();
  await expect(current).toHaveText("2.64s");
  await bar.getByLabel("Expand waterfall").click();
  const ruler = demo.locator("[data-time-ruler]");
  await ruler.press("Space");
  await expect(current).not.toHaveText("2.64s");
  await ruler.press("Space");
  await expect(bar.locator('[data-transport-action="play"]')).toBeVisible();
  await expect(demo.locator("[data-slot=waterfall-readout]")).toHaveText(
    (await current.innerText()).trim(),
  );
});

test("the speed, play button and clock share a line at compact widths", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-topics]");
  await expect(demo).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  const player = demo.locator("[data-waterfall-player]");
  await demo.getByLabel("Playback speed").selectOption("0.25");
  await demo.locator("[data-time-ruler]").press("End");
  for (const width of [240, 320, 375, 394, 480, 531, 598, 710]) {
    const metrics = await player.evaluate((el, width) => {
      el.style.width = width + "px";
      const box = (q: string) => el.querySelector(q)!.getBoundingClientRect();
      const bar = box(".wf-toolbar");
      const play = box("[data-transport-action=play]");
      const speed = box("[aria-label='Playback speed']");
      const time = box("[data-waterfall-current]");
      return {
        gap: time.width ? time.left - speed.right : speed.left - play.right,
        line: Math.abs(
          play.top + play.height / 2 - speed.top - speed.height / 2,
        ),
        clock: time.width > 0,
        inside: time.right <= bar.right && speed.left >= play.right,
      };
    }, width);
    expect(metrics.clock).toBe(width > 280);
    expect(metrics.gap, "space at " + width).toBeGreaterThan(0);
    expect(metrics.line, "alignment at " + width).toBeLessThan(2);
    expect(metrics.inside, "bounds at " + width).toBe(true);
  }
});

test("changing the controls or the signal list leaves the preview the same height", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-topics]");
  await expect(demo).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  const p = demo.locator("[data-waterfall-player]");
  const height = () => demo.evaluate((el) => el.getBoundingClientRect().height);
  const size = await height();
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  for (const mode of ["attached", "detached"]) {
    await demo.getByLabel("Playback controls").selectOption(mode);
    await expect(p).toHaveAttribute("data-transport-placement", mode);
    await expect(p).toHaveCSS("height", "300px");
    await expect(p).toHaveCSS(
      "border-top-width",
      mode === "attached" ? "1px" : "0px",
    );
    await expect(p.locator('[data-transport-action="play"]')).toHaveCSS(
      "height",
      "24px",
    );
    await button("Joints").press("ArrowRight");
    await expect(p.locator('[data-waterfall-row*="-j"]')).toHaveCount(14);
    expect(await height()).toBe(size);
    await button("Timeline").click();
    expect(await height()).toBe(size);
    await button("Collapse waterfall").click();
    expect(await p.evaluate((el) => el.clientHeight)).toBeLessThan(105);
    expect(await height()).toBe(size);
    await button("Expand waterfall").click();
    await button("Curves").click();
    await button("Joints").press("ArrowLeft");
    expect(await height()).toBe(size);
  }
});

test("compact action and tick examples have separate focus and clock ownership", async ({
  page,
}) => {
  await page.goto("/components/media-transport");
  await expect(page.locator("[data-contact-scrubber]")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 20000 },
  );
  const policy = page.getByRole("group", { name: "Controller and policy" });
  const tick = page.getByRole("group", { name: "Inspect ticks" });
  const advance = policy.locator('[data-transport-action="forward"]');
  await expect(advance).toHaveCSS("width", "24px");
  await expect(
    policy.locator('[data-transport-action="play"] svg'),
  ).toHaveAttribute("width", "12");
  await advance.click();
  await advance.click();
  await expect(policy.locator("output")).toHaveText("0.04 s");
  await policy.getByLabel("Next policy call").click();
  await expect(policy.locator("output")).toHaveText("0.20 s");
  await expect(tick.locator("[data-media-transport]")).toHaveCount(0);
  await tick.getByLabel("Jump to push").click();
  await expect(tick.locator("output")).toHaveText("Tick 104");
  await tick.press("ArrowRight");
  await expect(tick.locator("output")).toHaveText("Tick 105");
  await tick.press("ArrowLeft");
  await expect(tick.locator("output")).toHaveText("Tick 104");
  await expect(policy.locator("output")).toHaveText("0.20 s");
  await policy.press("ArrowLeft");
  await expect(policy.locator("output")).toHaveText("0.18 s");
  await expect(tick.locator("output")).toHaveText("Tick 104");
});

test("the floating camera, transport and edge badge stay synchronized", async ({
  page,
}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-dashboard]");
  await expect(demo).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  const toggle = demo.getByRole("button", { name: "Left wrist frustum" });
  await toggle.focus();
  await toggle.press("Enter");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  const player = demo.locator(".float-player");
  await player.getByRole("button", { name: "Timeline", exact: true }).click();
  const ruler = demo.locator("[data-time-ruler]");
  const badge = ruler.locator("[data-slot=waterfall-readout]");
  const wedge = badge.locator("[data-slot=waterfall-wedge]");
  const labels = ruler.locator("[data-slot=waterfall-tick-label]");
  const marks = ruler.locator("[data-slot=waterfall-tick]");
  const positions = () =>
    marks.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().x));
  const ticks = await positions();
  await expect(demo.locator("[data-camera-ray]")).toBeVisible();
  await expect(demo.locator("[data-frustum]")).toBeVisible();
  await expect(demo.locator(".wf-heading")).toHaveCSS("height", "36px");
  await expect(badge).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(badge).toHaveCSS("box-shadow", "none");
  await expect(badge).toHaveCSS("border-width", "0px");
  await expect(badge).toHaveCSS("background-color", "rgb(35, 170, 255)");
  const blue = await badge.evaluate((el) => getComputedStyle(el).backgroundColor);
  const cursorLine = ruler.locator("[data-slot=waterfall-playhead]");
  const cursorBody = demo.locator("[data-waterfall-cursor]");
  for (const line of [cursorLine, cursorBody]) {
    await expect(line).toHaveCSS("width", "2px");
    await expect(line).toHaveCSS("background-color", blue);
  }
  const grid = demo.locator(".wf-gridlines i:not(.wf-cursor)").first();
  await expect(marks.first()).toHaveCSS("opacity", "1");
  await expect(marks.first()).toHaveCSS(
    "background-color",
    await grid.evaluate((el) => getComputedStyle(el).backgroundColor),
  );
  const baseline = await ruler.evaluate((el) => {
    const css = getComputedStyle(el, "::before");
    return [css.height, css.bottom, css.backgroundColor];
  });
  expect(baseline).toEqual([
    "1px", "0px", await grid.evaluate((el) => getComputedStyle(el).backgroundColor),
  ]);
  const phases = demo.locator("[data-transport-segment]");
  for (const item of [badge, labels.first(), phases.first()]) {
    await expect(item).toHaveCSS("font-family", /mono/i);
  }
  const lastRow = (await demo.locator("[data-user-actions]").boundingBox())!;
  const plot = (await demo.locator(".wf-panel:visible").boundingBox())!;
  const guide = (await cursorBody.boundingBox())!;
  expect(lastRow.y + lastRow.height).toBeCloseTo(plot.y + plot.height, 0);
  expect(guide.y + guide.height).toBeCloseTo(plot.y + plot.height, 0);
  const solid = await phases.evaluateAll((els) => {
    const ctx = document.createElement("canvas").getContext("2d")!;
    return els.map((el) => {
      const css = getComputedStyle(el);
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = css.backgroundColor;
      ctx.fillRect(0, 0, 1, 1);
      return css.opacity === "1" && ctx.getImageData(0, 0, 1, 1).data[3] === 255;
    });
  });
  expect(solid.length).toBeGreaterThan(1);
  expect(solid.every(Boolean)).toBe(true);
  await expect(phases.first()).toHaveCSS("border-inline-start-width", "2px");
  const toolbar = (await player.locator(".wf-toolbar").boundingBox())!;
  const speed = (await player.getByLabel("Playback speed").boundingBox())!;
  const bottom = toolbar.y + toolbar.height;
  expect(speed.height).toBe(22);
  expect(speed.y - (bottom - 30)).toBeCloseTo(4, 0);
  expect(bottom - speed.y - speed.height).toBeCloseTo(4, 0);
  expect(toolbar.x + toolbar.width - speed.x - speed.width).toBeCloseTo(4, 0);
  await expect(wedge).toHaveCount(0);
  for (const key of ["Home", "End"]) {
    await ruler.press(key);
    await expect(wedge).toBeVisible();
    expect(await positions()).toEqual(ticks);
    await expect(wedge).toHaveCSS("fill", blue);
    await expect(wedge).toHaveCSS("stroke", "none");
    const tip = await wedge.boundingBox();
    const body = await badge.boundingBox();
    const bounds = (await ruler.boundingBox())!;
    const inset = key === "Home" ? body!.x - bounds.x
      : bounds.x + bounds.width - body!.x - body!.width;
    expect(inset).toBeCloseTo(6, 0);
    expect(tip!.width).toBeLessThanOrEqual(7);
    expect(tip!.height).toBe(12);
    for (const tick of await labels.all()) {
      const text = (await tick.boundingBox())!;
      expect(text.y + text.height / 2).toBeCloseTo(body!.y + body!.height / 2, 0);
      expect(text.x + text.width <= body!.x || text.x >= body!.x + body!.width).toBe(true);
    }
    expect(tip!.y).toBeGreaterThan(body!.y);
    expect(tip!.y + tip!.height).toBeLessThan(body!.y + body!.height);
    expect(tip!.y + tip!.height / 2).toBeCloseTo(body!.y + body!.height / 2, 0);
    const head = (await cursorLine.boundingBox())!;
    const stem = (await cursorBody.boundingBox())!;
    const x = key === "Home" ? tip!.x : tip!.x + tip!.width;
    expect(x).toBeGreaterThanOrEqual(head.x - 0.1);
    expect(x).toBeLessThanOrEqual(head.x + head.width + 0.1);
    expect(head.y).toBeLessThan(tip!.y + tip!.height / 2);
    expect(head.y + head.height).toBeCloseTo(stem.y, 0);
    expect(head.x).toBeCloseTo(stem.x, 0);
  }
  await toggle.focus();
  await toggle.press("Enter");
  await ruler.focus();
  await page.mouse.move(0, 0);
  await expect(demo.locator("[data-camera-ray]")).toHaveCount(0);
  await expect(demo.locator("[data-frustum]")).toHaveCount(0);
  await player.getByLabel("Collapse waterfall").click();
  await expect(player.locator(".wf-scrubber")).toBeVisible();
  await expect(player.locator("[data-transport-action=play]")).toBeVisible();
});

test("Timeline places the formatted source frame on the shared ruler", async ({ page }) => {
  await page.goto("/components/timeline");
  await expect(page.locator("[data-timeline-demo]")).toHaveAttribute(
    "data-ready", "true", { timeout: 20000 },
  );
  const demo = page.locator("[data-timeline][data-segmented]");
  const ruler = demo.locator("[data-time-ruler]");
  const badge = ruler.locator("[data-slot=waterfall-readout]");
  const wedge = badge.locator("[data-slot=waterfall-wedge]");
  await expect(badge).toHaveText("Frame 940", { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  for (const width of [236, 320, 548]) {
    await demo.evaluate((el, w) => { el.style.width = w + "px"; }, width);
    const clock = demo.locator("[data-timeline-readout]");
    expect(await clock.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    for (const [key, frame, side] of [
      ["End", "960", "right"],
      ["Home", "940", "left"],
    ]) {
      await ruler.press(key);
      await expect(badge).toHaveText("Frame " + frame);
      await expect(wedge).toHaveAttribute("data-side", side);
      await expect(badge).toHaveCSS("font-family", /mono/i);
      await expect(badge).toHaveCSS("background-color", "rgb(35, 170, 255)");
      await expect(wedge).toHaveCSS("stroke", "none");
      const text = badge.locator("span");
      expect(await text.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      const ticks = await ruler.locator("[data-slot=waterfall-tick-label]").allTextContents();
      expect(ticks.length).toBeGreaterThan(0);
      expect(ticks.every((value) => Number.isInteger(Number(value)) && Number(value) >= 940)).toBe(true);
    }
    await demo.getByRole("button", { name: "Lift", exact: true }).click();
    await expect(ruler).toHaveAttribute("aria-valuenow", "950");
    await expect(wedge).toHaveCount(0);
    const bounds = (await ruler.boundingBox())!;
    const cursor = (await demo.locator("[data-waterfall-cursor]").boundingBox())!;
    expect(cursor.x + cursor.width / 2).toBeCloseTo(bounds.x + bounds.width / 2, 0);
    const phase = (await demo.locator("[data-transport-segment=lift]").boundingBox())!;
    expect(cursor.y + cursor.height).toBeCloseTo(phase.y + phase.height, 0);
  }
});

test("floating player reserves only active tools and keeps hints clear of the scrubber", async ({
  page,
  isMobile,
}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-dashboard][data-ready=true]");
  const player = demo.locator("[data-waterfall-player]");
  const controls = demo.locator(".float-player");
  const switchTo = async (name: string) =>
    controls.getByRole("button", { name, exact: true }).click();
  await switchTo("Timeline");
  await expect(player.locator(".wf-toolbar")).toHaveCount(0);
  const insets = await player.evaluate((p) => {
    const box = (s: string) => p.querySelector(s)!.getBoundingClientRect();
    return [
      box(".wf-visualization").top - p.getBoundingClientRect().top,
      box(".wf-lane").top - box("[data-time-ruler]").bottom,
      box(".wf-visualization").bottom - box("[data-user-actions]").bottom,
    ];
  });
  expect(insets).toEqual([0, 8, 8]);
  if (!isMobile) {
    await controls.locator("[data-transport-action=play]").hover();
    const tip = page.locator("[data-uikit-overlay=tooltip]");
    await expect(tip).toBeVisible();
    const rect = (await tip.boundingBox())!;
    const bar = (await controls.locator(".wf-scrubber").boundingBox())!;
    expect(rect.y + rect.height).toBeLessThan(bar.y);
  }
  await switchTo("Curves");
  const taller = player.getByRole("button", { name: "Taller curves" });
  await expect(taller).toBeVisible();
  if (!isMobile) {
    await taller.hover();
    await expect(page.getByRole("tooltip")).toHaveText("Taller curves");
    await taller.click();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("tooltip")).toHaveCount(1);
    await expect(page.getByRole("tooltip")).toHaveText(/(Show|Hide) readings/);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("tooltip")).toHaveCount(0);
  }
  await switchTo("Timeline");
  await expect(player.locator(".wf-toolbar")).toHaveCount(0);
});

test("a timeline resizes its viewport, keeps 32 px rows and leaves playback alone", async ({
  page,
  isMobile,
}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-dashboard][data-ready=true]");
  const player = demo.locator("[data-waterfall-player]");
  const edge = player.getByRole("separator", { name: "Resize Waterfall" });
  const mode = (name: string) => demo.locator(".float-player").getByRole("button", { name, exact: true }).click();
  const ruler = player.locator("[data-time-ruler]:visible");
  const tracks = player.locator(".wf-lane [data-transport-segments]");
  const heights = () => tracks.evaluateAll((list) => list.map((el) => el.clientHeight));
  const time = () => ruler.getAttribute("aria-valuenow");
  await mode("Timeline");
  await player.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const at = await time();
  const full = await player.evaluate((el) => el.offsetHeight);
  await expect(edge).toHaveAttribute("aria-valuemax", String(full));
  await expect(edge).toHaveAttribute("aria-valuenow", String(full));
  const lanes = [32, 32, 32];
  expect(await heights()).toEqual(lanes);

  await edge.press("Home");
  const short = await player.evaluate((el) => el.offsetHeight);
  expect(short).toBeLessThan(full);
  await expect(edge).toHaveAttribute("aria-valuenow", String(short));
  expect(await heights()).toEqual(lanes);
  expect(await time()).toBe(at);
  const y = (await ruler.boundingBox())!.y;
  await player.locator(".wf-window:visible").evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  expect((await ruler.boundingBox())!.y).toBeCloseTo(y, 0);
  await expect(tracks.last()).toBeInViewport();
  await edge.press("End");
  expect(await time()).toBe(at);
  expect(await heights()).toEqual(lanes);
  await expect(edge).toHaveAttribute("aria-valuenow", String(full));
  await edge.press("ArrowDown");
  await expect(edge).toHaveAttribute("aria-valuenow", String(full - 16));
  await mode("Curves");
  await edge.press("ArrowDown");
  const curves = await player.evaluate((el) => el.offsetHeight);
  await mode("Timeline");
  await expect(edge).toHaveAttribute("aria-valuenow", String(full - 16));
  if (!isMobile) {
    await edge.scrollIntoViewIfNeeded();
    const box = (await edge.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 18);
    await page.mouse.up();
    await expect(edge).toHaveAttribute("aria-valuenow", String(full - 34));
    expect(await heights()).toEqual(lanes);
    await edge.dblclick();
    await expect(edge).toHaveAttribute("aria-valuenow", String(full));
  }
  await mode("Curves");
  await expect(edge).toHaveAttribute("aria-valuenow", String(curves));

  const card = page.locator("[data-dyna-topics][data-ready=true]");
  await card.getByRole("button", { name: "Timeline", exact: true }).click();
  const all = card.locator(".wf-lane [data-transport-segments]");
  expect(await all.evaluateAll((rows) => rows.map((r) => r.clientHeight))).toEqual(lanes);
  await expect(card.locator("[data-dyna-preview]")).toHaveCSS("height", "300px");
});

test("log one action per scrub and inspect it across views without replaying it", async ({page, isMobile}) => {
  test.skip(isMobile, "This exercise uses a mouse drag");
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-dashboard][data-ready=true]");
  const controls = demo.locator(".float-player");
  await controls.getByRole("button", { name: "Timeline", exact: true }).click();
  const row = demo.locator("[data-user-actions]");
  await expect(row).toContainText("Use the player");
  const ruler = demo.locator("[data-time-ruler]");
  for (const target of [ruler, controls.locator(".wf-scrubber")]) {
    await target.scrollIntoViewIfNeeded();
    const r = (await target.boundingBox())!;
    await page.mouse.move(r.x + r.width * 0.2, r.y + r.height / 2);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width * 0.62, r.y + r.height / 2, { steps: 12 });
    await page.mouse.up();
  }
  await controls.locator("[data-transport-action=play]").click();
  await controls.getByRole("button", { name: "Curves", exact: true }).click();
  await row.getByRole("button", { name: "User actions", exact: true }).click();
  const history = page.locator("[data-user-action]");
  await expect(history).toHaveCount(3);
  await expect(history.first()).toContainText("Play");
  await expect(history.last()).toContainText("Seek");
  await history.last().click();
  await expect(controls.locator("[data-transport-action=play]")).toBeVisible();
  await row.getByRole("button", { name: "User actions", exact: true }).click();
  await expect(history).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(history).toHaveCount(0);
});

test("a group at zero leaves the history button clear and the final hit target fits", async ({page}) => {
  await page.goto("/components/waterfall");
  const demo = page.locator("[data-dyna-dashboard][data-ready=true]");
  await demo.getByRole("button", { name: "Timeline", exact: true }).click();
  const ruler = demo.locator("[data-time-ruler]");
  for (const key of ["End", "Home", "Home"]) await ruler.press(key);
  await expect(demo.locator(".wf-user-count")).toHaveText("2");
  for (const width of [294, 548]) {
    const gaps = await demo.evaluate(async (root, width) => {
      const player = root.querySelector<HTMLElement>("[data-waterfall-player]")!;
      player.style.width = width + "px";
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const [trigger, first, last] = [...player.querySelectorAll(".wf-user-trigger,.wf-user-mark")].map(el => el.getBoundingClientRect());
      return [first.left - trigger.right, player.getBoundingClientRect().right - last.right];
    }, width);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(0);
  }
});

test("a step of the clock moves the playhead without restyling the rows", async ({ page }) => {
  await page.goto("/components/waterfall");
  const topics = page.locator("[data-dyna-topics]");
  await expect(topics).toHaveAttribute("data-ready", "true", { timeout: 20000 });
  const surface = topics.locator(".wf-surface");
  const ruler = surface.locator("[data-time-ruler]");
  for (const key of ["Home", "ArrowRight", "End"]) {
    await ruler.press(key);
    const { carriers, line, head } = await surface.evaluate((root) => {
      const cursor = root.querySelector("[data-waterfall-cursor]")!;
      const playhead = root.querySelector("[data-slot=waterfall-playhead]")!;
      const middle = (el: Element) => {
        const box = el.getBoundingClientRect();
        return box.left + box.width / 2;
      };
      return {
        // A row that sees either value is restyled whenever it changes.
        carriers: [root, ...root.querySelectorAll("*")]
          .filter((el) => el !== cursor && !playhead.contains(el))
          .filter((el) => {
            const style = getComputedStyle(el);
            return ["--wf-position", "--wf-playhead-x"].some((name) => style.getPropertyValue(name));
          }).length,
        line: middle(cursor),
        head: middle(playhead),
      };
    });
    expect(carriers).toBe(0);
    expect(line).toBeCloseTo(head, 0);
  }
});
