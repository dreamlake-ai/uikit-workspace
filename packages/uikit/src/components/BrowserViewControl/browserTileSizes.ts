/** Negative values keep size preferences distinct from legacy column-count URLs. */
export const BROWSER_TILE_SIZES = [
  { value: -1, label: 'S', name: 'Small', width: 120 },
  { value: -2, label: 'M', name: 'Medium', width: 180 },
  { value: -3, label: 'L', name: 'Large', width: 260 },
  { value: -4, label: 'XL', name: 'Extra large', width: 360 },
] as const

export function browserTileChoice(value: number): number {
  if (value === 1 || BROWSER_TILE_SIZES.some((size) => size.value === value)) return value
  // Old automatic grids become medium; old fixed grids retain roughly their density.
  if (value === 2) return -4
  if (value === 3) return -3
  if (value >= 5) return -1
  return -2
}

export function browserTileColumns(choice: number, width: number): number {
  if (choice === 1) return 1
  const size = BROWSER_TILE_SIZES.find((size) => size.value === browserTileChoice(choice))!
  // Tile presentation remains active even when the panel fits one preview.
  return Math.max(1, Math.min(12, Math.floor(Math.max(0, width - 36) / size.width)))
}
