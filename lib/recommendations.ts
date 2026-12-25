import type { Job } from '@/types'

interface SwipeRecord {
  jobId: string
  action: 'skip' | 'apply'
  timestamp: string
}

export interface UserPreferences {
  likedSkills: Record<string, number>
  skippedSkills: Record<string, number>
  likedTitleWords: Record<string, number>
  skippedTitleWords: Record<string, number>
  skippedCompanies: Set<string>
  preferredLocationType: 'remote' | 'hybrid' | 'onsite' | null
  totalSwipes: number
}

const STOP_WORDS = new Set(['data', 'engineer', 'senior', 'staff', 'principal', 'the', 'and', 'for', 'with'])

function titleWords(title: string): string[] {
  return title.toLowerCase().split(/[\s\-–/,]+/).filter(w => w.length > 2 && !STOP_WORDS.has(w))
}

export function buildPreferences(swipes: SwipeRecord[], allJobs: Job[]): UserPreferences {
  const jobMap = new Map(allJobs.map(j => [j.id, j]))
  const prefs: UserPreferences = {
    likedSkills: {},
    skippedSkills: {},
    likedTitleWords: {},
    skippedTitleWords: {},
    skippedCompanies: new Set(),
    preferredLocationType: null,
    totalSwipes: swipes.length,
  }

  let remoteCount = 0, onsiteCount = 0

  for (const swipe of swipes) {
    const job = jobMap.get(swipe.jobId)
    if (!job) continue

    const liked = swipe.action === 'apply'
    const skillMap = liked ? prefs.likedSkills : prefs.skippedSkills
    const titleMap = liked ? prefs.likedTitleWords : prefs.skippedTitleWords

    for (const skill of job.skills) {
      const s = skill.toLowerCase()
      skillMap[s] = (skillMap[s] || 0) + 1
    }
    for (const word of titleWords(job.title)) {
      titleMap[word] = (titleMap[word] || 0) + 1
    }

    if (liked) {
      if (job.locationType === 'remote') remoteCount++
      else onsiteCount++
    } else {
      prefs.skippedCompanies.add(job.company)
    }
  }

  if (remoteCount > onsiteCount * 1.5) prefs.preferredLocationType = 'remote'
  else if (onsiteCount > remoteCount * 1.5) prefs.preferredLocationType = 'onsite'

  return prefs
}

export function computeRecommendationScore(job: Job, prefs: UserPreferences, baseMatchScore: number): number {
  if (prefs.totalSwipes < 3) return baseMatchScore  // not enough data yet

  let recScore = 0

  // Skill-based: +3 per liked skill, -1 per skipped skill
  for (const skill of job.skills) {
    const s = skill.toLowerCase()
    recScore += (prefs.likedSkills[s] || 0) * 3
    recScore -= (prefs.skippedSkills[s] || 0) * 1
  }

  // Title-based: +5 per liked keyword, -2 per skipped keyword
  for (const word of titleWords(job.title)) {
    recScore += (prefs.likedTitleWords[word] || 0) * 5
    recScore -= (prefs.skippedTitleWords[word] || 0) * 2
  }

  // Location preference bonus
  if (prefs.preferredLocationType && job.locationType === prefs.preferredLocationType) {
    recScore += 4
  }

  // Skipped company penalty
  if (prefs.skippedCompanies.has(job.company)) {
    recScore -= 20
  }

  // Clamp recScore to ±25 and add to base
  const clamped = Math.max(-25, Math.min(25, recScore))
  return Math.round(Math.min(99, Math.max(1, baseMatchScore + clamped)))
}

export function getReason(job: Job, prefs: UserPreferences): string | null {
  if (prefs.totalSwipes < 3) return null

  const topLikedSkill = job.skills.find(s => (prefs.likedSkills[s.toLowerCase()] || 0) >= 2)
  if (topLikedSkill) return `Based on your interest in ${topLikedSkill}`

  const topWord = titleWords(job.title).find(w => (prefs.likedTitleWords[w] || 0) >= 2)
  if (topWord) return `Matches your preference for ${topWord} roles`

  if (prefs.preferredLocationType && job.locationType === prefs.preferredLocationType) {
    return `Matches your ${prefs.preferredLocationType} preference`
  }

  return null
}
