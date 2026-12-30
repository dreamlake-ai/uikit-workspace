/** Graphs for tests: seeded random ones and shapes from real work. */
import type { FlowEdge, FlowNode } from './types'

export interface TestGraph { name: string; nodes: FlowNode[]; edges: FlowEdge[] }

export function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const card = (id: string): FlowNode => ({ id, w: 156, h: 72 })

export function randomGraph(seed: number): TestGraph {
  const rnd = seeded(seed)
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1))
  const n = int(10, 120)
  const nodes = Array.from({ length: n }, (_, i): FlowNode => {
    const node = card(`n${i}`)
    if (seed % 3 === 0) { node.w = [156, 200, 288][int(0, 2)]; node.h = [48, 72, 140][int(0, 2)] }
    if (seed % 5 === 0 && rnd() < 0.2) node.reserve = { bottom: 40 }
    return node
  })
  const edges: FlowEdge[] = []
  const have = new Set<string>()
  const add = (a: number, b: number) => {
    const k = `${a}>${b}`
    if (a === b || have.has(k)) return
    have.add(k)
    edges.push({ id: `e${edges.length}`, from: `n${a}`, to: `n${b}` })
  }
  // Most cards hang on a recent one; some reach far back.
  const near = int(3, 14)
  for (let i = 1; i < n; i++) if (rnd() < 0.94) add(Math.max(0, i - int(1, near)), i)
  const more = Math.floor(n * (0.1 + rnd() * 1.0))
  for (let k = 0; k < more; k++) {
    const a = int(0, n - 2)
    add(a, rnd() < 0.15 ? int(a + 1, n - 1) : Math.min(n - 1, a + int(1, near)))
  }
  if (seed % 4 === 0 && n > 20) { const a = int(0, n - 14); for (let k = 1; k <= 12; k++) add(a, a + k) }
  if (seed % 4 === 1 && n > 20) { const b = int(13, n - 1); for (let k = 1; k <= 12; k++) add(b - k, b) }
  if (seed % 5 === 2) for (let k = 0; k < int(1, 4); k++) { const a = int(1, n - 1); add(a, int(Math.max(0, a - 12), a - 1)) }
  return { name: `random ${seed}`, nodes, edges }
}

function graph(name: string, text: string): TestGraph {
  const nodes = new Map<string, FlowNode>()
  const edges: FlowEdge[] = []
  const see = (id: string) => { if (!nodes.has(id)) nodes.set(id, card(id)); return id }
  for (const line of text.trim().split('\n')) {
    const [a, b] = line.split('->').map((s) => s.trim().split(/\s+/).filter(Boolean))
    a.forEach(see)
    for (const from of a) for (const to of b ?? []) edges.push({ id: `${from}-${to}`, from, to: see(to) })
  }
  return { name, nodes: [...nodes.values()], edges }
}

export const REAL_GRAPHS: TestGraph[] = [
  graph('annotation release', `
    ingest -> shard_a shard_b shard_c shard_d
    shard_a shard_b shard_c shard_d -> prelabel
    prelabel -> route
    route -> auto_accept sample_review expert_review
    sample_review -> reviewer_1 reviewer_2 reviewer_3
    expert_review -> expert_1 expert_2
    auto_accept reviewer_1 reviewer_2 reviewer_3 expert_1 expert_2 -> merge
    ingest prelabel -> audit_log
    merge -> metrics gate
    metrics -> gate
    gate -> publish
    gate -> expert_review
    audit_log -> publish`),
  graph('training sweep', `
    config -> data_prep sweep
    data_prep -> train_split eval_split
    sweep -> run_1 run_2 run_3 run_4 run_5 run_6 run_7 run_8 run_9 run_10 run_11 run_12
    train_split -> run_1 run_2 run_3 run_4 run_5 run_6 run_7 run_8 run_9 run_10 run_11 run_12
    run_1 run_2 run_3 run_4 run_5 run_6 run_7 run_8 run_9 run_10 run_11 run_12 -> compare
    eval_split -> compare
    compare -> best report
    best -> export_onnx export_torch
    export_onnx export_torch -> registry
    report -> registry`),
  graph('robot perception', `
    camera_left camera_right -> rectify
    rectify -> stereo detect segment
    lidar -> deskew
    deskew -> ground_removal
    stereo ground_removal -> fuse_depth
    detect segment -> associate
    fuse_depth -> associate occupancy
    imu wheel_odom -> ekf
    ekf -> deskew occupancy planner associate
    associate -> tracker
    tracker -> predict
    predict occupancy -> planner
    planner -> controller
    controller -> ekf
    camera_left lidar imu -> recorder`),
  graph('research agents', `
    question -> lead
    lead -> agent_a agent_b agent_c agent_d agent_e
    agent_a -> web_1 web_2 web_3
    agent_b -> web_4 paper_1
    agent_c -> paper_2 paper_3 table_1
    agent_d -> code_run
    code_run -> plot_1 plot_2
    agent_e -> web_5
    web_1 web_2 web_3 web_4 web_5 paper_1 paper_2 paper_3 table_1 plot_1 plot_2 -> synthesis
    lead -> synthesis
    synthesis -> critic
    critic -> lead
    critic -> answer`),
  graph('build and release', `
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
    commit -> announce`),
]
