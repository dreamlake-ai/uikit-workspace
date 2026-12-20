import { Circle, Square } from "lucide-react";
import type { ReactNode } from "react";
import {
  AgyIcon,
  ClaudeIcon,
  CodexIcon,
  DshIcon,
  EmbrIcon,
  type AgentRuntimeIconProps,
} from "@dreamlake/uikit";

const runtimeIcons: Array<{
  name: string;
  Icon: (props: AgentRuntimeIconProps) => ReactNode;
}> = [
  { name: "Embr", Icon: EmbrIcon },
  { name: "Codex", Icon: CodexIcon },
  { name: "agy", Icon: AgyIcon },
  { name: "dsh", Icon: DshIcon },
  { name: "Claude", Icon: ClaudeIcon },
];

const comparisonIcons = [
  { name: "Lucide Circle", Icon: Circle },
  { name: "Lucide Square", Icon: Square },
];

function hashColor(name: string) {
  let hash = 2166136261;
  for (const character of name) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return `hsl(${(hash >>> 0) % 360} 58% 37%)`;
}

function GlyphRow({
  Icon,
  name,
}: {
  Icon: (props: AgentRuntimeIconProps) => ReactNode;
  name: string;
}) {
  return (
    <div className="flex items-center gap-2" aria-label={name}>
      {[16, 20, 24].map((size) => (
        <span
          key={size}
          className="flex h-8 w-8 items-center justify-center rounded border border-uikit-faint bg-uikit-panel"
        >
          <Icon size={size} aria-label={`${name} ${size}px`} />
        </span>
      ))}
    </div>
  );
}

export function AgentRuntimeIconSpec() {
  return (
    <div
      className="grid gap-3 sm:grid-cols-2"
      data-testid="agent-runtime-icon-spec"
    >
      {runtimeIcons.map(({ name, Icon }) => (
        <section
          key={name}
          className="rounded-md border border-uikit-faint bg-uikit-panel p-3 text-uikit-ink"
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="font-mono text-xs font-medium">{name}</span>
            <GlyphRow Icon={Icon} name={name} />
          </div>
          <div
            className="flex items-center gap-2"
            aria-label={`${name} on full-color hash tile`}
          >
            {[16, 20, 24].map((size) => (
              <span
                key={size}
                className="flex h-9 w-9 items-center justify-center rounded-md"
                style={{ backgroundColor: hashColor(`${name}:session:7b5f`) }}
              >
                <Icon
                  size={size}
                  color="white"
                  aria-label={`${name} color tile ${size}px`}
                />
              </span>
            ))}
          </div>
        </section>
      ))}
      <section className="rounded-md border border-uikit-faint bg-uikit-panel p-3 text-uikit-ink sm:col-span-2">
        <div className="mb-2 font-mono text-xs font-medium">
          Lucide weight and density comparison
        </div>
        <div className="flex flex-wrap gap-5">
          {comparisonIcons.map(({ name, Icon }) => (
            <div key={name} className="flex items-center gap-3">
              <span className="w-24 font-mono text-[11px] text-uikit-muted">
                {name}
              </span>
              {[16, 20, 24].map((size) => (
                <span
                  key={size}
                  className="flex h-8 w-8 items-center justify-center"
                >
                  <Icon size={size} strokeWidth={2} />
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
