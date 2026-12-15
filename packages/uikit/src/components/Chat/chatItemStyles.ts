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

/** Leave room around the label and chevron without indenting the message text. */
export const chatDisclosureStyle =
  "flex min-h-7 w-fit min-w-0 max-w-full -ms-2 items-center gap-1.5 px-2 py-1 text-uikit-12 leading-[18px] pointer-coarse:min-h-9";
