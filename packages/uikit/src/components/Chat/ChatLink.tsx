import { createContext, useContext, type ComponentProps } from "react";
import { ExternalLink, Link2 } from "lucide-react";

export type ChatLinkResolver = (link: {
  href: string;
  kind: "markdown" | "reference" | "resource";
}) => "_blank" | "_self" | (() => void) | undefined;

export const ChatLinkPolicy = createContext<ChatLinkResolver | undefined>(
  undefined,
);

// Call only after the content renderer has validated the destination.
export function ChatLink({
  kind,
  href,
  target,
  rel,
  children,
  onClick,
  ...props
}: ComponentProps<"a"> & {
  href: string;
  kind: Parameters<ChatLinkResolver>[0]["kind"];
}) {
  const resolve = useContext(ChatLinkPolicy);
  const route = resolve?.({ href, kind });
  const destination =
    typeof route === "function" ? undefined : (route ?? target);
  const Icon = destination === "_blank" ? ExternalLink : Link2;
  return (
    <a
      {...props}
      href={href}
      target={destination}
      rel={
        destination === "_blank"
          ? [
              ...new Set([
                ...(rel?.split(/\s+/) ?? []),
                "noopener",
                "noreferrer",
              ]),
            ].join(" ")
          : rel
      }
      onClick={(event) => {
        if (
          typeof route === "function" &&
          !event.defaultPrevented &&
          event.button === 0 &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          event.preventDefault();
          route();
        } else onClick?.(event);
      }}
    >
      {children}
      {kind === "reference" && (
        <Icon
          aria-hidden
          size={13}
          className="ms-1 inline-block align-[-2px] text-uikit-muted"
        />
      )}
    </a>
  );
}
