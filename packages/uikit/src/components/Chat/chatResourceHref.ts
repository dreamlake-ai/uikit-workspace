/** Keep native links for web and app routes. Preserve a relative href so the host's route still resolves it. */
export function chatResourceHref(href: string | undefined): string | undefined {
  if (!href) return;
  const value = href.trim();
  if (!value || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value))
    return;
  try {
    const url = new URL(value, "https://example.invalid/");
    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    )
      return value;
  } catch {
    return;
  }
}
