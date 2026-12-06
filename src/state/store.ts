import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getTrack } from '../data/tracks'
import { canMarkComplete, emptyNodeState } from '../lib/gates'
import { nowIso, uid } from '../lib/ids'
import type {
  BoardId,
  BriefFacts,
  ContinuityAudit,
  LedgerDecision,
  LedgerEntry,
  LockedSkill,
  Project,
  Retrospective,
  RightTab,
  TrackId,
} from '../types'
import { EMPTY_BRIEF } from '../types'

export interface FocusRequest {
  nonce: number
  boardId: BoardId
  source: 'sidebar' | 'canvas'
  nodeId?: string
}

export interface CreateProjectInput {
  name: string
  durationMin: number
  track: TrackId
  briefFacts: BriefFacts
  assumptionsNoted: boolean
  riskNote: string
  aspectRatio: string
  generationPlatform: string
}

interface WorkbenchState {
  projects: Project[]
  currentId: string | null
  selectedNodeId: string | null
  rightTab: RightTab
  focus: FocusRequest | null
  createProject: (input: CreateProjectInput) => string
  selectProject: (id: string) => void
  closeProject: () => void
  updateProject: (patch: Partial<Omit<Project, 'id' | 'track' | 'nodeStates'>>) => void
  updateBrief: (facts: BriefFacts, assumptionsNoted: boolean, riskNote: string) => void
  selectNode: (nodeId: string, source?: 'sidebar' | 'canvas') => void
  focusBoard: (boardId: BoardId, source?: 'sidebar' | 'canvas') => void
  setRightTab: (tab: RightTab) => void
  setGateCheck: (nodeId: string, itemId: string, checked: boolean) => void
  setNodeNotes: (nodeId: string, notes: string) => void
  startNode: (nodeId: string) => { ok: boolean; reason: string }
  completeNode: (nodeId: string) => { ok: boolean; reason: string }
  reopenNode: (nodeId: string) => void
  lockSkill: (entry: Omit<LockedSkill, 'lockedAt'>) => void
  unlockSkill: (skillId: string, nodeId: string) => void
  addLedger: (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => void
  updateLedger: (id: string, patch: Partial<Omit<LedgerEntry, 'id' | 'createdAt'>>) => void
  setLedgerDecision: (id: string, decision: LedgerDecision) => void
  addAudit: (entry: Omit<ContinuityAudit, 'id' | 'createdAt'>) => void
  addRetro: (entry: Omit<Retrospective, 'id' | 'createdAt'>) => void
}

function initNodeStates(track: TrackId): Project['nodeStates'] {
  const states: Project['nodeStates'] = {}
  for (const node of getTrack(track).nodes) {
    states[node.id] = emptyNodeState()
  }
  return states
}

function touch(project: Project, patch: Partial<Project>): Project {
  return { ...project, ...patch, updatedAt: nowIso() }
}

function mapCurrent(projects: Project[], currentId: string | null, fn: (p: Project) => Project): Project[] {
  return projects.map((project) => (project.id === currentId ? fn(project) : project))
}

export const useWorkbench = create<WorkbenchState>()(
  persist(
    (set, get) => ({
      projects: [],
      currentId: null,
      selectedNodeId: null,
      rightTab: 'knowledge',
      focus: null,

      createProject: (input) => {
        const id = uid('proj')
        const createdAt = nowIso()
        const nodeStates = initNodeStates(input.track)
        const first = getTrack(input.track).nodes[0]
        if (input.riskNote.trim()) {
          nodeStates[first.id] = {
            ...nodeStates[first.id],
            riskNote: input.riskNote.trim(),
          }
        }
        const project: Project = {
          id,
          name: input.name.trim(),
          durationMin: input.durationMin,
          track: input.track,
          briefFacts: { ...EMPTY_BRIEF, ...input.briefFacts },
          assumptionsNoted: input.assumptionsNoted,
          aspectRatio: input.aspectRatio.trim(),
          generationPlatform: input.generationPlatform.trim(),
          createdAt,
          updatedAt: createdAt,
          nodeStates,
          lockedSkills: [],
          ledger: [],
          audits: [],
          retrospectives: [],
        }
        set({
          projects: [...get().projects, project],
          currentId: id,
          selectedNodeId: first.id,
          focus: { nonce: Date.now(), boardId: first.boardId, source: 'sidebar', nodeId: first.id },
        })
        return id
      },

      selectProject: (id) => {
        const project = get().projects.find((item) => item.id === id)
        if (!project) return
        const first = getTrack(project.track).nodes[0]
        const selected = get().selectedNodeId && getTrack(project.track).nodes.some((n) => n.id === get().selectedNodeId)
          ? get().selectedNodeId
          : first.id
        const node = getTrack(project.track).nodes.find((n) => n.id === selected) ?? first
        set({
          currentId: id,
          selectedNodeId: node.id,
          focus: { nonce: Date.now(), boardId: node.boardId, source: 'sidebar', nodeId: node.id },
        })
      },

      closeProject: () => set({ currentId: null, selectedNodeId: null, focus: null }),

      updateProject: (patch) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) => touch(project, patch)),
        })
      },

      updateBrief: (facts, assumptionsNoted, riskNote) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) => {
            const first = getTrack(project.track).nodes[0]
            const prev = project.nodeStates[first.id] ?? emptyNodeState()
            return touch(project, {
              briefFacts: facts,
              assumptionsNoted,
              nodeStates: {
                ...project.nodeStates,
                [first.id]: { ...prev, riskNote },
              },
            })
          }),
        })
      },

      selectNode: (nodeId, source = 'sidebar') => {
        const project = get().projects.find((item) => item.id === get().currentId)
        if (!project) return
        const node = getTrack(project.track).nodes.find((item) => item.id === nodeId)
        if (!node) return
        set({
          selectedNodeId: nodeId,
          focus:
            source === 'sidebar'
              ? { nonce: Date.now(), boardId: node.boardId, source, nodeId }
              : { nonce: get().focus?.nonce ?? Date.now(), boardId: node.boardId, source, nodeId },
        })
      },

      focusBoard: (boardId, source = 'canvas') => {
        const project = get().projects.find((item) => item.id === get().currentId)
        if (!project) return
        const nodes = getTrack(project.track).nodes
        const current = nodes.find((node) => node.id === get().selectedNodeId)
        const match =
          current && (current.boardId === boardId || current.secondaryBoardIds?.includes(boardId))
            ? current
            : nodes.find((node) => node.boardId === boardId)
        set({
          selectedNodeId: match?.id ?? get().selectedNodeId,
          focus: {
            nonce: source === 'sidebar' ? Date.now() : (get().focus?.nonce ?? Date.now()),
            boardId,
            source,
            nodeId: match?.id,
          },
        })
      },

      setRightTab: (tab) => set({ rightTab: tab }),

      setGateCheck: (nodeId, itemId, checked) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) => {
            const prev = project.nodeStates[nodeId] ?? emptyNodeState()
            return touch(project, {
              nodeStates: {
                ...project.nodeStates,
                [nodeId]: {
                  ...prev,
                  gateChecks: { ...prev.gateChecks, [itemId]: checked },
                },
              },
            })
          }),
        })
      },

      setNodeNotes: (nodeId, notes) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) => {
            const prev = project.nodeStates[nodeId] ?? emptyNodeState()
            return touch(project, {
              nodeStates: { ...project.nodeStates, [nodeId]: { ...prev, notes } },
            })
          }),
        })
      },

      startNode: (nodeId) => {
        const project = get().projects.find((item) => item.id === get().currentId)
        if (!project) return { ok: false, reason: '没有打开的项目。' }
        const node = getTrack(project.track).nodes.find((item) => item.id === nodeId)
        if (!node) return { ok: false, reason: '找不到该节点。' }
        if (node.index > 0) {
          const prev = getTrack(project.track).nodes[node.index - 1]
          if (project.nodeStates[prev.id]?.status !== 'complete') {
            return { ok: false, reason: '上一节点尚未完成，不能开始本节点。' }
          }
        }
        set({
          projects: mapCurrent(get().projects, get().currentId, (item) => {
            const prev = item.nodeStates[nodeId] ?? emptyNodeState()
            return touch(item, {
              nodeStates: {
                ...item.nodeStates,
                [nodeId]: { ...prev, status: 'in_progress' },
              },
            })
          }),
        })
        return { ok: true, reason: '' }
      },

      completeNode: (nodeId) => {
        const project = get().projects.find((item) => item.id === get().currentId)
        if (!project) return { ok: false, reason: '没有打开的项目。' }
        const node = getTrack(project.track).nodes.find((item) => item.id === nodeId)
        if (!node) return { ok: false, reason: '找不到该节点。' }
        const result = canMarkComplete(project, node)
        if (!result.ok) return result
        set({
          projects: mapCurrent(get().projects, get().currentId, (item) => {
            const prev = item.nodeStates[nodeId] ?? emptyNodeState()
            return touch(item, {
              nodeStates: {
                ...item.nodeStates,
                [nodeId]: { ...prev, status: 'complete' },
              },
            })
          }),
        })
        return { ok: true, reason: '' }
      },

      reopenNode: (nodeId) => {
        const project = get().projects.find((item) => item.id === get().currentId)
        if (!project) return
        const nodes = getTrack(project.track).nodes
        const start = nodes.find((item) => item.id === nodeId)
        if (!start) return
        set({
          projects: mapCurrent(get().projects, get().currentId, (item) => {
            const nodeStates = { ...item.nodeStates }
            for (const node of nodes) {
              if (node.index >= start.index && nodeStates[node.id]?.status === 'complete') {
                nodeStates[node.id] = { ...nodeStates[node.id], status: 'in_progress' }
              }
            }
            return touch(item, { nodeStates })
          }),
        })
      },

      lockSkill: (entry) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) =>
            touch(project, {
              lockedSkills: [
                ...project.lockedSkills.filter(
                  (item) => !(item.skillId === entry.skillId && item.nodeId === entry.nodeId),
                ),
                { ...entry, lockedAt: nowIso() },
              ],
            }),
          ),
        })
      },

      unlockSkill: (skillId, nodeId) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) =>
            touch(project, {
              lockedSkills: project.lockedSkills.filter(
                (item) => !(item.skillId === skillId && item.nodeId === nodeId),
              ),
            }),
          ),
        })
      },

      addLedger: (entry) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) =>
            touch(project, {
              ledger: [{ ...entry, id: uid('led'), createdAt: nowIso() }, ...project.ledger],
            }),
          ),
        })
      },

      updateLedger: (id, patch) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) =>
            touch(project, {
              ledger: project.ledger.map((item) => (item.id === id ? { ...item, ...patch } : item)),
            }),
          ),
        })
      },

      setLedgerDecision: (id, decision) => {
        get().updateLedger(id, { decision })
      },

      addAudit: (entry) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) =>
            touch(project, {
              audits: [{ ...entry, id: uid('aud'), createdAt: nowIso() }, ...project.audits],
            }),
          ),
        })
      },

      addRetro: (entry) => {
        const { currentId } = get()
        set({
          projects: mapCurrent(get().projects, currentId, (project) =>
            touch(project, {
              retrospectives: [{ ...entry, id: uid('ret'), createdAt: nowIso() }, ...project.retrospectives],
            }),
          ),
        })
      },
    }),
    {
      name: 'moke-workbench-v1',
      partialize: (state) => ({
        projects: state.projects,
        currentId: state.currentId,
      }),
    },
  ),
)

export function useCurrentProject(): Project | null {
  return useWorkbench((state) => state.projects.find((item) => item.id === state.currentId) ?? null)
}
