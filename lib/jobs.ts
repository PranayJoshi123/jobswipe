import type { Job, ATSType, LocationType, JobType } from '@/types'

function detectATS(url: string): ATSType {
  if (!url) return 'other'
  if (url.startsWith('mailto:')) return 'email'
  if (url.includes('myworkdayjobs.com') || url.includes('workday.com')) return 'workday'
  if (url.includes('greenhouse.io')) return 'greenhouse'
  if (url.includes('lever.co')) return 'lever'
  if (url.includes('ashbyhq.com')) return 'ashby'
  if (url.includes('icims.com')) return 'icims'
  return 'other'
}

function normalizeJobType(raw: string): JobType {
  const r = (raw || '').toUpperCase()
  if (r.includes('PART')) return 'part-time'
  if (r.includes('CONTRACT') || r.includes('FREELANCE')) return 'contract'
  if (r.includes('INTERN')) return 'internship'
  return 'full-time'
}

function normalizeLocation(raw: string, isRemote: boolean): LocationType {
  if (isRemote) return 'remote'
  const r = (raw || '').toLowerCase()
  if (r.includes('hybrid')) return 'hybrid'
  return 'onsite'
}

// ─── JSearch (RapidAPI) ───────────────────────────────────────────────────────
export async function fetchFromJSearch(query: string, location?: string): Promise<Job[]> {
  const apiKey = process.env.RAPIDAPI_KEY
  if (!apiKey) return []

  const params = new URLSearchParams({
    query: location ? `${query} in ${location}` : query,
    page: '1',
    num_pages: '2',
    date_posted: 'month',
  })

  const res = await fetch(`https://jsearch.p.rapidapi.com/search?${params}`, {
    headers: {
      'X-RapidAPI-Key': apiKey,
      'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
    },
    next: { revalidate: 3600 },
  })

  if (!res.ok) return []
  const data = await res.json()

  return (data.data || []).map((j: Record<string, unknown>) => {
    const salary =
      j.job_min_salary || j.job_max_salary
        ? {
            min: Number(j.job_min_salary || 0),
            max: Number(j.job_max_salary || 0),
            currency: String(j.job_salary_currency || 'USD'),
            period: String(j.job_salary_period || 'yearly').toLowerCase() as 'yearly' | 'monthly' | 'hourly',
          }
        : undefined

    const city = j.job_city ? String(j.job_city) : ''
    const state = j.job_state ? String(j.job_state) : ''
    const country = j.job_country ? String(j.job_country) : ''
    const locationStr = [city, state, country].filter(Boolean).join(', ')

    const applyUrl = String(j.job_apply_link || '')

    return {
      id: `jsearch-${j.job_id}`,
      title: String(j.job_title || ''),
      company: String(j.employer_name || ''),
      companyLogo: j.employer_logo ? String(j.employer_logo) : undefined,
      location: locationStr || (j.job_is_remote ? 'Remote' : 'Unknown'),
      locationType: normalizeLocation(locationStr, Boolean(j.job_is_remote)),
      salary,
      jobType: normalizeJobType(String(j.job_employment_type || '')),
      description: String(j.job_description || '').slice(0, 2000),
      requirements: (j.job_highlights as Record<string, string[]> | undefined)?.Responsibilities || [],
      skills: (j.job_required_skills as string[] | undefined) || extractSkills(String(j.job_description || '')),
      applyUrl,
      atsType: detectATS(applyUrl),
      postedAt: String(j.job_posted_at_datetime_utc || new Date().toISOString()),
      source: 'jsearch',
    } satisfies Job
  })
}

// ─── Remotive (free, no key) ──────────────────────────────────────────────────
export async function fetchFromRemotive(category = 'data'): Promise<Job[]> {
  try {
    const res = await fetch(
      `https://remotive.com/api/remote-jobs?category=${encodeURIComponent(category)}&limit=40`,
      { next: { revalidate: 3600 } }
    )
    if (!res.ok) return []
    const data = await res.json()

    return (data.jobs || []).map((j: Record<string, unknown>) => {
      const applyUrl = String(j.url || '')
      return {
        id: `remotive-${j.id}`,
        title: String(j.title || ''),
        company: String(j.company_name || ''),
        companyLogo: j.company_logo ? String(j.company_logo) : undefined,
        location: 'Remote',
        locationType: 'remote' as LocationType,
        salary: undefined,
        jobType: 'full-time' as JobType,
        description: String(j.description || '').replace(/<[^>]+>/g, '').slice(0, 2000),
        requirements: [],
        skills: extractSkills(String(j.tags || '') + ' ' + String(j.description || '')),
        applyUrl,
        atsType: detectATS(applyUrl),
        postedAt: String(j.publication_date || new Date().toISOString()),
        source: 'remotive',
      } satisfies Job
    })
  } catch {
    return []
  }
}

// ─── Skill extractor ─────────────────────────────────────────────────────────
const KNOWN_SKILLS = [
  'Python', 'Scala', 'Java', 'SQL', 'PySpark', 'Spark', 'Kafka', 'Kinesis',
  'Airflow', 'Databricks', 'Snowflake', 'dbt', 'DBT', 'Redshift', 'BigQuery',
  'AWS', 'GCP', 'Azure', 'EMR', 'S3', 'Glue', 'Athena', 'Lambda', 'Terraform',
  'Kubernetes', 'Docker', 'Hive', 'Presto', 'Hadoop', 'HDFS', 'Delta Lake',
  'DynamoDB', 'MongoDB', 'PostgreSQL', 'MySQL', 'Pandas', 'NumPy', 'React',
  'TypeScript', 'JavaScript', 'Node.js', 'FastAPI', 'Django', 'Flask',
  'CI/CD', 'Jenkins', 'GitHub Actions', 'Agile', 'Scrum', 'GDPR',
]

export function extractSkills(text: string): string[] {
  const found = new Set<string>()
  for (const skill of KNOWN_SKILLS) {
    if (new RegExp(`\\b${skill}\\b`, 'i').test(text)) found.add(skill)
  }
  return Array.from(found).slice(0, 12)
}

// ─── Match score ──────────────────────────────────────────────────────────────
export function computeMatchScore(jobSkills: string[], userSkills: string[]): number {
  if (!jobSkills.length) return 60
  const userSet = new Set(userSkills.map(s => s.toLowerCase()))
  const matches = jobSkills.filter(s => userSet.has(s.toLowerCase())).length
  return Math.round(Math.min(99, 40 + (matches / jobSkills.length) * 60))
}
