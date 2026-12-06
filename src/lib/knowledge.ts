import type { KnowledgeCategory, KnowledgeSkill, WorkNode } from '../types'

/** Respects Vite `base` (`/` in dev, `/moke-workbench/` on GitHub Pages). */
function knowledgeUrl(name: string): string {
  const base = import.meta.env.BASE_URL
  return `${base}api/knowledge/${name}`
}

export async function fetchSkills(): Promise<KnowledgeSkill[]> {
  const res = await fetch(knowledgeUrl('skills.json'))
  if (!res.ok) {
    throw new Error(`无法读取本地 Skill 索引（${res.status}）`)
  }
  return (await res.json()) as KnowledgeSkill[]
}

export async function fetchCategories(): Promise<Record<string, KnowledgeCategory>> {
  const res = await fetch(knowledgeUrl('categories.json'))
  if (!res.ok) {
    throw new Error(`无法读取分类索引（${res.status}）`)
  }
  return (await res.json()) as Record<string, KnowledgeCategory>
}

/** Strip version and trailing Chinese / fullwidth labels so scheme names match index slugs. */
export function normalizeSkillKey(raw: string): string {
  let value = raw.trim().toLowerCase()
  const at = value.lastIndexOf('@')
  if (at > 0) value = value.slice(0, at)
  value = value.replace(/[%].*$/, '')
  value = value.replace(/[\u4e00-\u9fff｜|].*$/u, '')
  value = value.replace(/[_/]+/g, '-')
  value = value.replace(/\s+/g, '-')
  value = value.replace(/--+/g, '-')
  value = value.replace(/^skill-/, '')
  if (value.includes('/')) {
    value = value.split('/').filter(Boolean).pop() ?? value
  }
  return value.replace(/^-+|-+$/g, '')
}

const SKILL_ALIASES: Record<string, string[]> = {
  'requirement-brief-builder': [
    'requirement-brief-builder-需求简报构建器',
    'Requirement Brief Builder｜需求简报构建器',
  ],
  'reference-role-planner': ['reference-role-planner-参考职责规划器'],
  'asset-manager': ['asset-manager-素材整理归档'],
  'ai-video-workflow': ['ai-video-workflow-视频生产流程'],
}

function uniqueNonEmpty(keys: string[]): string[] {
  return [...new Set(keys.map((k) => k.trim()).filter((k) => k.length >= 3))]
}

function aliasKeys(key: string): string[] {
  const n = normalizeSkillKey(key)
  const extras = (SKILL_ALIASES[n] ?? []).map(normalizeSkillKey)
  return uniqueNonEmpty([n, ...extras])
}

function skillKeys(skill: KnowledgeSkill): string[] {
  return uniqueNonEmpty([
    normalizeSkillKey(skill.slug || ''),
    normalizeSkillKey(skill.title || ''),
    normalizeSkillKey(skill.id || ''),
    (skill.slug || '').toLowerCase(),
    (skill.title || '').toLowerCase(),
  ])
}

function keysMatch(queryKey: string, skillKey: string): boolean {
  if (!queryKey || !skillKey) return false
  if (queryKey === skillKey) return true
  // Index slugs often append a Chinese label after the English slug.
  if (skillKey.startsWith(`${queryKey}-`) || queryKey.startsWith(`${skillKey}-`)) return true
  return false
}

export function matchSkillByRef(skills: KnowledgeSkill[], ref: string): KnowledgeSkill | undefined {
  const keys = aliasKeys(ref)
  // Prefer exact normalized slug/title hits before looser prefix matches.
  const exact = skills.find((skill) => {
    const sk = skillKeys(skill)
    return keys.some((key) => sk.includes(key))
  })
  if (exact) return exact
  return skills.find((skill) => {
    const sk = skillKeys(skill)
    return keys.some((key) => sk.some((candidate) => keysMatch(key, candidate)))
  })
}

function haystack(skill: KnowledgeSkill): string {
  return [
    skill.title,
    skill.slug,
    skill.summary,
    skill.category,
    skill.id,
    skill.version,
    normalizeSkillKey(skill.slug || ''),
    normalizeSkillKey(skill.title || ''),
  ]
    .filter(Boolean)
    .join('\n')
    .toLowerCase()
}

export function filterSkills(
  skills: KnowledgeSkill[],
  query: string,
  category: string,
  node: WorkNode | null,
  restrictToNode: boolean,
): KnowledgeSkill[] {
  const qRaw = query.trim().toLowerCase()
  const qNorm = qRaw ? normalizeSkillKey(qRaw) : ''
  const keywords = restrictToNode && node ? node.keywords.map((k) => k.toLowerCase()) : []
  const refs = restrictToNode && node ? node.skills : []

  return skills.filter((skill) => {
    if (category && skill.category !== category) return false
    const text = haystack(skill)
    if (qRaw) {
      const byRef = matchSkillByRef([skill], qRaw)
      const hitQuery =
        Boolean(byRef) ||
        text.includes(qRaw) ||
        (qNorm.length >= 3 && text.includes(qNorm))
      if (!hitQuery) return false
    }
    if (restrictToNode && node) {
      const hitRef = refs.some((ref) => matchSkillByRef([skill], ref))
      const hitKw = keywords.some((k) => text.includes(k))
      if (!hitRef && !hitKw) return false
    }
    return true
  })
}

export function recommendedSlugs(node: WorkNode | null): Set<string> {
  if (!node) return new Set()
  const keys = new Set<string>()
  for (const ref of node.skills) {
    for (const key of aliasKeys(ref)) keys.add(key)
  }
  return keys
}

export function parseSkillRef(ref: string): { slug: string; version: string } {
  const at = ref.lastIndexOf('@')
  if (at < 0) return { slug: ref, version: '' }
  return { slug: ref.slice(0, at), version: ref.slice(at + 1) }
}
