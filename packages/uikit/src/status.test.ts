import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

/** The status, identity and series tokens on the surfaces where they are used, in both themes. */
type Rgb = [number, number, number]
const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const read = (start: string) => {
  const from = css.indexOf(start)
  expect(from, start).toBeGreaterThan(-1)
  const block = css.slice(css.indexOf('{', from) + 1, css.indexOf('\n}', from))
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.replace(/\s+/g, ' ').trim()]))
}
const root = read(':root')
const themes = {
  light: { ...root, ...read('html[data-theme="light"]') },
  dark: { ...root, ...read('html[data-theme="dark"]') },
}

const mix = (a: Rgb, share: number, b: Rgb) => a.map((v, i) => v * share + b[i]! * (1 - share)) as Rgb
function color(value: string, tokens: Record<string, string>): Rgb {
  const name = /^var\((--[\w-]+)\)$/.exec(value)?.[1]
  if (name) return color(tokens[name]!, tokens)
  const mixed = /^color-mix\(in srgb, (var\([^)]+\))(?: (\d+)%)?, (var\([^)]+\))\)$/.exec(value)
  if (mixed) return mix(color(mixed[1]!, tokens), Number(mixed[2] ?? 50) / 100, color(mixed[3]!, tokens))
  const hex = /^#([0-9a-f]{6})$/i.exec(value)?.[1]
  if (!hex) throw new Error(`Cannot read ${value}`)
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
}
const light = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: Rgb, b: Rgb) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

for (const [theme, tokens] of Object.entries(themes)) {
  const of = (name: string) => color(`var(--${name})`, tokens)
  const card = of('panel-bg')
  const states = ['working', 'blocked', 'failed'] as const

  it(`${theme}: marks have 3:1 on the canvas, on a card and on the tint of their state`, () => {
    for (const name of ['status-waiting', 'status-done', ...states.map((s) => `status-${s}`), ...[1, 2, 3, 4].flatMap((n) => [`identity-${n}`, `series-${n}`])])
      for (const surface of ['canvas-bg', 'panel-bg', 'bg'])
        expect(contrast(of(name), of(surface)), `${name} on ${surface}`).toBeGreaterThanOrEqual(3)
    for (const s of states) expect(contrast(of(`status-${s}`), mix(card, 0.95, of(`status-${s}`))), s).toBeGreaterThanOrEqual(3)
    expect(contrast(of('status-wire'), of('canvas-bg'))).toBeGreaterThanOrEqual(3)
  })

  it(`${theme}: words have 4.5:1 on a card, on a tint and on a bar`, () => {
    for (const s of states) {
      const tint = mix(card, 0.95, of(`status-${s}`))
      expect(contrast(of('ink'), tint), s).toBeGreaterThanOrEqual(4.5)
      // Quiet words on a tint are a step darker than on a plain card: muted alone has 4.4:1 in dark.
      expect(contrast(mix(of('uikit-muted'), 0.8, of('ink')), tint), `quiet on ${s}`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(of('status-on'), of(`status-${s}`)), `label on the bar of ${s}`).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(of('status-failed'), card)).toBeGreaterThanOrEqual(4.5)
    // The fill of a finished bar, as in Waterfall/utils.ts. Its outline is a mark.
    expect(contrast(of('ink'), mix(of('status-waiting'), 0.26, of('bg')))).toBeGreaterThanOrEqual(4.5)
  })
}
