// @vitest-environment jsdom
import { expect, it } from "vitest";
import { revealDocumentTab } from "./useDocumentTabScroll";

it("reveals a tab inside the right gutter before its sticky close control overlaps the label", () => {
  const strip = document.createElement("div");
  const item = document.createElement("div");
  strip.style.scrollPaddingLeft = "8px";
  strip.style.scrollPaddingRight = "8px";
  strip.append(item);
  document.body.append(strip);
  strip.getBoundingClientRect = () => new DOMRect(0, 0, 200, 30);
  item.getBoundingClientRect = () =>
    new DOMRect(54 - strip.scrollLeft, 0, 144, 30);
  revealDocumentTab(strip, item);
  expect(strip.scrollLeft).toBe(6);
  expect(item.getBoundingClientRect().right).toBe(192);
  expect(item.style.position).toBe("");
  strip.remove();
});

it.each([0, 8])(
  "preserves a %ipx left gutter when revealing an earlier tab",
  (left) => {
    const strip = document.createElement("div");
    const item = document.createElement("div");
    strip.style.scrollPaddingLeft = `${left}px`;
    strip.style.scrollPaddingRight = "8px";
    strip.scrollLeft = 20;
    strip.append(item);
    document.body.append(strip);
    strip.getBoundingClientRect = () => new DOMRect(0, 0, 200, 30);
    item.getBoundingClientRect = () =>
      new DOMRect(18 - strip.scrollLeft, 0, 144, 30);
    revealDocumentTab(strip, item);
    expect(item.getBoundingClientRect().left).toBe(left);
    strip.remove();
  },
);

it.each(["relative", "sticky"])("does not mutate an unscrolled %s tab to measure it", (position) => {
  const strip = document.createElement("div"), item = document.createElement("div");
  strip.append(item);
  document.body.append(strip);
  item.style.position = position;
  strip.getBoundingClientRect = () => new DOMRect(0, 0, 200, 30);
  item.getBoundingClientRect = () => new DOMRect(8, 0, 144, 30);
  const observer = new MutationObserver(() => {});
  observer.observe(item, { attributes: true });
  revealDocumentTab(strip, item);
  expect(observer.takeRecords()).toEqual([]);
  observer.disconnect();
  strip.remove();
});

it("still reveals the natural position of a scrolled sticky tab", () => {
  const strip = document.createElement("div"), item = document.createElement("div");
  strip.append(item);
  document.body.append(strip);
  item.style.position = "sticky";
  strip.style.scrollPaddingLeft = "8px";
  strip.scrollLeft = 80;
  strip.getBoundingClientRect = () => new DOMRect(0, 0, 200, 30);
  item.getBoundingClientRect = () => new DOMRect(item.style.position === "static" ? 8 - strip.scrollLeft : 8, 0, 144, 30);
  revealDocumentTab(strip, item);
  expect(strip.scrollLeft).toBe(0);
  expect(item.style.position).toBe("sticky");
  strip.remove();
});
