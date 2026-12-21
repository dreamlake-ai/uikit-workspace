import { createContext, useContext, useState, type ReactNode } from "react";
import { ChatLink } from "../ChatLink";
import { chatResourceHref } from "../chatResourceHref";
import Markdown, { defaultUrlTransform, type Components } from "react-markdown";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import { dreamlakeDirectives, type ChatContentDirective } from "./directives";

function CodeFrame({
  source,
  children,
}: {
  source: string;
  children: ReactNode;
}) {
  const [receipt, setReceipt] = useState<{ source: string; ok: boolean }>();
  async function copy() {
    try {
      await navigator.clipboard.writeText(source);
      setReceipt({ source, ok: true });
    } catch {
      setReceipt({ source, ok: false });
    }
  }
  return (
    <div className="min-w-0 rounded-md bg-uikit-ink-5">
      <div className="flex justify-end px-2 pt-1">
        <button
          type="button"
          className="rounded px-1 text-uikit-11 text-uikit-muted hover:text-uikit-ink focus-visible:outline-2"
          onClick={() => void copy()}
        >
          Copy code
        </button>
      </div>
      <pre className="m-0 max-w-full overflow-auto p-2">{children}</pre>
      <span className="sr-only" role="status">
        {receipt?.source === source
          ? receipt.ok
            ? "Code copied"
            : "Could not copy code"
          : ""}
      </span>
    </div>
  );
}

export interface ChatContentProps {
  text: string;
  /** Authorized destinations keyed by the exact directive, including attributes. */
  references?: Readonly<Record<string, { title: string; href: string }>>;
  mode?: "read-only" | "live";
  /** Trusted text decoration; not called inside links, fenced code or directives. */
  renderText?: (
    text: string,
    key: string,
    context: { code: boolean },
  ) => ReactNode;
  /** Trusted React link replacement. Receives only safe navigation hrefs or local
   * file URIs; undefined retains safe navigation (file URIs remain inert).
   * Host identity/authorization must be supplied separately by the caller. */
  renderLink?: (href: string, children: ReactNode) => ReactNode;
  /** Called only in live mode. Return undefined to keep the built-in display. */
  renderDirective?: (
    directive: ChatContentDirective,
    children: ReactNode,
  ) => ReactNode;
}

function safeLink(value: string): string {
  if (!value || /[\\\s\u0000-\u001f]/.test(value) || value.startsWith("//"))
    return "";
  if (/^[a-z][a-z\d+.\-]*:/i.test(value) && !/^(https?:|mailto:)/i.test(value))
    return "";
  if (/^https?:/i.test(value)) {
    try {
      const url = new URL(value);
      if (url.username || url.password) return "";
    } catch {
      return "";
    }
  }
  return defaultUrlTransform(value);
}

/** A file URI is never a navigation target. A trusted renderer may turn it
 * into an explicitly authorized local preview button. Remote hosts are refused. */
function localFileHref(value: string): boolean {
  if (!/^file:\/\/\//i.test(value) || /[\\\s\u0000-\u001f]/.test(value))
    return false;
  try {
    const url = new URL(value);
    const path = decodeURIComponent(value.slice(7));
    return (
      !url.host &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      path.startsWith("/") &&
      !/[\\\u0000-\u001f]/.test(path) &&
      !path.split("/").includes("..")
    );
  } catch {
    return false;
  }
}

type ContentNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: ContentNode[];
};

/** Decorate leaf text after Markdown parsing. Link labels and fenced code stay
 * atomic, so a host file renderer cannot create nested buttons/links. */
function textLeaves(found: Map<string, { text: string; code: boolean }>) {
  return () => (tree: ContentNode) => {
    function visit(node: ContentNode, code = false) {
      if (
        node.tagName === "a" ||
        node.tagName === "pre" ||
        node.properties?.["data-chat-directive-key"] != null
      )
        return;
      node.children = node.children?.map((child) => {
        if (child.type !== "text") {
          visit(child, code || node.tagName === "code");
          return child;
        }
        const key = String(found.size);
        found.set(key, {
          text: child.value ?? "",
          code: code || node.tagName === "code",
        });
        return {
          type: "element",
          tagName: "span",
          properties: { "data-chat-text-key": key },
          children: [child],
        };
      });
    }
    visit(tree);
  };
}

