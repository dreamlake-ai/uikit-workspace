/** Local pointer feedback and the same inset keyboard ring for chat rows and chips. */
export const chatFocusStyle =
  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uikit-accent";

/** All filled Chat rows share the HoverSlider of their nearest surface. */
export const chatHoverItem =
  "uikit-chat-hover-item [&:hover:not([aria-selected=true],[aria-checked=true],[aria-current]:not([aria-current=false]),[data-selected=true])]:bg-transparent!";

export const chatItemStyle =
  chatHoverItem +
  " rounded-md text-start active:bg-uikit-ink-8 disabled:active:bg-transparent " +
  chatFocusStyle;
