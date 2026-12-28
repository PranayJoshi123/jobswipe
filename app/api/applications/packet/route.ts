import type { NextRequest } from 'next/server'
import { requireUser } from '@/lib/auth'
import { HttpError, query } from '@/lib/db'
import { handle } from '@/lib/http'
import type { Job } from '@/types'

export const GET = (request: NextRequest) => handle(async () => {
  const user = await requireUser()
  const [app] = await query<{ job: Job; confirm_token: string; cover_letter: string | null }>(
    'SELECT job, confirm_token, cover_letter FROM applications WHERE id = $1 AND user_id = $2',
    [request.nextUrl.searchParams.get('id'), user.id])
  if (!app) throw new HttpError(404, 'Application not found.')
  const [resume] = await query<{ filename: string; mime: string; data: Uint8Array }>('SELECT filename, mime, data FROM resumes WHERE user_id = $1', [user.id])
  return Response.json({
    applicationId: request.nextUrl.searchParams.get('id'),
    confirmToken: app.confirm_token,
    applyUrl: app.job.applyUrl,
    atsType: app.job.atsType,
    jobTitle: app.job.title,
    company: app.job.company,
    profile: user.profile,
    answers: user.answers,
    coverLetter: app.cover_letter,
    resume: resume ? { filename: resume.filename, mime: resume.mime, base64: Buffer.from(resume.data).toString('base64') } : null,
  }, { headers: { 'Cache-Control': 'private, no-store' } })
})
