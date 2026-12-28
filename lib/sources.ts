import type { ATSType, Job, JobType, LocationType } from '@/types'
import { extractSkills } from './skills'

const GREENHOUSE: Record<string, string> = {
  stripe: 'Stripe', databricks: 'Databricks', airbnb: 'Airbnb', coinbase: 'Coinbase', robinhood: 'Robinhood',
  datadog: 'Datadog', cloudflare: 'Cloudflare', figma: 'Figma', discord: 'Discord', reddit: 'Reddit',
  instacart: 'Instacart', lyft: 'Lyft', pinterest: 'Pinterest', mongodb: 'MongoDB', elastic: 'Elastic',
  gitlab: 'GitLab', groww: 'Groww', druva: 'Druva', rubrik: 'Rubrik', anthropic: 'Anthropic',
  scaleai: 'Scale AI', brex: 'Brex', affirm: 'Affirm', okta: 'Okta', twilio: 'Twilio',
  dropbox: 'Dropbox', asana: 'Asana', airtable: 'Airtable',
}
const LEVER: Record<string, string> = {
  palantir: 'Palantir', meesho: 'Meesho', cred: 'CRED', paytm: 'Paytm', zoox: 'Zoox', binance: 'Binance',
}
const ASHBY: Record<string, string> = {
  snowflake: 'Snowflake', notion: 'Notion', ramp: 'Ramp', linear: 'Linear', cohere: 'Cohere', supabase: 'Supabase',
}
// Most Workday sites put a bot challenge in front of server requests, which we respect. These three accept them;
// openings at other Workday employers come through JSearch.
const WORKDAY: [tenant: string, host: string, site: string, name: string][] = [
  ['salesforce', 'wd12', 'External_Career_Site', 'Salesforce'],
  ['capitalone', 'wd12', 'Capital_One', 'Capital One'],
  ['expedia', 'wd108', 'search', 'Expedia Group'],
]
const WORKDAY_JOBS_PER_COMPANY = 20
const WORKDAY_DELAY_MS = 200

export interface Source {
  key: string
  fetch: () => Promise<Job[]>
}

type Raw = Record<string, unknown>

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(40000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json() as Promise<T>
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', bull: '•', hellip: '…' }
function decode(s: string): string {
  return s.replace(/&(#x?[\da-f]+|\w+);/gi, (whole, e: string) => {
    if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? whole
    const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
  })
}
export function htmlToText(html: string): string {
  return decode(html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/\s*\n\s*/g, ' ')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<br\s*\/?>|<\/(p|div|h\d|ul|ol)>/gi, '\n')
    .replace(/<[^>]+>/g, ''))
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function detectATS(url: string): ATSType {
  if (/myworkdayjobs\.com/.test(url)) return 'workday'
  if (/greenhouse\.io/.test(url)) return 'greenhouse'
  if (/lever\.co/.test(url)) return 'lever'
  if (/ashbyhq\.com/.test(url)) return 'ashby'
  if (/icims\.com/.test(url)) return 'icims'
  return 'other'
}
function jobType(raw: unknown): JobType {
  const r = String(raw ?? '').toLowerCase()
  if (r.includes('part')) return 'part-time'
  if (/contract|freelance|temporary/.test(r)) return 'contract'
  if (r.includes('intern')) return 'internship'
  return 'full-time'
}
function locationType(raw: string): LocationType {
  if (/remote/i.test(raw)) return 'remote'
  return /hybrid/i.test(raw) ? 'hybrid' : 'onsite'
}
function money(min: unknown, max: unknown, currency: unknown, period: unknown): string | undefined {
  if (!min && !max) return undefined
  const f = (n: unknown) => Number(n) >= 1000 ? `${Math.round(Number(n) / 1000)}k` : String(n)
  const range = [min, max].filter(Boolean).map(f).join(' – ')
  return `${currency ?? ''} ${range}${/hour/i.test(String(period)) ? ' /hr' : /month/i.test(String(period)) ? ' /mo' : ''}`.trim()
}
function build(job: Omit<Job, 'skills'>): Job {
  return { ...job, skills: extractSkills(`${job.title}\n${job.description}`, job.company) }
}

