import { logout, requireUser } from '@/lib/auth'
import { HttpError, query } from '@/lib/db'
import { handle, readJson } from '@/lib/http'
import type { UserProfile } from '@/types'

export const GET = () => handle(async () => {
  const user = await requireUser()
  const [resume] = await query<{ filename: string }>('SELECT filename FROM resumes WHERE user_id = $1', [user.id])
  return Response.json({ profile: user.profile, answers: user.answers, resumeName: resume?.filename ?? null })
})

function link(value: unknown, host: string, label: string): string {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  const hostname = URL.canParse(url) ? new URL(url).hostname : ''
  if (hostname !== host && !hostname.endsWith(`.${host}`)) throw new HttpError(400, `Enter a valid ${label} link, or leave it blank.`)
  return url.slice(0, 300)
}

export const POST = (request: Request) => handle(async () => {
  const user = await requireUser()
  const b = await readJson(request)
  const text = (v: unknown) => String(v ?? '').trim().slice(0, 200)
  const skills = Array.isArray(b.skills) ? [...new Set(b.skills.map(s => text(s).slice(0, 40)).filter(Boolean))].slice(0, 80) : []
  const profile: UserProfile = {
    name: text(b.name), email: text(b.email), phone: text(b.phone), location: text(b.location),
    currentRole: text(b.currentRole), currentCompany: text(b.currentCompany),
    yearsOfExperience: Math.max(0, Math.min(60, Number(b.yearsOfExperience) || 0)), skills,
    linkedinUrl: link(b.linkedinUrl, 'linkedin.com', 'LinkedIn'), githubUrl: link(b.githubUrl, 'github.com', 'GitHub'),
  }
  if (!profile.name) throw new HttpError(400, 'Enter your name.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) throw new HttpError(400, 'Enter a valid email address.')
  if (!skills.length) throw new HttpError(400, 'Select at least one skill.')
  await query('UPDATE users SET profile = $2::jsonb WHERE id = $1', [user.id, JSON.stringify(profile)])
  return Response.json({ success: true })
})

export const DELETE = () => handle(async () => {
  const user = await requireUser()
  await logout()
  await query('DELETE FROM users WHERE id = $1', [user.id])
  return Response.json({ success: true })
})
