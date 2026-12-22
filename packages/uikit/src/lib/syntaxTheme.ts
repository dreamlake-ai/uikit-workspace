/** Codex web's published syntax roles, inspected 2026-12-22.
 * Source: https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/cb3e1d9c6092.css
 * Rules: https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/861ac082451c.css
 * Keep the palette independent of Markdown headings and editor chrome.
 */
export const syntaxPalette = {
  comment: ['#4f4f4f', '#b9b9b9'],
  keyword: ['#ab4f7a', '#f8a6c8'],
  literal: ['#ac4f23', '#f1a275'],
  string: ['#3a843f', '#83d197'],
  variable: ['#643cae', '#b897f4'],
  attribute: ['#b8802b', '#f9dc78'],
  name: ['#1f4e94', '#63a8f8'],
  error: ['#ba2623', '#ff8583'],
} as const

type SyntaxRole = keyof typeof syntaxPalette
const groups: Record<SyntaxRole, readonly string[]> = {
  comment: ['comment', 'quote'],
  keyword: ['doctag', 'keyword', 'formula', 'operator'],
  literal: ['built_in', 'literal', 'number'],
  string: ['string', 'regexp', 'addition', 'meta-string'],
  variable: ['variable', 'template-variable', 'type', 'title', 'selector-class', 'selector-pseudo'],
  attribute: ['attr', 'attribute', 'section', 'selector-attr'],
  name: ['name', 'selector-tag', 'symbol', 'bullet', 'link', 'meta', 'selector-id'],
  error: ['deletion'],
}

/** Scope Highlight.js markup to a host without changing its font or surface. */
export function syntaxHighlightCss(scope: string): string {
  const rules = Object.entries(groups).map(([role, names]) => {
    const [light, dark] = syntaxPalette[role as SyntaxRole]
    const selectors = names.map((name) => `${scope} .hljs-${name}`)
    if (role === 'literal') selectors.push(`${scope} .hljs-class .hljs-title`)
    return `${selectors.join(',')}{color:light-dark(${light},${dark})}`
  })
  // Source-mapped editors flatten nested spans. An explicit resolved role keeps
  // the child's color from being replaced by a parent's later CSS rule.
  for (const [role, [light, dark]] of Object.entries(syntaxPalette)) {
    rules.push(`${scope} .uikit-syntax-${role}{color:light-dark(${light},${dark})}`)
  }
  rules.push(
    `${scope} .hljs-comment,${scope} .hljs-quote,${scope} .hljs-emphasis{font-style:italic}`,
    `${scope} .hljs-strong{font-weight:700}`,
    `${scope} .hljs-link{text-decoration:underline}`
  )
  return rules.join('\n')
}

/** Preserve CSS inheritance when converting nested tokens into source offsets. */
export function syntaxTokenClasses(ancestors: readonly (readonly string[])[]): string {
  let role: SyntaxRole | undefined
  let insideClass = false
  for (const classes of ancestors) {
    for (const [candidate, names] of Object.entries(groups)) {
      if (names.some((name) => classes.includes(`hljs-${name}`))) role = candidate as SyntaxRole
    }
    if (insideClass && classes.includes('hljs-title')) role = 'literal'
    insideClass ||= classes.includes('hljs-class')
  }
  return [...ancestors.flat(), ...(role ? [`uikit-syntax-${role}`] : [])].join(' ')
}