function showDirective(
  directive: ChatContentDirective,
  children: ReactNode,
  references: ChatContentProps["references"],
) {
  const { name, form, label, attributes } = directive;
  if (form === "container") {
    if (name === "row" || name === "grid")
      return (
        <div
          data-chat-directive={name}
          className="grid min-w-0 gap-3 sm:[grid-template-columns:repeat(var(--chat-columns),minmax(0,1fr))]"
          style={
            { "--chat-columns": attributes.columns ?? 2 } as React.CSSProperties
          }
        >
          {children}
        </div>
      );
    return (
      <div data-chat-directive={name} className="min-w-0">
        {children}
      </div>
    );
  }
  let content: ReactNode;
  switch (name) {
    case "insert":
      content = <ins>{label}</ins>;
      break;
    case "delete":
      content = <del>{label}</del>;
      break;
    case "replace":
      content = (
        <>
          <del>{label}</del> <ins>{attributes.with}</ins>
        </>
      );
      break;
    case "highlight":
      content = <mark>{label}</mark>;
      break;
    case "color":
      content = <span style={{ color: attributes.color }}>{label}</span>;
      break;
    case "comment":
    case "placeholder":
      content = label;
      break;
    default: {
      const target =
        references && Object.hasOwn(references, directive.source)
          ? references[directive.source]
          : undefined;
      const href = chatResourceHref(target?.href);
      const chip =
        "box-decoration-clone rounded-[4px] border-0 bg-[color-mix(in_srgb,var(--ink)_4%,transparent)] px-[5px] py-[2px] align-baseline font-uikit-ui text-uikit-11 font-normal leading-4 text-uikit-ink [overflow-wrap:anywhere]";
      const tag = (
        <span className="relative -top-[.036em] mr-1 font-uikit-mono text-[10px] text-uikit-muted">
          {name === "note" ? "memo" : name}
        </span>
      );
      content =
        href && target?.title.trim() ? (
          <ChatLink
            kind="reference"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={
              chip +
              " inline-block max-w-full no-underline! hover:bg-uikit-ink-10 focus-visible:outline-2 focus-visible:outline-uikit-accent"
            }
          >
            {tag}
            {target.title}
          </ChatLink>
        ) : (
          <span className={chip}>
            {tag}
            {label}
          </span>
        );
    }
  }
  return form === "inline" ? (
    <span data-chat-directive={name}>{content}</span>
  ) : (
    <div data-chat-directive={name}>{content}</div>
  );
}

type RenderingContext = Pick<
  ChatContentProps,
  "mode" | "references" | "renderDirective" | "renderText" | "renderLink"
> & {
  found: Map<string, ChatContentDirective>;
  textNodes: Map<string, { text: string; code: boolean }>;
};
const ContentRendering = createContext<RenderingContext>({
  found: new Map(),
  textNodes: new Map(),
});
const ContentSpan: Components["span"] = ({ children, node }) => {
  const { found, textNodes, renderText, mode, renderDirective, references } =
    useContext(ContentRendering);
  const textKey = node?.properties["data-chat-text-key"];
  const leaf = typeof textKey === "string" ? textNodes.get(textKey) : undefined;
  if (leaf && renderText)
    return <>{renderText(leaf.text, textKey as string, { code: leaf.code })}</>;
  const key = node?.properties["data-chat-directive-key"];
  const directive = typeof key === "string" ? found.get(key) : undefined;
  if (!directive) return <span>{children}</span>;
  const replacement =
    mode === "live" ? renderDirective?.(directive, children) : undefined;
  return replacement === undefined
    ? showDirective(directive, children, references)
    : replacement;
};

const contentComponents: Components = {
  span: ContentSpan,
  div: ContentSpan,
  img: ({ alt }) => <span>{alt || "Image"}</span>,
  a: ({ href, children }) => {
    const { renderLink } = useContext(ContentRendering);
    const replacement = href ? renderLink?.(href, children) : undefined;
    if (replacement !== undefined) return <>{replacement}</>;
    const safe = href ? safeLink(href) : "";
    return safe ? (
      <ChatLink kind="markdown" href={safe} rel="noreferrer">
        {children}
      </ChatLink>
    ) : (
      <span>{children}</span>
    );
  },
  pre: ({ node, children }) => {
    const code = node?.children[0];
    const value =
      code?.type === "element" && code.tagName === "code"
        ? code.children
            .map((child) => (child.type === "text" ? child.value : ""))
            .join("")
        : undefined;
    return value !== undefined ? (
      <CodeFrame source={value}>{children}</CodeFrame>
    ) : (
      <pre>{children}</pre>
    );
  },
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
};

/** Render Markdown and DreamLake references. The default view makes no resource requests. */
export function ChatContent({
  text,
  mode = "read-only",
  references,
  renderDirective,
  renderText,
  renderLink,
}: ChatContentProps) {
  const found = new Map<string, ChatContentDirective>();
  const textNodes = new Map<string, { text: string; code: boolean }>();
  return (
    <ContentRendering.Provider
      value={{
        found,
        textNodes,
        renderText,
        renderLink,
        mode,
        renderDirective,
        references,
      }}
    >
      <div
        data-chat-markdown=""
        className="min-w-0 space-y-2 break-words [&_p]:my-0 [&_p+p]:mt-2 [&_p]:whitespace-pre-wrap [&_code]:font-uikit-mono [&_code]:text-[.92em] [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-uikit-ink-5 [&_:not(pre)>code]:px-1 text-uikit-text [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_h1]:text-xl [&_h2]:text-lg [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:p-2 [&_td]:border [&_td]:px-2 [&_th]:border [&_th]:px-2"
      >
        <Markdown
          remarkPlugins={[
            remarkGfm,
            remarkDirective,
            dreamlakeDirectives(text, found),
          ]}
          rehypePlugins={renderText ? [textLeaves(textNodes)] : []}
          urlTransform={(value, key) =>
            key === "href" && renderLink && localFileHref(value)
              ? value
              : safeLink(value)
          }
          components={contentComponents}
        >
          {text}
        </Markdown>
      </div>
    </ContentRendering.Provider>
  );
}
