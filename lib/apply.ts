import fs from 'fs'
import type { Job } from '@/types'

export interface ApplyResult {
  success: boolean
  method: 'greenhouse' | 'lever' | 'workday' | 'email' | 'direct'
  message: string
  redirectUrl?: string
}

interface UserInfo {
  name: string
  email: string
  phone: string
  linkedinUrl?: string
}

const RESUME_PDF_PATH = 'C:/Users/Pranay/Documents/PranayJoshi_DataEngineer_JPMC.pdf'

function getResumeBlob(tailoredText?: string): { blob: Blob; filename: string } {
  if (tailoredText) {
    return {
      blob: new Blob([tailoredText], { type: 'text/plain' }),
      filename: 'PranayJoshi_DataEngineer_Tailored.txt',
    }
  }
  try {
    const buf = fs.readFileSync(RESUME_PDF_PATH)
    return { blob: new Blob([buf], { type: 'application/pdf' }), filename: 'PranayJoshi_DataEngineer.pdf' }
  } catch {
    return { blob: new Blob(['Resume not found'], { type: 'text/plain' }), filename: 'resume.txt' }
  }
}

// ─── Greenhouse ───────────────────────────────────────────────────────────────
async function applyGreenhouse(
  url: string,
  user: UserInfo,
  tailoredResume?: string,
  coverLetter?: string
): Promise<ApplyResult> {
  // URL patterns:
  // https://boards.greenhouse.io/{board}/jobs/{id}
  // https://{company}.greenhouse.io/jobs/{id}
  const match =
    url.match(/boards\.greenhouse\.io\/([^/?#]+)\/jobs\/(\d+)/) ||
    url.match(/\.greenhouse\.io\/(?:jobs\/)?(\w+)\/(\d+)/)

  if (!match) {
    return { success: false, method: 'greenhouse', message: 'Could not parse Greenhouse URL', redirectUrl: url }
  }

  const [, boardToken, jobId] = match
  const nameParts = user.name.trim().split(/\s+/)
  const firstName = nameParts[0]
  const lastName = nameParts.slice(1).join(' ') || firstName

  const { blob, filename } = getResumeBlob(tailoredResume)
  const form = new FormData()
  form.append('first_name', firstName)
  form.append('last_name', lastName)
  form.append('email', user.email)
  form.append('phone', user.phone)
  form.append('resume', blob, filename)
  if (coverLetter) form.append('cover_letter_text', coverLetter)
  if (user.linkedinUrl) form.append('linkedin_profile_url', user.linkedinUrl)

  try {
    const res = await fetch(
      `https://boards-api.greenhouse.io/v1/boards/${boardToken}/jobs/${jobId}/apply`,
      { method: 'POST', body: form }
    )
    if (res.ok || res.status === 201) {
      return { success: true, method: 'greenhouse', message: `Application submitted to ${boardToken} via Greenhouse` }
    }
    const text = await res.text().catch(() => '')
    return { success: false, method: 'greenhouse', message: `Greenhouse returned ${res.status}: ${text.slice(0, 100)}`, redirectUrl: url }
  } catch (err) {
    return { success: false, method: 'greenhouse', message: String(err), redirectUrl: url }
  }
}

// ─── Lever ───────────────────────────────────────────────────────────────────
async function applyLever(
  url: string,
  user: UserInfo,
  tailoredResume?: string,
  coverLetter?: string
): Promise<ApplyResult> {
  // https://jobs.lever.co/{company}/{posting-id}
  const match = url.match(/jobs\.lever\.co\/([^/?#]+)\/([^/?#]+)/)
  if (!match) {
    return { success: false, method: 'lever', message: 'Could not parse Lever URL', redirectUrl: url }
  }

  const [, company, postingId] = match
  const { blob, filename } = getResumeBlob(tailoredResume)
  const form = new FormData()
  form.append('name', user.name)
  form.append('email', user.email)
  form.append('phone', user.phone)
  form.append('resume', blob, filename)
  if (coverLetter) form.append('comments', coverLetter)
  if (user.linkedinUrl) form.append('urls[LinkedIn]', user.linkedinUrl)

  try {
    const res = await fetch(
      `https://api.lever.co/v0/postings/${company}/${postingId}/apply`,
      { method: 'POST', body: form }
    )
    if (res.ok || res.status === 201) {
      return { success: true, method: 'lever', message: `Application submitted to ${company} via Lever` }
    }
    const text = await res.text().catch(() => '')
    return { success: false, method: 'lever', message: `Lever returned ${res.status}: ${text.slice(0, 100)}`, redirectUrl: url }
  } catch (err) {
    return { success: false, method: 'lever', message: String(err), redirectUrl: url }
  }
}

// ─── Main dispatcher ─────────────────────────────────────────────────────────
export async function directApply(
  job: Job,
  user: UserInfo,
  tailoredResume?: string,
  coverLetter?: string
): Promise<ApplyResult> {
  switch (job.atsType) {
    case 'greenhouse':
      return applyGreenhouse(job.applyUrl, user, tailoredResume, coverLetter)
    case 'lever':
      return applyLever(job.applyUrl, user, tailoredResume, coverLetter)
    case 'workday':
      // Workday requires browser-based auth — return redirect so frontend opens it in background tab
      return { success: false, method: 'workday', message: 'Workday requires browser login', redirectUrl: job.applyUrl }
    case 'email':
      return { success: false, method: 'email', message: 'Email apply — open client', redirectUrl: job.applyUrl }
    default:
      return { success: false, method: 'direct', message: 'Opening apply link', redirectUrl: job.applyUrl }
  }
}
