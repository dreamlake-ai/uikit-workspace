import type { TreeDataItem } from '../TreeView/types'
import type { TreeSearchOptions } from '../TreeView/hooks'
import {
  signalScales,
  type SignalRange,
  type WaterfallGroup,
  type WaterfallSignal,
} from './signals'

type Branch = TreeDataItem & {
  kind: 'group'
  group: WaterfallGroup
  count: number
  matched?: number
  scaleKey: string
  range?: SignalRange
  unit?: string
}
type Channel = TreeDataItem & {
  kind: 'signal' | 'axis'
  row: WaterfallSignal
  range: SignalRange
  fields: string[]
  axis?: number
}
export type SignalNode = Branch | Channel

/** Groups appear where their first descendant occurs. Unresolved parents
 * become roots, so partial/streaming data never silently drops a signal. */
export function signalTree(signals: readonly WaterfallSignal[], groups: readonly WaterfallGroup[]) {
  const scales = signalScales(signals, groups)
  const byId = new Map(groups.map((g) => [g.id, g]))
  const branches = new Map<string, Branch>()
  const nodes: SignalNode[] = []
  for (const row of signals) {
    const parents: WaterfallGroup[] = []
    const seen = new Set<string>()
    let parent = row.parentId
    while (parent != null && !seen.has(parent)) {
      const group = byId.get(parent)
      if (!group) break
      seen.add(parent)
      parents.unshift(group)
      parent = group.parentId
    }
    const { key: scaleKey, range } = scales.get(row.id)!
    let parentId: string | null = null
    for (const group of parents) {
      let branch = branches.get(group.id)
      if (!branch) {
        branch = {
          kind: 'group',
          id: 'g:' + group.id,
          parentId,
          group,
          label: group.label,
          count: 0,
          range,
          scaleKey,
          unit: row.unit,
          isCollapsible: true,
        }
        nodes.push(branch)
        branches.set(group.id, branch)
      }
      // Only announce a shared domain if every descendant shares this scale.
      if (branch.scaleKey !== scaleKey) branch.range = undefined
      branch.count++
      parentId = branch.id
    }
    const label = [row.part, row.quantity].filter(Boolean).join(' · ')
    const fields = [
      row.id,
      row.part,
      row.quantity,
      row.topic,
      row.targetTopic,
      row.topicLabel,
      row.shortLabel,
      row.unit,
      ...parents.map((p) => p.label),
    ].filter((v): v is string => !!v)
    const id = 's:' + row.id
    const many = row.axes.length > 1
    if (!many && row.axes.length) fields.push(row.axes[0].label)
    nodes.push({ kind: 'signal', id, parentId, label, fields, row, range, isCollapsible: many })
    if (many)
      row.axes.forEach((axis, i) => {
        nodes.push({
          kind: 'axis',
          id: 'a:' + JSON.stringify([row.id, axis.label]),
          parentId: id,
          label: axis.label,
          fields,
          row,
          range,
          axis: i,
        })
      })
  }
  return nodes
}

export const defaultExpanded = (node: SignalNode) =>
  node.kind === 'group' && node.group.defaultExpanded !== false
/** Search can reveal a normally hidden row or a single axis. If the
 * vector itself matched, keep all its axes available for unfolding. */
export function projectSignals(
  data: SignalNode[],
  hits: SignalNode[] | null,
  matchingIds: ReadonlySet<string>
): SignalNode[] {
  if (!hits && !data.some((n) => n.kind === 'signal' && n.row.collapsed)) return data
  const found = hits && new Set(hits.map((n) => n.id))
  const counts = new Map<string, number>()
  const kept: SignalNode[] = []
  // Parents precede their children. Count matching signals, not the number
  // of axes or the number of rows in the open part of the tree.
  for (let i = data.length - 1; i >= 0; i--) {
    const node = data[i]
    let count = 0
    if (node.kind === 'group') {
      count = counts.get(node.id) ?? 0
      if (!count) continue
      kept.push(hits ? { ...node, matched: count } : { ...node, count })
    } else {
      if (
        found
          ? !found.has(node.id) &&
            !(node.kind === 'axis' && node.parentId != null && matchingIds.has(node.parentId))
          : node.row.collapsed
      )
        continue
      if (node.kind === 'signal') count = 1
      kept.push(node)
    }
    if (count && node.parentId != null)
      counts.set(node.parentId, (counts.get(node.parentId) ?? 0) + count)
  }
  return kept.reverse()
}

/** Searching for the parent name returns one vector. Adding an axis term
 * reveals that component. The Y in "policy" must never match a Y-axis query. */
export function matchSignalNode(
  node: SignalNode,
  { query, isCaseSensitive, regex }: TreeSearchOptions
) {
  if (node.kind === 'group') return false
  const { fields } = node
  if (regex) {
    const parentHit = fields.some((field) => regex.test(field))
    return node.kind === 'axis' ? !parentHit && regex.test(node.label) : parentHit
  }
  const fold = (value: string) => (isCaseSensitive ? value : value.toLowerCase())
  const text = fields.map(fold)
  const terms = fold(query).trim().split(/\s+/)
  let usedAxis = false
  for (const word of terms) {
    const exact = /^[xyzw]$/i.test(word)
    if (text.some((f) => (exact ? f === word : f.includes(word)))) continue
    if (
      node.kind !== 'axis' ||
      (exact ? fold(node.label) !== word : !fold(node.label).includes(word))
    )
      return false
    usedAxis = true
  }
  return node.kind === 'signal' || usedAxis
}