async function greenhouse(board: string, company: string): Promise<Job[]> {
  const data = await getJson<{ jobs: Raw[] }>(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`)
  return data.jobs.map(j => {
    const location = String((j.location as Raw | null)?.name ?? '')
    return build({
      id: `greenhouse-${board}-${j.id}`,
      title: String(j.title).trim(), company, location, locationType: locationType(location),
      jobType: jobType(/\bintern(ship)?\b/i.test(String(j.title)) ? 'intern' : ''),
      description: htmlToText(decode(String(j.content ?? ''))),
      applyUrl: `https://job-boards.greenhouse.io/embed/job_app?for=${board}&token=${j.id}`,
      careersUrl: String(j.absolute_url), atsType: 'greenhouse',
      postedAt: String(j.first_published ?? j.updated_at), source: 'greenhouse',
    })
  })
}

async function lever(site: string, company: string): Promise<Job[]> {
  const data = await getJson<Raw[]>(`https://api.lever.co/v0/postings/${site}?mode=json`)
  return data.map(j => {
    const cat = (j.categories ?? {}) as Raw
    const pay = j.salaryRange as Raw | undefined
    const lists = ((j.lists ?? []) as Raw[]).map(l => `${l.text}\n${htmlToText(String(l.content))}`)
    const location = String(cat.location ?? '')
    return build({
      id: `lever-${site}-${j.id}`,
      title: String(j.text).trim(), company, location, locationType: locationType(`${j.workplaceType ?? ''} ${location}`),
      salaryText: pay && money(pay.min, pay.max, pay.currency, pay.interval), jobType: jobType(cat.commitment),
      description: [String(j.descriptionPlain ?? ''), ...lists, String(j.additionalPlain ?? '')].join('\n\n').trim(),
      applyUrl: String(j.applyUrl), careersUrl: String(j.hostedUrl), atsType: 'lever',
      postedAt: new Date(Number(j.createdAt)).toISOString(), source: 'lever',
    })
  })
}

async function ashby(board: string, company: string): Promise<Job[]> {
  const data = await getJson<{ jobs: Raw[] }>(`https://api.ashbyhq.com/posting-api/job-board/${board}?includeCompensation=true`)
  return data.jobs.filter(j => j.isListed !== false).map(j => {
    const pay = j.compensation as Raw | undefined
    const location = String(j.location ?? '')
    return build({
      id: `ashby-${board}-${j.id}`,
      title: String(j.title).trim(), company, location,
      locationType: j.isRemote ? 'remote' : locationType(`${j.workplaceType ?? ''} ${location}`),
      salaryText: pay?.scrapeableCompensationSalarySummary ? String(pay.scrapeableCompensationSalarySummary) : undefined,
      jobType: jobType(j.employmentType), description: String(j.descriptionPlain ?? ''),
      applyUrl: String(j.applyUrl), careersUrl: String(j.jobUrl), atsType: 'ashby',
      postedAt: String(j.publishedAt), source: 'ashby',
    })
  })
}

