/** A recognized DreamLake directive in viewer-readable Markdown. */
export interface ChatContentDirective {
  form: "inline" | "leaf" | "container";
  name: string;
  label: string;
  attributes: Readonly<Record<string, string>>;
  /** Exact Markdown for a host that has its own authorized resource renderer. */
  source: string;
}

// Shared product vocabulary from DreamLake's Memo/Chat tag registry.
// Restrict attributes at the presentation boundary. The host resolves IDs.
const leafAttributes: Record<string, readonly string[]> = {
  insert: ["user", "reason", "comment"],
  delete: ["user", "reason", "comment"],
  replace: ["with", "user", "reason", "comment"],
  comment: ["user"],
  color: ["color"],
  highlight: ["color", "user", "comment"],
  placeholder: [],
  note: ["fragment"],
  session: [],
  tmux: [],
  file: [],
  video: ["title", "width", "height"],
  artifact: [
    "fragment",
    "embed",
    "inline",
    "width",
    "height",
    "zoom",
    "border",
  ],
  preview: ["title", "embed", "inline", "width", "height", "zoom", "border"],
  bindr: [],
  "asset-reference": ["caption"],
  "chatgpt-content-reference": [],
  dashboard: [],
  experiment: [],
  project: [],
  folder: [],
  task: [],
  bundle: [],
  viewer: ["embed", "height"],
};
const containerAttributes: Record<string, readonly string[]> = {
  row: [],
  col: [],
  grid: ["columns"],
  tabs: [],
};
const names: Record<string, ChatContentDirective["form"]> = {
  textDirective: "inline",
  leafDirective: "leaf",
  containerDirective: "container",
};

type Node = {
  type: string;
  name?: string;
  value?: string;
  attributes?: Record<string, string | null>;
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: Node[];
  data?: Record<string, unknown>;
};

function labelText(node: Node): string {
  return node.value ?? (node.children ?? []).map(labelText).join("");
}

function safeMedia(value: string, local: boolean) {
  if (
    local &&
    /^files\/[\w./ -]+$/.test(value) &&
    !value.split("/").includes("..")
  )
    return true;
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function validLabel(name: string, label: string) {
  if (!label || /[\u0000-\u001f\u007f]/.test(label)) return false;
  if (name === "preview" || name === "video")
    return safeMedia(label, name === "video");
  if (
    [
      "insert",
      "delete",
      "replace",
      "comment",
      "color",
      "highlight",
      "placeholder",
    ].includes(name)
  )
    return true;
  if (name === "file")
    return (
      !label.startsWith("/") &&
      !label.includes("\\") &&
      !label.split("/").includes("..")
    );
  return (
    !/[<>\\\s]/.test(label) &&
    !label.split("/").some((part) => part === ".." || part === ".")
  );
}

function readDirective(
  node: Node,
  source: string,
  parent?: string,
): ChatContentDirective | undefined {
  const form = names[node.type];
  const name = node.name === "memo" ? "note" : node.name;
  if (!name || !form) return;
  const vocabulary =
    form === "container" ? containerAttributes : leafAttributes;
  if (!Object.hasOwn(vocabulary, name)) return;
  const attributes: Record<string, string> = {};
  for (const [key, value] of Object.entries(node.attributes ?? {})) {
    if (!vocabulary[name].includes(key) || typeof value !== "string") return;
    if (key === "color" && !/^(?:[a-z]{1,24}|#[0-9a-f]{3,8})$/i.test(value))
      return;
    if (key === "columns" && !/^[1-6]$/.test(value)) return;
    attributes[key] = value;
  }
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) return;
  const raw = source.slice(start, end);
  if (form === "container") {
    const lines = raw.split(/\r?\n/);
    const fence = /^(:{3,})/.exec(lines[0])?.[1];
    if (!fence || lines.length < 3 || lines.at(-1)?.trim() !== fence) return;
    if (name === "col" && parent !== "row" && parent !== "grid") return;
    if (
      (name === "row" || name === "grid") &&
      (parent === "row" || parent === "grid")
    )
      return;
    return { name, form, attributes, label: "", source: raw };
  }
  // A broken attribute suffix must stay visible as text, not open a shorter valid reference.
  if (source[end] === "{" || !raw.includes("[")) return;
  const label = labelText(node);
  if (!validLabel(name, label)) return;
  return { name, form, label, attributes, source: raw };
}

function textLines(value: string): Node[] {
  return value.split("\n").flatMap((line, index) => {
    const text = { type: "text", value: line };
    return index ? [{ type: "break" }, text] : [text];
  });
}

/** Convert only recognized nodes. Code, escapes and link ancestry come from the Markdown parser. */
export function dreamlakeDirectives(
  source: string,
  found: Map<string, ChatContentDirective>,
) {
  return () => (tree: Node) => {
    function visit(parent: Node, insideLink: boolean, container?: string) {
      if (!parent.children) return;
      parent.children = parent.children.flatMap((node): Node | Node[] => {
        if (node.type === "text" && node.value?.includes("\n")) {
          // The chat composer preserves a soft newline inside a reply. Code
          // and block boundaries have their own Markdown nodes.
          return textLines(node.value);
        }
        if (!Object.hasOwn(names, node.type)) {
          visit(
            node,
            insideLink || node.type === "link" || node.type === "linkReference",
            container,
          );
          return node;
        }
        const directive = !insideLink && readDirective(node, source, container);
        const start = node.position!.start.offset!;
        const end = node.position!.end.offset!;
        if (!directive) return textLines(source.slice(start, end));
        const key = String(start);
        found.set(key, directive);
        node.data = {
          hName: directive.form === "inline" ? "span" : "div",
          hProperties: { "data-chat-directive-key": key },
        };
        // A resource label is data. Its nested Markdown must never create another active resource.
        if (directive.form === "container") visit(node, false, directive.name);
        else node.children = [{ type: "text", value: directive.label }];
        return node;
      });
    }
    visit(tree, false);
  };
}
