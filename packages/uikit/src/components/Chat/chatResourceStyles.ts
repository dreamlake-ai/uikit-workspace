/** Shared slots for React resources and host-rendered document references.
 * Apply `root` only to standalone rows; references inside prose stay inline.
 */
export const chatResourceStyles = {
  root: "uikit-chat-resource-row",
  link: "uikit-chat-resource-link",
  icon: "uikit-chat-resource-icon",
  content: "uikit-chat-resource-content",
  title: "uikit-chat-resource-title",
  meta: "uikit-chat-resource-meta",
  actions: "uikit-chat-resource-actions",
  action: "uikit-chat-resource-action",
} as const;
