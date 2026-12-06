import { useEffect, useMemo, useState } from 'react'
import { getTrack } from '../data/tracks'
import {
  fetchCategories,
  fetchSkills,
  filterSkills,
  matchSkillByRef,
  normalizeSkillKey,
  parseSkillRef,
  recommendedSlugs,
} from '../lib/knowledge'
import { useCurrentProject, useWorkbench } from '../state/store'
import type { KnowledgeSkill } from '../types'

export function KnowledgePanel() {
  const project = useCurrentProject()
  const selectedNodeId = useWorkbench((s) => s.selectedNodeId)
  const lockSkill = useWorkbench((s) => s.lockSkill)
  const unlockSkill = useWorkbench((s) => s.unlockSkill)
  const [skills, setSkills] = useState<KnowledgeSkill[] | null>(null)
  const [categories, setCategories] = useState<string[]>([])
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [restrictToNode, setRestrictToNode] = useState(true)

  const node = project ? getTrack(project.track).nodes.find((item) => item.id === selectedNodeId) ?? null : null

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchSkills(), fetchCategories()])
      .then(([list, cats]) => {
        if (cancelled) return
        setSkills(list)
        setCategories(Object.keys(cats).sort())
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '读取索引失败')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const recommended = useMemo(() => recommendedSlugs(node), [node])
  const results = useMemo(() => {
    if (!skills) return []
    return filterSkills(skills, query, category, node, restrictToNode).slice(0, 80)
  }, [skills, query, category, node, restrictToNode])

  return (
    <div className="panel-body">
      <p className="callout">
        只读检索 Skill 索引。已发布站点使用仓库内快照；本机存在{' '}
        <code>/workspace/moke-knowledge/index/</code> 时，开发与预览优先读该目录。不安装、不执行任何 Skill 包。
        MCP 校验（search_materials → get_material 锁定 version）第一期尚未接入，调用仍走现有助手。
      </p>
      {error && <p className="form-error">{error}</p>}
      {!skills && !error && <p className="hint">正在读取本地索引…</p>}
      {skills && (
        <>
          <p className="meta">索引中共 {skills.length} 条 Skill。当前列表最多显示 80 条。</p>
          <label>
            关键词
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="名称、摘要、slug，或 requirement-brief-builder@1.0.0…"
            />
          </label>
          <label>
            分类
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">全部分类</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={restrictToNode}
              onChange={(e) => setRestrictToNode(e.target.checked)}
            />
            按当前节点关键词与推荐 Skill 过滤
          </label>
          {node && (
            <div className="rec-list">
              <h4>本节点推荐（方案锁定版本）</h4>
              <ul>
                {node.skills.map((ref) => {
                  const { version } = parseSkillRef(ref)
                  const found = matchSkillByRef(skills, ref)
                  const mismatch = found && found.version !== version
                  return (
                    <li key={ref}>
                      <code>{ref}</code>
                      {found ? (
                        <span className={mismatch ? 'warn' : 'ok'}>
                          命中 {found.title} · 索引 v{found.version}
                          {mismatch ? '（与推荐版本不同，锁定时以索引为准并请助手复核）' : '（版本一致）'}
                        </span>
                      ) : (
                        <span className="warn">索引未命中同名条目</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          <ul className="skill-list">
            {results.map((skill) => {
              const isRec =
                recommended.has(normalizeSkillKey(skill.slug || '')) ||
                recommended.has(normalizeSkillKey(skill.title || '')) ||
                Boolean(node && node.skills.some((ref) => matchSkillByRef([skill], ref)))
              const locked = project?.lockedSkills.some(
                (item) => item.skillId === skill.id && item.nodeId === (node?.id ?? ''),
              )
              return (
                <li key={skill.id} className={isRec ? 'is-rec' : ''}>
                  <div className="skill-head">
                    <strong>{skill.title}</strong>
                    <span className="ver">v{skill.version}</span>
                  </div>
                  <p className="skill-meta">
                    {skill.category}
                    {skill.author?.name ? ` · ${skill.author.name}` : ''}
                    {skill.trust ? ` · ${skill.trust}` : ''}
                    {skill.slug ? ` · ${skill.slug}` : ''}
                    {isRec ? ' · 推荐' : ''}
                  </p>
                  <p className="skill-sum">{skill.summary}</p>
                  {node && project && (
                    <button
                      type="button"
                      className="btn slim"
                      onClick={() =>
                        locked
                          ? unlockSkill(skill.id, node.id)
                          : lockSkill({
                              nodeId: node.id,
                              skillId: skill.id,
                              title: skill.title,
                              version: skill.version,
                            })
                      }
                    >
                      {locked ? '取消锁定' : '锁定此版本'}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          {results.length === 0 && <p className="hint">没有匹配的条目。可关掉节点过滤或换关键词。</p>}
        </>
      )}
    </div>
  )
}
