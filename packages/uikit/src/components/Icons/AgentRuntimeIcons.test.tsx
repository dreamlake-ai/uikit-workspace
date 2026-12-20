import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AgentRuntimeIcon,
  AgyIcon,
  ClaudeIcon,
  CodexIcon,
  DshIcon,
  EmbrIcon,
} from "./AgentRuntimeIcons";

const icons = [
  ["Embr", EmbrIcon],
  ["Codex", CodexIcon],
  ["agy", AgyIcon],
  ["dsh", DshIcon],
  ["Claude", ClaudeIcon],
] as const;

describe("agent runtime icons", () => {
  it("renders distinct, accessible marks on the shared 24px Lucide canvas", () => {
    const paths = new Set<string>();
    for (const [name, Icon] of icons) {
      const markup = renderToStaticMarkup(<Icon size={20} title={name} />);
      expect(markup).toContain('viewBox="0 0 24 24"');
      expect(markup).toContain('width="20"');
      expect(markup).toContain('stroke-width="2"');
      expect(markup).toContain('stroke-linecap="round"');
      expect(markup).toContain('stroke-linejoin="round"');
      expect(markup).toContain('role="img"');
      expect(markup).toContain(`<title>${name}</title>`);
      paths.add(markup);
    }
    expect(paths.size).toBe(icons.length);
  });

  it("supports decorative rendering and the typed runtime selector", () => {
    const decorative = renderToStaticMarkup(<CodexIcon size={16} />);
    expect(decorative).toContain('aria-hidden="true"');
    expect(decorative).toContain('width="16"');
    expect(
      renderToStaticMarkup(<AgentRuntimeIcon runtime="dsh" title="dsh" />),
    ).toContain("<title>dsh</title>");
  });
});
