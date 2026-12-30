// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { TreeView, useTreeState, type TreeDataItem } from ".";

const rows: TreeDataItem[] = [
  { id: "model", parentId: null, label: "model", isCollapsible: true },
  { id: "arm", parentId: "model", label: "arm.xml" },
  { id: "empty", parentId: null, label: "empty", isCollapsible: true },
];
let root: ReturnType<typeof createRoot> | null = null;
let container: HTMLDivElement;
const select = vi.fn();

function Tree(props: { chevronPosition?: "leading" | "trailing" }) {
  const tree = useTreeState({ data: rows });
  return (
    <TreeView
      data={tree.visibleData}
      expandedItems={tree.expandedItems}
      onToggleItem={tree.toggleItem}
      hasDescendants={tree.hasDescendants}
      getIcon={() => <i data-icon="" />}
      isSelectable
      onSelectionChange={select}
      {...props}
    />
  );
}
function render(element: React.ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root!.render(element));
}
const row = (label: string) =>
  [...container.querySelectorAll<HTMLElement>("[data-tree-row]")].find((el) =>
    el.textContent?.includes(label),
  );
const chevron = (label: string) =>
  row(label)!.querySelector<HTMLButtonElement>("button")!;
const follows = (a: Element, b: Element) =>
  !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
const press = (el: Element, key: string) =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  select.mockReset();
});

it("puts the chevron after the label by default, also on an empty group", () => {
  render(<Tree />);
  for (const label of ["model", "empty"]) {
    const text = [...row(label)!.querySelectorAll("span")].find(
      (el) => el.textContent === label,
    )!;
    expect(follows(text, chevron(label))).toBe(true);
    expect(chevron(label).getAttribute("aria-label")).toBe(label);
  }
  expect(row("arm.xml")!.querySelector("button")).toBeNull();
});

it("toggles by pointer and arrow keys without selecting the row", () => {
  render(<Tree />);
  expect(chevron("model").getAttribute("aria-expanded")).toBe("true");
  act(() => chevron("model").click());
  expect(row("arm.xml")).toBeUndefined();
  press(chevron("model"), "ArrowRight");
  expect(row("arm.xml")).toBeDefined();
  press(chevron("model"), "ArrowLeft");
  expect(chevron("model").getAttribute("aria-expanded")).toBe("false");
  expect(select).not.toHaveBeenCalled();
  act(() => row("model")!.click());
  expect(select).toHaveBeenCalledTimes(1);
});

it("keeps the leading position available", () => {
  render(<Tree chevronPosition="leading" />);
  const icon = row("model")!.querySelector("[data-icon]")!;
  expect(follows(chevron("model"), icon)).toBe(true);
});
