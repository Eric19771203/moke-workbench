import { useMemo, useState, type FormEvent } from 'react'
import { TRACKS } from '../data/tracks'
import { briefFactsComplete } from '../lib/gates'
import { useWorkbench } from '../state/store'
import { EMPTY_BRIEF, FACT_FIELDS, type BriefFacts, type TrackId } from '../types'

export function ProjectSetup({ onCancel }: { onCancel?: () => void }) {
  const createProject = useWorkbench((s) => s.createProject)
  const projects = useWorkbench((s) => s.projects)
  const selectProject = useWorkbench((s) => s.selectProject)

  const [name, setName] = useState('')
  const [durationMin, setDurationMin] = useState(12)
  const [track, setTrack] = useState<TrackId>('live')
  const [facts, setFacts] = useState<BriefFacts>({ ...EMPTY_BRIEF })
  const [assumptionsNoted, setAssumptionsNoted] = useState(false)
  const [riskNote, setRiskNote] = useState('')
  const [aspectRatio, setAspectRatio] = useState('')
  const [generationPlatform, setGenerationPlatform] = useState('')
  const [error, setError] = useState('')

  const factsOk = useMemo(() => briefFactsComplete(facts), [facts])
  const assumptionOk = assumptionsNoted && riskNote.trim().length > 0

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('请填写项目名称。')
      return
    }
    if (durationMin < 5 || durationMin > 30) {
      setError('时长须在 5 到 30 分钟之间。')
      return
    }
    setError('')
    createProject({
      name,
      durationMin,
      track,
      briefFacts: facts,
      assumptionsNoted,
      riskNote,
      aspectRatio,
      generationPlatform,
    })
  }

  return (
    <div className="setup-page">
      <div className="setup-panel">
        <header className="setup-hero">
          <p className="eyebrow">Moke 内容生产工作台</p>
          <h1>建立第一期项目</h1>
          <p className="lede">
            面向 5 到 30 分钟的超创短剧或电影短片，冲高质量成片。高可辨识的视觉与故事性是第一生产力，电影级光影、声效、特技为它们服务。
          </p>
        </header>

        {projects.length > 0 && (
          <section className="setup-existing">
            <h2>已有项目</h2>
            <ul>
              {projects.map((project) => (
                <li key={project.id}>
                  <button type="button" className="linkish" onClick={() => selectProject(project.id)}>
                    {project.name}
                    <span>
                      {TRACKS[project.track].name} · {project.durationMin} 分钟
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <form className="setup-form" onSubmit={submit}>
          <label>
            项目名称
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：雨夜归途" autoFocus />
          </label>

          <div className="row-2">
            <label>
              成片时长（分钟）
              <input
                type="number"
                min={5}
                max={30}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
              />
            </label>
            <label>
              画幅（本项确认）
              <input
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                placeholder="例如 2.39:1 或 16:9，先空着也可"
              />
            </label>
          </div>

          <fieldset>
            <legend>制作轨道</legend>
            {(Object.values(TRACKS) as typeof TRACKS.live[]).map((def) => (
              <label key={def.id} className={`track-card ${track === def.id ? 'is-on' : ''}`}>
                <input
                  type="radio"
                  name="track"
                  value={def.id}
                  checked={track === def.id}
                  onChange={() => setTrack(def.id)}
                />
                <span>
                  <strong>{def.name}</strong>
                  <em>{def.nodeCount} 个节点 · {def.handbook}</em>
                  {def.summary}
                </span>
              </label>
            ))}
          </fieldset>

          <label>
            生成平台（本项确认，不写死工具链）
            <input
              value={generationPlatform}
              onChange={(e) => setGenerationPlatform(e.target.value)}
              placeholder="按本项目确认；Seedance 仅按需，不作唯一生成器"
            />
          </label>

          <fieldset>
            <legend>Brief 五事实</legend>
            <p className="hint">
              Phase 0 要求五事实齐全，或已显式标注假设与风险。建项时可先占位，稍后再补。
            </p>
            {FACT_FIELDS.map((field) => (
              <label key={field.key}>
                {field.label}
                <textarea
                  rows={2}
                  value={facts[field.key]}
                  onChange={(e) => setFacts({ ...facts, [field.key]: e.target.value })}
                  placeholder={field.hint}
                />
              </label>
            ))}
            <label className="check">
              <input
                type="checkbox"
                checked={assumptionsNoted}
                onChange={(e) => setAssumptionsNoted(e.target.checked)}
              />
              五事实尚未齐全，已显式标注假设与风险
            </label>
            {assumptionsNoted && (
              <label>
                假设与风险
                <textarea
                  rows={2}
                  value={riskNote}
                  onChange={(e) => setRiskNote(e.target.value)}
                  placeholder="写清哪些是假设、哪些待确认、风险是什么"
                />
              </label>
            )}
            <p className={`hint ${factsOk || assumptionOk ? 'ok' : ''}`}>
              {factsOk ? '五事实已齐全。' : assumptionOk ? '已标注假设与风险。' : '五事实仍是占位，稍后在节点 0 / 01 补齐。'}
            </p>
          </fieldset>

          {error && <p className="form-error">{error}</p>}

          <div className="setup-actions">
            <button type="submit" className="btn primary">
              建立项目并打开工作台
            </button>
            {onCancel && (
              <button type="button" className="btn" onClick={onCancel}>
                取消
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
