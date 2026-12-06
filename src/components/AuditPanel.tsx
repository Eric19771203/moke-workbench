import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { getTrack } from '../data/tracks'
import { defaultWritableNodeId, reachableNodes } from '../lib/gates'
import { useCurrentProject, useWorkbench } from '../state/store'

export function AuditPanel() {
  const project = useCurrentProject()
  const selectedNodeId = useWorkbench((s) => s.selectedNodeId)
  const addAudit = useWorkbench((s) => s.addAudit)
  const addRetro = useWorkbench((s) => s.addRetro)
  const [targetNodeId, setTargetNodeId] = useState('')
  const [identity, setIdentity] = useState('')
  const [space, setSpace] = useState('')
  const [contact, setContact] = useState('')
  const [propHandoff, setPropHandoff] = useState('')
  const [passed, setPassed] = useState(false)
  const [keep, setKeep] = useState('')
  const [failure, setFailure] = useState('')
  const [mechanism, setMechanism] = useState('')
  const [nextChange, setNextChange] = useState('')
  const [doNotChange, setDoNotChange] = useState('')
  const [auditError, setAuditError] = useState('')
  const [retroError, setRetroError] = useState('')

  const reachable = useMemo(() => (project ? reachableNodes(project) : []), [project])
  const defaultId = project ? defaultWritableNodeId(project, selectedNodeId) : ''

  useEffect(() => {
    if (!project) return
    setTargetNodeId((current) => {
      if (selectedNodeId && reachable.some((node) => node.id === selectedNodeId)) {
        return selectedNodeId
      }
      if (current && reachable.some((node) => node.id === current)) return current
      return defaultId
    })
  }, [project, selectedNodeId, defaultId, reachable])

  if (!project) return null

  function submitAudit(event: FormEvent) {
    event.preventDefault()
    const missing: string[] = []
    if (!identity.trim()) missing.push('身份')
    if (!space.trim()) missing.push('空间')
    if (!contact.trim()) missing.push('接触')
    if (!propHandoff.trim()) missing.push('道具交接')
    if (!targetNodeId || !reachable.some((node) => node.id === targetNodeId)) {
      setAuditError('没有保存：请选择一个已解锁或已到达的节点。')
      return
    }
    if (missing.length > 0) {
      setAuditError(`没有保存：还缺 ${missing.join('、')}。`)
      return
    }
    setAuditError('')
    addAudit({
      nodeId: targetNodeId,
      identity: identity.trim(),
      space: space.trim(),
      contact: contact.trim(),
      propHandoff: propHandoff.trim(),
      passed,
    })
    setIdentity('')
    setSpace('')
    setContact('')
    setPropHandoff('')
    setPassed(false)
  }

  function submitRetro(event: FormEvent) {
    event.preventDefault()
    const missing: string[] = []
    if (!keep.trim()) missing.push('保留什么')
    if (!failure.trim()) missing.push('主失败现象')
    if (!mechanism.trim()) missing.push('可能机制层')
    if (!nextChange.trim()) missing.push('下一轮只改什么')
    if (!doNotChange.trim()) missing.push('明确不改什么')
    if (!targetNodeId || !reachable.some((node) => node.id === targetNodeId)) {
      setRetroError('没有保存：请选择一个已解锁或已到达的节点。')
      return
    }
    if (missing.length > 0) {
      setRetroError(`没有保存：还缺 ${missing.join('、')}。`)
      return
    }
    setRetroError('')
    addRetro({
      nodeId: targetNodeId,
      keep: keep.trim(),
      failure: failure.trim(),
      mechanism: mechanism.trim(),
      nextChange: nextChange.trim(),
      doNotChange: doNotChange.trim(),
    })
    setKeep('')
    setFailure('')
    setMechanism('')
    setNextChange('')
    setDoNotChange('')
  }

  return (
    <div className="panel-body">
      <p className="callout">
        连续性审计先验身份、空间、接触与道具交接。失败只改一个机制层：保留什么 → 主失败现象 → 可能机制层 → 下一轮只改什么 → 明确不改什么。
      </p>

      <label>
        所属节点
        <select value={targetNodeId} onChange={(e) => setTargetNodeId(e.target.value)}>
          {reachable.map((node) => (
            <option key={node.id} value={node.id}>
              {node.shortLabel} · {node.title}
            </option>
          ))}
        </select>
      </label>

      <form className="stack" onSubmit={submitAudit} noValidate>
        <h4>连续性审计</h4>
        <label>
          身份
          <textarea rows={2} value={identity} onChange={(e) => setIdentity(e.target.value)} />
        </label>
        <label>
          空间
          <textarea rows={2} value={space} onChange={(e) => setSpace(e.target.value)} />
        </label>
        <label>
          接触
          <textarea rows={2} value={contact} onChange={(e) => setContact(e.target.value)} />
        </label>
        <label>
          道具交接
          <textarea rows={2} value={propHandoff} onChange={(e) => setPropHandoff(e.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={passed} onChange={(e) => setPassed(e.target.checked)} />
          本轮审计通过
        </label>
        {auditError && <p className="form-error">{auditError}</p>}
        <button type="submit" className="btn primary">
          记录审计
        </button>
      </form>

      <form className="stack" onSubmit={submitRetro} noValidate>
        <h4>单变量复盘</h4>
        <label>
          保留什么
          <textarea rows={2} value={keep} onChange={(e) => setKeep(e.target.value)} />
        </label>
        <label>
          主失败现象
          <textarea rows={2} value={failure} onChange={(e) => setFailure(e.target.value)} />
        </label>
        <label>
          可能机制层
          <textarea rows={2} value={mechanism} onChange={(e) => setMechanism(e.target.value)} />
        </label>
        <label>
          下一轮只改什么
          <textarea rows={2} value={nextChange} onChange={(e) => setNextChange(e.target.value)} />
        </label>
        <label>
          明确不改什么
          <textarea rows={2} value={doNotChange} onChange={(e) => setDoNotChange(e.target.value)} />
        </label>
        {retroError && <p className="form-error">{retroError}</p>}
        <button type="submit" className="btn primary">
          记录复盘
        </button>
      </form>

      <h4>已记录</h4>
      <ul className="ledger-list">
        {project.audits.map((item) => {
          const node = getTrack(project.track).nodes.find((n) => n.id === item.nodeId)
          return (
            <li key={item.id}>
              <strong>
                审计 · {node?.shortLabel ?? item.nodeId} · {item.passed ? '通过' : '未过'}
              </strong>
              <p className="meta">身份：{item.identity}</p>
              <p className="meta">空间：{item.space}</p>
              <p className="meta">接触：{item.contact}</p>
              <p className="meta">道具：{item.propHandoff}</p>
            </li>
          )
        })}
        {project.retrospectives.map((item) => {
          const node = getTrack(project.track).nodes.find((n) => n.id === item.nodeId)
          return (
            <li key={item.id}>
              <strong>单变量复盘 · {node?.shortLabel ?? item.nodeId}</strong>
              <p className="meta">保留：{item.keep}</p>
              <p className="meta">失败：{item.failure}</p>
              <p className="meta">机制层：{item.mechanism}</p>
              <p className="meta">只改：{item.nextChange}</p>
              <p className="meta">不改：{item.doNotChange}</p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
