import { useEffect, useRef, useState } from 'react'
import { getTrack } from '../data/tracks'
import {
  autoSatisfiedGateIds,
  briefFactsComplete,
  canMarkComplete,
  canStart,
  completedCount,
  isGateItemSatisfied,
  isGateSatisfied,
  phase0StatusText,
} from '../lib/gates'
import { useCurrentProject, useWorkbench } from '../state/store'
import { BOARD_DEFS, FACT_FIELDS, type BriefFacts } from '../types'

export function Sidebar() {
  const project = useCurrentProject()
  const selectNode = useWorkbench((s) => s.selectNode)
  const selectedNodeId = useWorkbench((s) => s.selectedNodeId)
  const startNode = useWorkbench((s) => s.startNode)
  const completeNode = useWorkbench((s) => s.completeNode)
  const reopenNode = useWorkbench((s) => s.reopenNode)
  const setGateCheck = useWorkbench((s) => s.setGateCheck)
  const setNodeNotes = useWorkbench((s) => s.setNodeNotes)
  const updateBrief = useWorkbench((s) => s.updateBrief)
  const updateProject = useWorkbench((s) => s.updateProject)
  const [message, setMessage] = useState('')
  const listRef = useRef<HTMLOListElement>(null)
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({})

  useEffect(() => {
    setMessage('')
  }, [selectedNodeId])

  useEffect(() => {
    if (!selectedNodeId) return
    const el = itemRefs.current[selectedNodeId]
    const list = listRef.current
    if (!el || !list) return
    // Keep the selected row in view without forcing it to the top (which hides earlier nodes).
    const listRect = list.getBoundingClientRect()
    const elRect = el.getBoundingClientRect()
    if (elRect.top < listRect.top) {
      list.scrollTop -= listRect.top - elRect.top + 8
    } else if (elRect.bottom > listRect.bottom) {
      list.scrollTop += elRect.bottom - listRect.bottom + 8
    }
  }, [selectedNodeId])

  if (!project) return null
  const track = getTrack(project.track)
  const selected = track.nodes.find((node) => node.id === selectedNodeId) ?? track.nodes[0]
  const state = project.nodeStates[selected.id] ?? {
    status: 'idle' as const,
    gateChecks: {},
    riskNote: '',
    notes: '',
  }
  const done = completedCount(project)
  const completeResult = canMarkComplete(project, selected)
  const startOk = canStart(project, selected)
  const gateOk = isGateSatisfied(project, selected)
  const autoIds = autoSatisfiedGateIds(project, selected)
  const statusMessage =
    state.status === 'complete'
      ? `「${selected.shortLabel}」已完成。`
      : message

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <p className="eyebrow">{track.name}</p>
        <h2>{project.name}</h2>
        <p className="meta">
          {project.durationMin} 分钟 · 进度 {done}/{track.nodeCount}
        </p>
        <p className="hint compact">{track.hardGateHint}</p>
      </div>

      <ol className="node-list" ref={listRef}>
        {track.nodes.map((node) => {
          const nodeState = project.nodeStates[node.id]
          const blocked = !canStart(project, node) && nodeState.status !== 'complete'
          return (
            <li
              key={node.id}
              ref={(el) => {
                itemRefs.current[node.id] = el
              }}
            >
              <button
                type="button"
                className={[
                  'node-item',
                  node.id === selected.id ? 'is-selected' : '',
                  nodeState.status,
                  node.hardGate ? 'is-hard' : '',
                  blocked ? 'is-blocked' : '',
                ].join(' ')}
                onClick={() => selectNode(node.id, 'sidebar')}
              >
                <span className="node-index">{node.shortLabel}</span>
                <span className="node-status">
                  {nodeState.status === 'complete'
                    ? '已完成'
                    : nodeState.status === 'in_progress'
                      ? '进行中'
                      : blocked
                        ? '未解锁'
                        : '未开始'}
                  {node.hardGate ? ' · 硬门禁' : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <section className="node-detail" key={selected.id}>
        <h3>{selected.title}</h3>
        <dl>
          <div>
            <dt>输入</dt>
            <dd>{selected.inputs}</dd>
          </div>
          <div>
            <dt>交付</dt>
            <dd>{selected.outputs}</dd>
          </div>
          <div>
            <dt>门禁</dt>
            <dd>{selected.gate}</dd>
          </div>
          <div>
            <dt>画布</dt>
            <dd>
              {BOARD_DEFS.find((b) => b.id === selected.boardId)?.name}
              {selected.secondaryBoardIds?.map((id) => `、${BOARD_DEFS.find((b) => b.id === id)?.name}`).join('')}
            </dd>
          </div>
        </dl>

        {(selected.id === 'live-0' || selected.id === 'anim-01') && (
          <BriefEditor
            facts={project.briefFacts}
            assumptionsNoted={project.assumptionsNoted}
            riskNote={state.riskNote}
            aspectRatio={project.aspectRatio}
            generationPlatform={project.generationPlatform}
            statusText={phase0StatusText(project)}
            onSave={(next) => {
              updateBrief(next.facts, next.assumptionsNoted, next.riskNote)
              updateProject({
                aspectRatio: next.aspectRatio,
                generationPlatform: next.generationPlatform,
              })
              setMessage(`已保存「${selected.shortLabel}」的 brief。`)
            }}
          />
        )}

        <fieldset className="gate-box">
          <legend>门禁清单</legend>
          {selected.gateItems.map((item) => {
            const auto = autoIds.has(item.id)
            const satisfied = isGateItemSatisfied(project, selected, item)
            if (auto) {
              return (
                <div key={item.id} className="gate-auto ok">
                  <span className="gate-auto-badge">已自动满足</span>
                  <span>{item.label}</span>
                </div>
              )
            }
            return (
              <label key={item.id} className="check">
                <input
                  type="checkbox"
                  checked={Boolean(state.gateChecks[item.id])}
                  onChange={(e) => setGateCheck(selected.id, item.id, e.target.checked)}
                />
                {item.label}
                {satisfied ? '' : ''}
              </label>
            )
          })}
          <p className={`hint ${gateOk ? 'ok' : 'warn'}`}>
            {gateOk
              ? `「${selected.shortLabel}」门禁已通过。`
              : `「${selected.shortLabel}」门禁未过，不能把本节点标为完成。`}
          </p>
        </fieldset>

        <label>
          节点笔记
          <textarea
            rows={3}
            value={state.notes}
            onChange={(e) => setNodeNotes(selected.id, e.target.value)}
            placeholder="本地备注，不触发任何生成调用"
          />
        </label>

        <div className="node-actions">
          {state.status !== 'in_progress' && state.status !== 'complete' && (
            <button
              type="button"
              className="btn"
              disabled={!startOk}
              onClick={() => {
                const result = startNode(selected.id)
                setMessage(result.ok ? `已开始「${selected.shortLabel}」。` : result.reason)
              }}
            >
              开始
            </button>
          )}
          {state.status !== 'complete' && (
            <button
              type="button"
              className="btn primary"
              disabled={!completeResult.ok}
              title={completeResult.reason}
              onClick={() => {
                const result = completeNode(selected.id)
                setMessage(result.ok ? `「${selected.shortLabel}」已完成。` : result.reason)
              }}
            >
              标记完成
            </button>
          )}
          {state.status === 'complete' && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                reopenNode(selected.id)
                setMessage(`已重开「${selected.shortLabel}」，其后已完成节点一并退回进行中。`)
              }}
            >
              重开（会连带回退后续节点）
            </button>
          )}
        </div>
        {statusMessage && <p className={`hint ${state.status === 'complete' ? 'ok' : ''}`}>{statusMessage}</p>}
        {state.status !== 'complete' && !completeResult.ok && (
          <p className="hint warn">{completeResult.reason}</p>
        )}
      </section>
    </aside>
  )
}

function BriefEditor({
  facts,
  assumptionsNoted,
  riskNote,
  aspectRatio,
  generationPlatform,
  statusText,
  onSave,
}: {
  facts: BriefFacts
  assumptionsNoted: boolean
  riskNote: string
  aspectRatio: string
  generationPlatform: string
  statusText: string
  onSave: (next: {
    facts: BriefFacts
    assumptionsNoted: boolean
    riskNote: string
    aspectRatio: string
    generationPlatform: string
  }) => void
}) {
  const [draft, setDraft] = useState({ facts, assumptionsNoted, riskNote, aspectRatio, generationPlatform })

  useEffect(() => {
    setDraft({ facts, assumptionsNoted, riskNote, aspectRatio, generationPlatform })
  }, [facts, assumptionsNoted, riskNote, aspectRatio, generationPlatform])

  const factsOk = briefFactsComplete(draft.facts)
  const assumedOk = draft.assumptionsNoted && draft.riskNote.trim().length > 0
  const ok = factsOk || assumedOk
  const draftStatus = factsOk
    ? '五事实已齐全；保存后本项门禁将自动满足，无需再勾同一条。'
    : assumedOk
      ? '已标注假设与风险；保存后本项门禁将自动满足。'
      : '请补全五事实，或勾选并填写假设与风险。'

  return (
    <div className="brief-editor">
      <h4>五事实</h4>
      {FACT_FIELDS.map((field) => (
        <label key={field.key}>
          {field.label}
          <textarea
            rows={2}
            value={draft.facts[field.key]}
            onChange={(e) => setDraft({ ...draft, facts: { ...draft.facts, [field.key]: e.target.value } })}
            placeholder={field.hint}
          />
        </label>
      ))}
      <label>
        画幅（本项确认）
        <input
          value={draft.aspectRatio}
          onChange={(e) => setDraft({ ...draft, aspectRatio: e.target.value })}
        />
      </label>
      <label>
        生成平台（本项确认）
        <input
          value={draft.generationPlatform}
          onChange={(e) => setDraft({ ...draft, generationPlatform: e.target.value })}
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={draft.assumptionsNoted}
          onChange={(e) => setDraft({ ...draft, assumptionsNoted: e.target.checked })}
        />
        已显式标注假设与风险
      </label>
      {draft.assumptionsNoted && (
        <label>
          假设与风险
          <textarea
            rows={2}
            value={draft.riskNote}
            onChange={(e) => setDraft({ ...draft, riskNote: e.target.value })}
          />
        </label>
      )}
      <button type="button" className="btn" onClick={() => onSave(draft)}>
        保存 brief
      </button>
      <p className={`hint compact ${ok ? 'ok' : 'warn'}`}>{ok ? draftStatus : statusText}</p>
    </div>
  )
}
