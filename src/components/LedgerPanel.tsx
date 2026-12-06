import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getTrack } from '../data/tracks'
import { defaultWritableNodeId, reachableNodes } from '../lib/gates'
import { useCurrentProject, useWorkbench } from '../state/store'
import type { LedgerDecision } from '../types'

const DECISIONS: { id: LedgerDecision; label: string }[] = [
  { id: 'pending', label: '待定' },
  { id: 'adopted', label: '采用' },
  { id: 'rejected', label: '不采用' },
  { id: 'iterate', label: '迭代' },
]

export function LedgerPanel() {
  const project = useCurrentProject()
  const selectedNodeId = useWorkbench((s) => s.selectedNodeId)
  const addLedger = useWorkbench((s) => s.addLedger)
  const setLedgerDecision = useWorkbench((s) => s.setLedgerDecision)
  const [targetNodeId, setTargetNodeId] = useState('')
  const [prompt, setPrompt] = useState('')
  const [referenceRoles, setReferenceRoles] = useState('')
  const [modelSettings, setModelSettings] = useState('')
  const [version, setVersion] = useState('')
  const [resultNote, setResultNote] = useState('')
  const [reviewEvidence, setReviewEvidence] = useState('')
  const [decision, setDecision] = useState<LedgerDecision>('pending')
  const [error, setError] = useState('')

  const reachable = useMemo(() => (project ? reachableNodes(project) : []), [project])
  const defaultId = project ? defaultWritableNodeId(project, selectedNodeId) : ''

  useEffect(() => {
    if (!project) return
    setTargetNodeId((current) => {
      if (current && reachable.some((node) => node.id === current)) {
        // Prefer following the currently viewed reachable node.
        if (selectedNodeId && reachable.some((node) => node.id === selectedNodeId)) {
          return selectedNodeId
        }
        return current
      }
      return defaultId
    })
  }, [project, selectedNodeId, defaultId, reachable])

  if (!project) return null

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!prompt.trim()) {
      setError('没有保存：请填写提示词。')
      return
    }
    if (!targetNodeId || !reachable.some((node) => node.id === targetNodeId)) {
      setError('没有保存：请选择一个已解锁或已到达的节点。未解锁节点不能作为写入目标。')
      return
    }
    setError('')
    addLedger({
      nodeId: targetNodeId,
      prompt: prompt.trim(),
      referenceRoles: referenceRoles.trim(),
      modelSettings: modelSettings.trim(),
      version: version.trim(),
      resultNote: resultNote.trim(),
      reviewEvidence: reviewEvidence.trim(),
      decision,
    })
    setPrompt('')
    setReferenceRoles('')
    setModelSettings('')
    setVersion('')
    setResultNote('')
    setReviewEvidence('')
    setDecision('pending')
  }

  const targetLabel =
    getTrack(project.track).nodes.find((node) => node.id === targetNodeId)?.shortLabel ?? '未选择'

  return (
    <div className="panel-body">
      <p className="callout">
        对照 creative-production-ledger：每轮记录提示词、参考职责、模型设置、版本、评审与采用决定。保存在浏览器本地，未接入生成平台。
      </p>
      <form className="stack" onSubmit={submit} noValidate>
        <label>
          所属节点
          <select value={targetNodeId} onChange={(e) => setTargetNodeId(e.target.value)}>
            {reachable.map((node) => (
              <option key={node.id} value={node.id}>
                {node.shortLabel} · {node.title}
              </option>
            ))}
          </select>
          <span className="hint compact">默认挂当前正在查看且已解锁的节点（现为「{targetLabel}」）。未解锁节点不会出现在此列表。</span>
        </label>
        <label>
          提示词
          <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </label>
        <label>
          参考职责
          <textarea
            rows={2}
            value={referenceRoles}
            onChange={(e) => setReferenceRoles(e.target.value)}
            placeholder="每条参考只写一个职责，避免静默抢权"
          />
        </label>
        <label>
          模型设置
          <input
            value={modelSettings}
            onChange={(e) => setModelSettings(e.target.value)}
            placeholder="模式、种子、参数；以当时官方文档为准"
          />
        </label>
        <label>
          版本
          <input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="镜次或资产版本号" />
        </label>
        <label>
          生成结果（可后补）
          <textarea rows={2} value={resultNote} onChange={(e) => setResultNote(e.target.value)} />
        </label>
        <label>
          评审证据
          <textarea rows={2} value={reviewEvidence} onChange={(e) => setReviewEvidence(e.target.value)} />
        </label>
        <label>
          采用决定
          <select value={decision} onChange={(e) => setDecision(e.target.value as LedgerDecision)}>
            {DECISIONS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn primary">
          写入所选节点台账
        </button>
      </form>

      <ul className="ledger-list">
        {project.ledger.map((entry) => {
          const node = getTrack(project.track).nodes.find((item) => item.id === entry.nodeId)
          return (
            <li key={entry.id}>
              <div className="skill-head">
                <strong>{node?.shortLabel ?? entry.nodeId}</strong>
                <span className="ver">{entry.version || '未编号'}</span>
              </div>
              <p className="skill-sum">{entry.prompt}</p>
              {entry.referenceRoles && <p className="meta">参考职责：{entry.referenceRoles}</p>}
              {entry.modelSettings && <p className="meta">设置：{entry.modelSettings}</p>}
              {entry.resultNote && <p className="meta">结果：{entry.resultNote}</p>}
              {entry.reviewEvidence && <p className="meta">评审：{entry.reviewEvidence}</p>}
              <label>
                采用决定
                <select
                  value={entry.decision}
                  onChange={(e) => setLedgerDecision(entry.id, e.target.value as LedgerDecision)}
                >
                  {DECISIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </li>
          )
        })}
      </ul>
      {project.ledger.length === 0 && <p className="hint">还没有台账记录。</p>}
    </div>
  )
}
