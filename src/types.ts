export type TrackId = 'live' | 'animation'

export type RightTab = 'knowledge' | 'ledger' | 'audit'

export type LedgerDecision = 'pending' | 'adopted' | 'rejected' | 'iterate'

export type BoardId =
  | 'reference'
  | 'bible'
  | 'storyboard'
  | 'continuity'
  | 'assets'
  | 'ledger'

export interface GateItem {
  id: string
  label: string
}

export interface WorkNode {
  id: string
  index: number
  shortLabel: string
  title: string
  inputs: string
  outputs: string
  gate: string
  gateItems: GateItem[]
  hardGate: boolean
  /** Primary canvas board this node locates to. */
  boardId: BoardId
  /** Additional boards to highlight. */
  secondaryBoardIds?: BoardId[]
  keywords: string[]
  skills: string[]
}

export interface TrackDefinition {
  id: TrackId
  name: string
  handbook: string
  nodeCount: number
  summary: string
  nodes: WorkNode[]
  hardGateHint: string
}

export interface BriefFacts {
  narrative: string
  visual: string
  state: string
  motion: string
  delivery: string
}

export interface NodeState {
  status: 'idle' | 'in_progress' | 'complete'
  gateChecks: Record<string, boolean>
  riskNote: string
  notes: string
}

export interface LockedSkill {
  nodeId: string
  skillId: string
  title: string
  version: string
  lockedAt: string
}

export interface LedgerEntry {
  id: string
  nodeId: string
  prompt: string
  referenceRoles: string
  modelSettings: string
  version: string
  resultNote: string
  reviewEvidence: string
  decision: LedgerDecision
  createdAt: string
}

export interface ContinuityAudit {
  id: string
  nodeId: string
  identity: string
  space: string
  contact: string
  propHandoff: string
  passed: boolean
  createdAt: string
}

export interface Retrospective {
  id: string
  nodeId: string
  keep: string
  failure: string
  mechanism: string
  nextChange: string
  doNotChange: string
  createdAt: string
}

export interface Project {
  id: string
  name: string
  durationMin: number
  track: TrackId
  briefFacts: BriefFacts
  assumptionsNoted: boolean
  aspectRatio: string
  generationPlatform: string
  createdAt: string
  updatedAt: string
  nodeStates: Record<string, NodeState>
  lockedSkills: LockedSkill[]
  ledger: LedgerEntry[]
  audits: ContinuityAudit[]
  retrospectives: Retrospective[]
}

export interface KnowledgeSkill {
  id: string
  type: string
  title: string
  summary: string
  category: string
  version: string
  slug?: string
  language?: string
  author?: { id?: string; name?: string }
  trust?: string
  status?: string
}

export interface KnowledgeCategory {
  counts: { skill: number; prompt: number; total: number }
}

export const BOARD_DEFS: {
  id: BoardId
  name: string
  purpose: string
}[] = [
  { id: 'reference', name: '参考搜寻板', purpose: '分区参考（镜头、动作、材质、避免方向），每张只写一个职责' },
  { id: 'bible', name: '视觉母版', purpose: '媒介域、审美族、材质与光影、色彩脚本、禁止漂移' },
  { id: 'storyboard', name: '分镜带', purpose: '按时间顺序的镜头卡：景别、机位、镜头功能、状态交接' },
  { id: 'continuity', name: '连续性账本', purpose: '角色 / 道具 / 场景不变量：必须保持、允许变化、本轮探索' },
  { id: 'assets', name: '资产架', purpose: '静帧、镜次、音频、三维资产与命名规范，带来源与版本' },
  { id: 'ledger', name: '台账 / 版本', purpose: '提示词、参考职责、模型设置、种子、评审与采用决定' },
]

export const EMPTY_BRIEF: BriefFacts = {
  narrative: '',
  visual: '',
  state: '',
  motion: '',
  delivery: '',
}

export const FACT_FIELDS: { key: keyof BriefFacts; label: string; hint: string }[] = [
  { key: 'narrative', label: '叙事职责', hint: '这段片子要让观众明白或感受到什么' },
  { key: 'visual', label: '主视觉职责', hint: '最先被辨认的视觉承诺是什么' },
  { key: 'state', label: '当前状态', hint: '人物或世界此刻处在什么状态' },
  { key: 'motion', label: '运动几何', hint: '关键运动的方向、接触与空间关系' },
  { key: 'delivery', label: '交付表面', hint: '成片时长、画幅、有无对白或字幕、投放位置' },
]
