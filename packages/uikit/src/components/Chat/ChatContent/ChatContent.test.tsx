// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { ChatContent, type ChatContentProps } from "./index";

function render(text: string, props: Omit<ChatContentProps, "text"> = {}) {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(
    createElement(ChatContent, { text, ...props }),
  );
  return root;
}
afterEach(() => vi.unstubAllGlobals());

// Bracket forms used by the app's shared Memo/Chat fixture. IDs are local examples.
const examples = [
  ":insert[new]",
  ":delete[old]",
  ':replace[old]{with="new"}',
  ":comment[review]",
  ':color[text]{color="blue"}',
  ':highlight[text]{color="yellow"}',
  ":placeholder[fill in]",
  ":memo[known-id]",
  ":note[known-id]",
  ":session[team/aaaaaaaaaaaaaaaaaaaaaaaa]",
  ":tmux[aaaaaaaaaaaaaaaaaaaaaaaa/bbbbbbbbbbbbbbbb/web-ssh]",
  ":artifact[team/artifact-id]",
  ':preview[https://example.com]{title="Preview"}',
  ":asset-reference[asset-id]",
  ":bindr[bindr-id]",
  ":file[files/report.txt]",
  ":dashboard[team/project/folder]",
  ":experiment[team/project/run]",
  ":project[team/project]",
  ":folder[team/project/folder]",
  ":task[team/project/6aa9951250d9de84058e8ebb]",
  ":bundle[team/kit@3#mug-01]",
  ":viewer[library:team/assets#item]",
  ":chatgpt-content-reference[0]",
  ':video[https://example.com/a.mp4]{title="Demo"}',
];
it.each(examples)("recognizes inline and leaf syntax for %s", (text) => {
  for (const [source, form] of [
    [text, "inline"],
    [":" + text, "leaf"],
  ]) {
    const host = vi.fn<NonNullable<ChatContentProps["renderDirective"]>>(
      () => undefined,
    );
    const root = render(source, { mode: "live", renderDirective: host });
    expect(host.mock.calls[0]?.[0]).toMatchObject({ form, source });
    expect(root.querySelectorAll("[data-chat-directive]")).toHaveLength(1);
  }
});
it("renders a saved report, including balanced columns, table, lists and fenced log", () => {
  const content = [
    "# Run report",
    "",
    "See :memo[handoff].",
    "",
    "::artifact[release/report]",
    "",
    "::::row",
    ":::col",
    "- **Result**",
    "- [x] Verified",
    ":::",
    ":::col",
    "| Suite | Tests |",
    "| --- | ---: |",
    "| UI | 18 |",
    ":::",
    "::::",
    "",
    "```log",
    "::artifact[private/hidden]",
    "```",
    "",
    "`:note[literal]`",
  ].join("\n");
  const root = render(content);
  expect(root.querySelector("h1")?.textContent).toBe("Run report");
  expect(root.querySelector("strong")?.textContent).toBe("Result");
  expect(root.querySelector("input")?.disabled).toBe(true);
  expect(root.querySelector("td")?.textContent).toBe("UI");
  expect(
    [...root.querySelectorAll("[data-chat-directive]")].map((e) =>
      e.getAttribute("data-chat-directive"),
    ),
  ).toEqual(["note", "artifact", "row", "col", "col"]);
  expect(root.querySelector("pre code")?.textContent).toContain(
    "::artifact[private/hidden]",
  );
});
it.each([
  ["unknown", "::unknown[x]"],
  ["invalid color", '::highlight[x]{color="url(example)"}'],
  ["broken attributes", '::artifact[team/id]{embed="'],
  ["media protocol", "::video[javascript:example]"],
  ["unknown container", ":::note\n:artifact[nested]\n:::"],
  ["unclosed row", "::::row\n:::col\nfirst"],
  ["unsupported attrs", '::artifact[team/id]{onclick="test"}'],
  ["escaped syntax", "\\:note[example]"],
  ["code", "```\n::file[x]\n```"],
  ["inside link", "[:memo[inline]](https://example.com)"],
])("keeps %s outside the host renderer", (_, source) => {
  const host = vi.fn(() => <button>Open</button>);
  const root = render(source, { mode: "live", renderDirective: host });
  expect(host).not.toHaveBeenCalled();
  expect(root.querySelector("[data-chat-directive]")).toBeNull();
  expect(
    [...root.querySelectorAll("button")].map((button) => button.textContent),
  ).toEqual(source.startsWith("```") ? ["Copy code"] : []);
});
it("calls only a trusted live renderer and lets it keep the safe fallback", () => {
  const host = vi.fn<NonNullable<ChatContentProps["renderDirective"]>>((d) =>
    d.name === "note" ? (
      <button type="button">Open reviewed Memo</button>
    ) : undefined,
  );
  const text = "See :memo[handoff].\n\n::artifact[release/report]";
  expect(
    render(text, { renderDirective: host }).querySelector("button"),
  ).toBeNull();
  expect(host).not.toHaveBeenCalled();
  const live = render(text, { mode: "live", renderDirective: host });
  expect(live.querySelector("button")?.textContent).toBe("Open reviewed Memo");
  expect(
    live.querySelector("[data-chat-directive=artifact]")?.textContent,
  ).toContain("release/report");
  expect(host.mock.calls[0][0]).toMatchObject({
    form: "inline",
    name: "note",
    label: "handoff",
    attributes: {},
    source: ":memo[handoff]",
  });
});
it("leaves saved HTML, images, resources and unsafe link schemes inert", () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const root = render(
    [
      "[Docs](https://example.org/guide) and [local](/sessions/visible).",
      "",
      "![Chart](https://example.org/pixel.png)",
      '<iframe src="https://example.org/private"></iframe>',
      "",
      "[unsupported](javascript:example) [relative](//example.org/path) [credential](https://user:pass@example.org/report)",
      "",
      "::video[https://example.org/test.mp4]",
      "",
      ":tmux[host/server/session]",
    ].join("\n"),
  );
  expect(
    [...root.querySelectorAll("a")].map((e) => e.getAttribute("href")),
  ).toEqual(["https://example.org/guide", "/sessions/visible"]);
  expect(root.querySelector("img,video,iframe,script,button")).toBeNull();
  expect(root.textContent).toContain("Chart");
  expect(fetch).not.toHaveBeenCalled();
});