async function workday([tenant, host, site, company]: typeof WORKDAY[number], search: string, country: string): Promise<Job[]> {
  const origin = `https://${tenant}.${host}.myworkdayjobs.com`
  const api = `${origin}/wday/cxs/${tenant}/${site}`
  const find = async (searchText: string) => (await getJson<{ jobPostings: Raw[] }>(`${api}/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ appliedFacets: {}, limit: 20, offset: 0, searchText }),
  })).jobPostings.filter(p => p.externalPath)
  const words = search.split(' ')
  const relevance = (p: Raw) => words.filter(w => String(p.title).toLowerCase().includes(w)).length
  const byRelevance = (x: Raw, y: Raw) => relevance(y) - relevance(x)
  // General results are mostly US openings, so ones in the user's country get up to half the places.
  const nearby = country ? (await find(`${search} ${country}`)).sort(byRelevance).slice(0, WORKDAY_JOBS_PER_COMPANY / 2) : []
  const taken = new Set(nearby.map(p => p.externalPath))
  const anywhere = (await find(search)).filter(p => !taken.has(p.externalPath)).sort(byRelevance)
  const best = [...nearby, ...anywhere].slice(0, WORKDAY_JOBS_PER_COMPANY)

  const jobs: Job[] = []
  for (const p of best) {
    // One request at a time, to stay light on the career site.
    await new Promise(resolve => setTimeout(resolve, WORKDAY_DELAY_MS))
    const { jobPostingInfo: j } = await getJson<{ jobPostingInfo: Raw }>(`${api}${p.externalPath}`)
    const country = String((j.country as Raw | undefined)?.descriptor ?? '')
    const places = [j.location, ...((j.additionalLocations ?? []) as string[])].filter(Boolean).join(' · ')
    const location = country && !places.includes(country) ? `${places}, ${country}` : places
    const url = `${origin}/en-US/${site}${p.externalPath}`
    jobs.push(build({
      id: `workday-${tenant}-${j.jobReqId ?? j.id}`,
      title: String(j.title).trim(), company, location, locationType: locationType(`${j.remoteType ?? ''} ${location}`),
      jobType: jobType(j.timeType), description: htmlToText(String(j.jobDescription ?? '')),
      applyUrl: `${url}/apply`, careersUrl: url, atsType: 'workday',
      postedAt: j.startDate ? new Date(String(j.startDate)).toISOString() : new Date().toISOString(), source: 'workday',
    }))
  }
  return jobs
}

async function remotive(): Promise<Job[]> {
  const data = await getJson<{ jobs: Raw[] }>('https://remotive.com/api/remote-jobs')
  return data.jobs.map(j => build({
    id: `remotive-${j.id}`,
    title: String(j.title).trim(), company: String(j.company_name), companyLogo: j.company_logo ? String(j.company_logo) : undefined,
    location: `Remote (${j.candidate_required_location || 'Anywhere'})`, locationType: 'remote',
    salaryText: j.salary ? String(j.salary).slice(0, 40) : undefined, jobType: jobType(j.job_type),
    description: htmlToText(String(j.description ?? '')), applyUrl: String(j.url), careersUrl: String(j.url),
    atsType: 'other', postedAt: new Date(String(j.publication_date)).toISOString(), source: 'remotive',
  }))
}

async function jsearch(search: string, location: string, apiKey: string): Promise<Job[]> {
  const params = new URLSearchParams({ query: location ? `${search} in ${location}` : search, page: '1', num_pages: '2', date_posted: 'month' })
  const data = await getJson<{ data?: Raw[] }>(`https://jsearch.p.rapidapi.com/search?${params}`, {
    headers: { 'X-RapidAPI-Key': apiKey, 'X-RapidAPI-Host': 'jsearch.p.rapidapi.com' },
  })
  return (data.data ?? []).filter(j => /^https?:/.test(String(j.job_apply_link))).map(j => {
    const url = String(j.job_apply_link)
    const place = [j.job_city, j.job_state, j.job_country].filter(Boolean).join(', ')
    return build({
      id: `jsearch-${j.job_id}`,
      title: String(j.job_title).trim(), company: String(j.employer_name), companyLogo: j.employer_logo ? String(j.employer_logo) : undefined,
      location: place || (j.job_is_remote ? 'Remote' : ''), locationType: j.job_is_remote ? 'remote' : 'onsite',
      salaryText: money(j.job_min_salary, j.job_max_salary, j.job_salary_currency, j.job_salary_period), jobType: jobType(j.job_employment_type),
      description: String(j.job_description ?? ''), applyUrl: url, careersUrl: url, atsType: detectATS(url),
      postedAt: String(j.job_posted_at_datetime_utc ?? new Date().toISOString()), source: 'jsearch',
    })
  })
}

export function searchTerm(role: string, skills: string[]): string {
  const cleaned = role.toLowerCase().replace(/\b(senior|sr|junior|jr|lead|staff|principal|associate|specialist|i{1,3})\b\.?/g, ' ').replace(/[^a-z0-9+#./ ]/g, ' ').replace(/\s+/g, ' ').trim()
  return (cleaned || skills[0]?.toLowerCase() || 'engineer').slice(0, 40)
}

export function sourcesFor(role: string, skills: string[], location: string): Source[] {
  const search = searchTerm(role, skills)
  const rapidKey = process.env.RAPIDAPI_KEY
  const place = location.toLowerCase().slice(0, 60)
  const country = place.includes(',') ? place.split(',').pop()!.trim() : ''
  return [
    ...Object.entries(GREENHOUSE).map(([b, n]) => ({ key: `greenhouse:${b}`, fetch: () => greenhouse(b, n) })),
    ...Object.entries(LEVER).map(([b, n]) => ({ key: `lever:${b}`, fetch: () => lever(b, n) })),
    ...Object.entries(ASHBY).map(([b, n]) => ({ key: `ashby:${b}`, fetch: () => ashby(b, n) })),
    ...WORKDAY.map(w => ({ key: `workday:${w[0]}:${search}:${country}`, fetch: () => workday(w, search, country) })),
    { key: 'remotive', fetch: remotive },
    // RapidAPI keys are 50 characters; shorter values are the placeholder from .env.example.
    ...(rapidKey && rapidKey.length >= 40 ? [{ key: `jsearch:${search}:${place}`, fetch: () => jsearch(search, location, rapidKey) }] : []),
  ]
}
