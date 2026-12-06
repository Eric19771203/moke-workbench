import type { BriefFacts, GateItem, NodeState, Project, WorkNode } from '../types'
import { getTrack } from '../data/tracks'

export function emptyNodeState(): NodeState {
  return { status: 'idle', gateChecks: {}, riskNote: '', notes: '' }
}

export function briefFactsComplete(facts: BriefFacts): boolean {
  return (Object.values(facts) as string[]).every((value) => value.trim().length > 0)
}

export function phase0FactsOrAssumptionsOk(project: Project): boolean {
  const first = getTrack(project.track).nodes[0]
  const state = project.nodeStates[first.id]
  const factsOk = briefFactsComplete(project.briefFacts)
  const assumed = project.assumptionsNoted && Boolean(state?.riskNote?.trim())
  return factsOk || assumed
}

/** Gate items that the project data already proves — no manual checkbox. */
export function autoSatisfiedGateIds(project: Project, node: WorkNode): Set<string> {
  const auto = new Set<string>()
  if ((node.id === 'live-0' || node.id === 'anim-01') && phase0FactsOrAssumptionsOk(project)) {
    auto.add('facts')
    auto.add('scope')
  }
  if (node.id === 'live-7' && project.generationPlatform.trim().length > 0) {
    auto.add('platform')
  }
  return auto
}

export function isGateItemSatisfied(
  project: Project,
  node: WorkNode,
  item: GateItem,
): boolean {
  if (autoSatisfiedGateIds(project, node).has(item.id)) return true
  return project.nodeStates[node.id]?.gateChecks[item.id] === true
}

export function isGateSatisfied(project: Project, node: WorkNode): boolean {
  const state = project.nodeStates[node.id]
  if (!state) return false
  return node.gateItems.every((item) => isGateItemSatisfied(project, node, item))
}

export function previousComplete(project: Project, node: WorkNode): boolean {
  const nodes = getTrack(project.track).nodes
  if (node.index <= 0) return true
  const prev = nodes[node.index - 1]
  return project.nodeStates[prev.id]?.status === 'complete'
}

export function canMarkComplete(project: Project, node: WorkNode): { ok: boolean; reason: string } {
  if (!previousComplete(project, node)) {
    return { ok: false, reason: '上一节点尚未完成，不能把本节点标为完成。' }
  }
  if (!isGateSatisfied(project, node)) {
    return { ok: false, reason: '本节点门禁尚未通过。' }
  }
  return { ok: true, reason: '' }
}

export function canStart(project: Project, node: WorkNode): boolean {
  return previousComplete(project, node)
}

/** Nodes the user may write ledger/audit against: unlocked or already complete. */
export function reachableNodes(project: Project): WorkNode[] {
  return getTrack(project.track).nodes.filter(
    (node) => canStart(project, node) || project.nodeStates[node.id]?.status === 'complete',
  )
}

export function defaultWritableNodeId(project: Project, preferredId: string | null): string {
  const nodes = getTrack(project.track).nodes
  const reachable = reachableNodes(project)
  if (preferredId && reachable.some((node) => node.id === preferredId)) {
    return preferredId
  }
  return reachable[reachable.length - 1]?.id ?? nodes[0].id
}

export function completedCount(project: Project): number {
  const nodes = getTrack(project.track).nodes
  return nodes.filter((node) => project.nodeStates[node.id]?.status === 'complete').length
}

export function phase0StatusText(project: Project): string {
  if (briefFactsComplete(project.briefFacts)) {
    return '五事实已齐全，本项门禁已自动满足。'
  }
  if (project.assumptionsNoted) {
    const first = getTrack(project.track).nodes[0]
    if (project.nodeStates[first.id]?.riskNote?.trim()) {
      return '已标注假设与风险，本项门禁已自动满足。'
    }
    return '已勾选假设，但尚未填写假设与风险说明。'
  }
  return '请补全五事实，或勾选并填写假设与风险。'
}
