import type { ReactNode, SVGProps } from "react";

export type AgentRuntimeIconProps = Omit<
  SVGProps<SVGSVGElement>,
  "width" | "height"
> & {
  size?: number;
  title?: string;
};

function IconFrame({
  size = 24,
  title,
  children,
  ...props
}: AgentRuntimeIconProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden={title ? undefined : true}
      aria-label={title}
      role={title ? "img" : undefined}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/** Embr's folded profile: one curved line and two eyes. */
export function EmbrIcon(props: AgentRuntimeIconProps) {
  return (
    <IconFrame {...props}>
      <g transform="translate(2.5 2) scale(.22)">
        <path
          strokeWidth={9.1}
          d="M28 8 C41 0 59 2 57 15 C56 22 48 22 47 16 C46 11 51 8 56 11 C62 16 60 31 55 41 C49 53 38 61 34 72 C31 80 36 84 44 82 C52 80 59 73 63 66"
        />
        <circle cx="29" cy="42" r="4.5" fill="currentColor" stroke="none" />
        <circle cx="77" cy="40" r="4.5" fill="currentColor" stroke="none" />
      </g>
    </IconFrame>
  );
}

/** A small code-bracket mark for the Codex runtime. */
export function CodexIcon(props: AgentRuntimeIconProps) {
  return (
    <IconFrame {...props}>
      <path d="m8 5.5-4.5 6.5L8 18.5" />
      <path d="m16 5.5 4.5 6.5-4.5 6.5" />
      <path d="m13.5 5.5-3 13" />
    </IconFrame>
  );
}

/** A branching route mark; the codebase identifies this runtime by the literal `agy` token. */
export function AgyIcon(props: AgentRuntimeIconProps) {
  return (
    <IconFrame {...props}>
      <path d="M6 7v10" />
      <path d="M6 12h8a4 4 0 0 1 4 4v1" />
      <circle cx="6" cy="5" r="2" />
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="19" r="2" />
    </IconFrame>
  );
}

/** A hosted session window for the literal `dsh` runtime/source identifier. */
export function DshIcon(props: AgentRuntimeIconProps) {
  return (
    <IconFrame {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <path d="M3.5 8.5h17" />
      <path d="m8 12 2 1.5L8 15" />
      <path d="M12 15h4" />
    </IconFrame>
  );
}

/** A simple four-ray mark for Claude. */
export function ClaudeIcon(props: AgentRuntimeIconProps) {
  return (
    <IconFrame {...props}>
      <path d="M12 3.5c.6 5 1.5 5.9 8.5 8.5-7 2.6-7.9 3.5-8.5 8.5-.6-5-1.5-5.9-8.5-8.5 7-2.6 7.9-3.5 8.5-8.5Z" />
    </IconFrame>
  );
}

export type AgentRuntimeIconName = "embr" | "codex" | "agy" | "dsh" | "claude";

const ICONS = {
  embr: EmbrIcon,
  codex: CodexIcon,
  agy: AgyIcon,
  dsh: DshIcon,
  claude: ClaudeIcon,
} satisfies Record<
  AgentRuntimeIconName,
  (props: AgentRuntimeIconProps) => ReactNode
>;

/** Shared selector for code-backed runtime names; unknown names are left to the caller. */
export function AgentRuntimeIcon({
  runtime,
  ...props
}: AgentRuntimeIconProps & { runtime: AgentRuntimeIconName }) {
  const Icon = ICONS[runtime];
  return <Icon {...props} />;
}
