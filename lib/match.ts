import { query } from './db'
import { SKILLS } from './skills'
import type { Job, RankedJob, UserProfile } from '@/types'
import type { User } from './auth'

type JobMeta = Omit<Job, 'description'>
const INDIA = /\b(india|bengaluru|bangalore|mumbai|pune|hyderabad|chennai|gurgaon|gurugram|noida|delhi|kolkata|ahmedabad)\b/i

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function locationBoost(job: JobMeta, profile: UserProfile): number {
  const parts = profile.location.toLowerCase().split(',').map(p => p.trim()).filter(p => p.length > 2)
  if (!parts.length) return 0
  const where = job.location.toLowerCase()
  const sameCountry = where.includes(parts[parts.length - 1]) || (INDIA.test(profile.location) && INDIA.test(where))
  if (parts.length > 1 && where.includes(parts[0])) return 30
  if (sameCountry) return 25
  return /anywhere|worldwide/.test(where) ? 20 : 0
}

function roleBoost(title: string, role: string): number {
  const words = role.toLowerCase().split(/[^a-z0-9+#]+/).filter(w => w.length > 1 && !/^(senior|sr|junior|jr|lead|staff|principal|associate|of|and)$/.test(w))
  if (!words.length) return 0
  const inTitle = new Set(title.toLowerCase().split(/[^a-z0-9+#]+/))
  // Squared so "Sales Engineer" gets far less than half the credit of "Data Engineer".
  return Math.round(50 * (words.filter(w => inTitle.has(w)).length / words.length) ** 2)
}

export async function rankJobs(user: User, limit: number): Promise<{ jobs: RankedJob[]; total: number }> {
  const { profile } = user
  const wanted = new Set(profile.skills.map(s => s.toLowerCase()))
  if (!wanted.size) return { jobs: [], total: 0 }

  const [rows, swipes] = await Promise.all([
    query<{ meta: JobMeta }>('SELECT meta FROM jobs WHERE NOT EXISTS (SELECT 1 FROM swipes s WHERE s.user_id = $1 AND s.job_id = jobs.id)', [user.id]),
    query<{ action: string; skills: string[]; company: string }>('SELECT action, skills, company FROM swipes WHERE user_id = $1 ORDER BY at DESC LIMIT 200', [user.id]),
  ])

  // Skills the user typed in themselves aren't tagged at import time, so look them up in the descriptions.
  const known = new Set(SKILLS.map(s => s.toLowerCase()))
  const custom = new Map<string, string[]>()
  for (const skill of profile.skills.filter(s => !known.has(s.toLowerCase()))) {
    const hits = await query<{ id: string }>('SELECT id FROM jobs WHERE description ~* $1', [`(^|[^[:alnum:]])${escapeRegex(skill)}($|[^[:alnum:]])`])
    for (const { id } of hits) custom.set(id, [...(custom.get(id) ?? []), skill])
  }

  const taste = new Map<string, number>()
  const skippedCompanies = new Map<string, number>()
  for (const s of swipes) {
    for (const skill of s.skills) taste.set(skill, (taste.get(skill) ?? 0) + (s.action === 'apply' ? 1 : -0.3))
    if (s.action === 'skip') skippedCompanies.set(s.company, (skippedCompanies.get(s.company) ?? 0) + 1)
  }

  const minMatches = wanted.size >= 3 ? 2 : 1
  const ranked = rows.flatMap(({ meta }) => {
    const extra = custom.get(meta.id) ?? []
    const skills = [...meta.skills, ...extra]
    const matchedSkills = [...meta.skills.filter(s => wanted.has(s.toLowerCase())), ...extra]
    if (matchedSkills.length < minMatches) return []
    // Short lists count as 4 so two out of two isn't "100%"; long ones as 8 since no one needs all 20 listed skills.
    const matchScore = Math.min(100, Math.round(100 * matchedSkills.length / Math.min(8, Math.max(skills.length, 4))))
    const learned = swipes.length >= 3 ? skills.reduce((sum, s) => sum + (taste.get(s) ?? 0), 0) : 0
    const rank = matchScore + Math.min(matchedSkills.length, 8) * 3
      + roleBoost(meta.title, profile.currentRole) + locationBoost(meta, profile)
      + Math.max(-15, Math.min(15, learned)) - Math.min(20, 4 * (skippedCompanies.get(meta.company) ?? 0))
    const favourite = matchedSkills.filter(s => (taste.get(s) ?? 0) >= 2).sort((a, b) => taste.get(b)! - taste.get(a)!)[0]
    const recommendedBecause = swipes.length >= 3 && favourite ? `You keep swiping right on ${favourite} jobs` : null
    return [{ meta: { ...meta, skills }, matchedSkills, matchScore, rank, recommendedBecause }]
  }).sort((a, b) => b.rank - a.rank)

  // Spread companies out so one employer with many openings doesn't fill the whole deck.
  const seen = new Map<string, number>()
  for (const r of ranked) {
    const n = seen.get(r.meta.company) ?? 0
    seen.set(r.meta.company, n + 1)
    r.rank -= n * 5
  }
  const top = ranked.sort((a, b) => b.rank - a.rank).slice(0, limit)

  const descriptions = new Map((await query<{ id: string; description: string }>(
    'SELECT id, description FROM jobs WHERE id IN (SELECT jsonb_array_elements_text($1::jsonb))', [JSON.stringify(top.map(t => t.meta.id))]
  )).map(d => [d.id, d.description]))

  return {
    total: ranked.length,
    jobs: top.map(({ meta, matchedSkills, matchScore, recommendedBecause }) => ({
      ...meta, description: descriptions.get(meta.id) ?? '', matchedSkills, matchScore, recommendedBecause,
    })),
  }
}

export async function getJob(id: string): Promise<Job | null> {
  const [row] = await query<{ meta: JobMeta; description: string }>('SELECT meta, description FROM jobs WHERE id = $1', [id])
  return row ? { ...row.meta, description: row.description } : null
}
