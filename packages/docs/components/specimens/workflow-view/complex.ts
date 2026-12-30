/**
 * Larger workflows for the connector examples: one with wide fans, long skips
 * and a loop, and one that grows while it runs.
 */
import type {
  FlowEdge, FlowNode, FlowState, WorkflowDataType, WorkflowNodeRunStateValue, WorkflowNodeSpec, WorkflowSpec, WorkflowSpecEdge,
} from '@dreamlake/uikit'

type Kind = 'compute' | 'uda' | 'sampler' | 'approval'

function node(stageId: string, id: string, kind: Kind, input: WorkflowDataType, output: WorkflowDataType, collect = false): WorkflowNodeSpec {
  const base = { id, stageId, title: id, inputs: [{ name: 'in', type: input, collect }], outputs: [{ name: 'out', type: output }] }
  switch (kind) {
    case 'uda': return { ...base, kind, uda: { instructions: `Do ${id}`, model: 'qwen-vl-72b', permissions: ['dreamlake.datasets.read'] } }
    case 'sampler': return { ...base, kind, sampler: { strategy: 'bernoulli', fraction: 0.2 } }
    case 'approval': return { ...base, kind: 'control', control: { type: 'approval', message: 'Review before release' } }
    default: return { ...base, kind: 'compute', compute: { udf: `pipelines.${id}` } }
  }
}

/** `a b -> c d` connects each left node with each right node. */
function wires(text: string): WorkflowSpecEdge[] {
  return text.trim().split('\n').flatMap((line) => {
    const [from, to] = line.split('->').map((s) => s.trim().split(/\s+/))
    return from.flatMap((a) => to.map((b) => ({ id: `${a}-${b}`, from: a, to: b })))
  })
}

const SHARDS = ['front', 'left', 'right', 'rear', 'lidar', 'radar'].map((s) => `sync_${s}`)
const REVIEWERS = ['reviewer_1', 'reviewer_2', 'reviewer_3']
const CHECKS = ['class_balance', 'box_quality', 'leak_check', 'license_check']

export const FLEET: WorkflowSpec = {
  version: 1,
  name: 'fleet-annotation-release',
  stages: [
    { id: 'collect', title: 'Collect' },
    { id: 'label', title: 'Label' },
    { id: 'review', title: 'Review' },
    { id: 'release', title: 'Release' },
  ],
  nodes: [
    node('collect', 'drive_logs', 'compute', 'directory', 'samples'),
    ...SHARDS.map((id) => node('collect', id, 'compute', 'samples', 'samples')),
    node('collect', 'time_align', 'compute', 'samples', 'samples', true),
    node('label', 'detect_2d', 'compute', 'samples', 'dataset'),
    node('label', 'detect_3d', 'compute', 'samples', 'dataset'),
    node('label', 'track', 'compute', 'samples', 'dataset'),
    node('label', 'associate', 'compute', 'dataset', 'dataset', true),
    node('review', 'hard_cases', 'sampler', 'dataset', 'samples'),
    ...REVIEWERS.map((id) => node('review', id, 'uda', 'samples', 'dataset')),
    node('review', 'resolve', 'compute', 'dataset', 'dataset', true),
    ...CHECKS.map((id) => node('release', id, 'compute', 'dataset', 'metrics')),
    node('release', 'sign_off', 'approval', 'metrics', 'metrics', true),
    node('release', 'publish', 'compute', 'dataset', 'dataset', true),
  ],
  edges: wires(`
    drive_logs -> ${SHARDS.join(' ')}
    ${SHARDS.join(' ')} -> time_align
    time_align -> detect_2d detect_3d track
    detect_2d detect_3d track -> associate
    associate -> hard_cases
    hard_cases -> ${REVIEWERS.join(' ')}
    ${REVIEWERS.join(' ')} -> resolve
    resolve -> ${CHECKS.join(' ')}
    ${CHECKS.join(' ')} -> sign_off
    sign_off -> publish
    associate -> publish
    drive_logs -> publish`),
}

export const FLEET_STATUS: Record<string, WorkflowNodeRunStateValue> = Object.fromEntries([
  ...['drive_logs', ...SHARDS, 'time_align', 'detect_2d', 'detect_3d', 'track', 'associate', 'hard_cases', 'reviewer_1'].map((id) => [id, 'done']),
  ['reviewer_2', 'progress'], ['reviewer_3', 'error'], ['resolve', 'queued'],
])