it("preserves soft newlines inside a chat reply and literal newlines inside code", () => {
  const root = render("First line\nSecond line\n\n```text\nfirst\nsecond\n```");
  expect(root.querySelector("p")?.innerHTML).toMatch(
    /First line<br\s*\/?>\n?Second line/,
  );
  expect(root.querySelector("pre code")?.textContent).toBe("first\nsecond\n");
  expect(root.querySelector("pre br")).toBeNull();
});

it("preserves line breaks when an unknown directive falls back to text", () => {
  const root = render(":::unknown\nfirst\nsecond\n:::");
  expect(root.querySelectorAll("br")).toHaveLength(3);
  expect(root.querySelector("[data-chat-directive],button")).toBeNull();
});

it("decorates plain and inline-code text without entering navigation labels, directives or fenced code", () => {
  const text = vi.fn<NonNullable<ChatContentProps["renderText"]>>(
    (value, _key, context) => (
      <span data-leaf={context.code ? "code" : "text"}>{value}</span>
    ),
  );
  const root = render(
    "Open /tmp/plain.txt and `/tmp/with spaces.txt`. [a /tmp/label](https://example.com)\n\n:note[reference]\n\n```txt\n/tmp/fenced.txt\n```",
    { renderText: text },
  );
  expect(root.querySelector('code [data-leaf="code"]')?.textContent).toBe(
    "/tmp/with spaces.txt",
  );
  expect(root.querySelector("a [data-leaf]")).toBeNull();
  expect(root.querySelector("pre [data-leaf]")).toBeNull();
  expect(root.querySelector("[data-chat-directive] [data-leaf]")).toBeNull();
  expect(text.mock.calls.map(([value]) => value).join("")).not.toContain(
    "/tmp/fenced.txt",
  );
});

it("permits an explicit local file preview renderer but never navigates file URIs by default", () => {
  const source = "[report](file:///workspace/report%20one.txt)";
  expect(render(source).querySelector("a")).toBeNull();
  expect(
    render(source, { renderLink: () => undefined }).querySelector("a"),
  ).toBeNull();
  const link = vi.fn<NonNullable<ChatContentProps["renderLink"]>>(
    (href, label) => (
      <button type="button" data-preview={href}>
        {label}
      </button>
    ),
  );
  const root = render(source, { renderLink: link });
  expect(root.querySelector("button")?.textContent).toBe("report");
  expect(link).toHaveBeenCalledWith(
    "file:///workspace/report%20one.txt",
    "report",
  );
});

it.each([
  "javascript:alert(1)",
  "data:text/html,test",
  "//foreign.test/file",
  "file://foreign/work/file",
  "file:///work/../secret",
  "file:///work/%2e%2e/secret",
  "file:///work/%00secret",
  "file:///work/%ZZbroken",
  "file://localhost/work/file",
])("refuses unsafe href %s before the renderer", (href) => {
  const link = vi.fn(() => <button>Unsafe</button>);
  const root = render(`[file](${href})`, { renderLink: link });
  expect(link).not.toHaveBeenCalled();
  expect(root.querySelector("a,button")).toBeNull();
});

it("keeps untrusted HTML inert with render hooks and preserves ordinary app navigation", () => {
  const link = vi.fn(() => undefined);
  const root = render(
    "<img src=x onerror=alert(1)>\n\n[Memo](/owner/memos/example)",
    { renderText: (text) => text, renderLink: link },
  );
  expect(root.querySelector("img")).toBeNull();
  expect(root.querySelector("a")?.getAttribute("href")).toBe(
    "/owner/memos/example",
  );
  expect(link).toHaveBeenCalledWith("/owner/memos/example", "Memo");
});

it("preserves decorated text and file-link identity across fresh callbacks and updates their behavior", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const open = vi.fn();
  const source = "Read `./result.txt` and [file](file:///work/result.txt).";
  const draw = (owner: string) =>
    root.render(
      <ChatContent
        text={source}
        renderText={(text, _key, context) =>
          context.code ? (
            <button onClick={() => open(owner, text)}>{text}</button>
          ) : (
            text
          )
        }
        renderLink={(href, children) => (
          <button onClick={() => open(owner, href)}>{children}</button>
        )}
      />,
    );
  try {
    await act(async () => draw("first"));
    const before = [...host.querySelectorAll("button")];
    expect(before).toHaveLength(2);
    before[0].focus();
    await act(async () => draw("current"));
    const after = [...host.querySelectorAll("button")];
    expect(after[0]).toBe(before[0]);
    expect(after[1]).toBe(before[1]);
    expect(document.activeElement).toBe(before[0]);
    await act(async () => {
      before[0].click();
      before[1].click();
    });
    expect(open.mock.calls).toEqual([
      ["current", "./result.txt"],
      ["current", "file:///work/result.txt"],
    ]);
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