/** The same shape as plain cards and edges, for the examples without stages. */
export const PLAIN: { nodes: FlowNode[]; edges: FlowEdge[] } = (() => {
  const edges = wires(`
    commit -> lint typecheck unit build_web build_api build_sdk
    lint typecheck unit -> checks
    build_web build_api build_sdk -> images
    images -> scan e2e_chrome e2e_safari e2e_mobile load_test
    build_sdk -> docs
    scan e2e_chrome e2e_safari e2e_mobile load_test checks -> approve
    approve -> canary
    canary -> watch
    watch -> rollout rollback
    rollback -> commit
    docs -> rollout
    rollout -> announce
    commit -> announce`)
  const release = new Set(['build_sdk-docs', 'docs-rollout', 'checks-approve'])
  const ids = [...new Set(edges.flatMap((e) => [e.from, e.to]))]
  return {
    nodes: ids.map((id) => ({ id, w: 132, h: 48 })),
    edges: edges.map((e) => ({ ...e, ...((e.from === 'images' || release.has(e.id)) && { cable: 'release' }) })),
  }
})()

export const PLAIN_STATES: Record<string, FlowState> = Object.fromEntries(PLAIN.edges.map((e): [string, FlowState] => {
  if (e.from === 'commit' && e.to !== 'announce') return [e.id, 'ok']
  if (e.to === 'checks' || e.to === 'images' || e.to === 'docs') return [e.id, 'ok']
  if (e.id === 'images-scan') return [e.id, 'stalled']
  if (e.id === 'images-e2e_mobile') return [e.id, 'error']
  if (e.from === 'images') return [e.id, 'running']
  if (e.id === 'checks-approve' || e.id === 'docs-rollout') return [e.id, 'queued']
  return [e.id, 'idle']
}))

// ── a workflow that grows while it runs ─────────────────────────────────────

const TOPICS = ['grasping', 'locomotion', 'datasets', 'sim_to_real']
const SOURCES: Record<string, string[]> = {
  grasping: ['paper_a', 'paper_b', 'video_1'],
  locomotion: ['paper_c', 'repo_1'],
  datasets: ['table_1', 'table_2', 'table_3'],
  sim_to_real: ['paper_d', 'repo_2'],
}
/** Each step adds nodes; an edge appears with the later one of its two nodes. */
const STEPS: string[][] = [
  ['question'], ['plan'], ['grasping'], ['locomotion', 'datasets'], ['paper_a'], ['sim_to_real', 'paper_b'],
  ['paper_c', 'table_1'], ['video_1', 'table_2'], ['paper_d'], ['repo_1', 'table_3'], ['repo_2'],
  ['collect'], ['fact_check', 'draft'], ['figures'], ['edit'], ['answer'],
]
const GROWN: WorkflowSpec = {
  version: 1,
  name: 'research-agents',
  stages: [
    { id: 'ask', title: 'Ask' },
    { id: 'search', title: 'Search' },
    { id: 'write', title: 'Write' },
  ],
  nodes: [
    node('ask', 'question', 'compute', 'file', 'file'),
    node('ask', 'plan', 'uda', 'file', 'file'),
    ...TOPICS.map((id) => node('search', id, 'uda', 'file', 'file')),
    ...Object.values(SOURCES).flat().map((id) => node('search', id, 'compute', 'file', 'artifact')),
    node('write', 'collect', 'compute', 'artifact', 'artifact', true),
    ...['fact_check', 'draft', 'figures'].map((id) => node('write', id, 'uda', 'artifact', 'artifact')),
    node('write', 'edit', 'uda', 'artifact', 'artifact', true),
    node('write', 'answer', 'compute', 'artifact', 'file'),
  ],
  edges: wires(`
    question -> plan
    plan -> ${TOPICS.join(' ')}
    ${TOPICS.map((t) => `${t} -> ${SOURCES[t].join(' ')}`).join('\n')}
    ${Object.values(SOURCES).flat().join(' ')} -> collect
    collect -> fact_check draft figures
    fact_check draft figures -> edit
    edit -> answer`),
}

export const GROWTH_STEPS = STEPS.length + 2

/** The workflow after `step` steps: new nodes run, older ones are done. */
export function growth(step: number): { spec: WorkflowSpec; status: Record<string, WorkflowNodeRunStateValue> } {
  const at = new Map(STEPS.flatMap((ids, i) => ids.map((id): [string, number] => [id, i])))
  const here = (id: string) => at.get(id)! < step
  const nodes = GROWN.nodes.filter((n) => here(n.id))
  return {
    spec: {
      ...GROWN,
      stages: GROWN.stages.filter((s) => nodes.some((n) => n.stageId === s.id)),
      nodes,
      edges: GROWN.edges.filter((e) => here(e.from) && here(e.to)),
    },
    status: Object.fromEntries(nodes.map((n) => [n.id, step - at.get(n.id)! > 2 ? 'done' : 'progress'])),
  }
}
