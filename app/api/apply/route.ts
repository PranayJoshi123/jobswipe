import { randomBytes, randomUUID } from 'crypto'
import { requireUser } from '@/lib/auth'
import { HttpError, query } from '@/lib/db'
import { handle, readJson } from '@/lib/http'
import { getJob } from '@/lib/match'

// Records the intent to apply. It only becomes "applied" once the company's site confirms it or the user says so.
export const POST = (request: Request) => handle(async () => {
  const user = await requireUser()
  const body = await readJson(request)
  const job = await getJob(String(body.jobId))
  if (!job) throw new HttpError(404, 'This job is no longer listed.')
  const id = randomUUID()
  await query(
    `INSERT INTO swipes (user_id, job_id, action, skills, company) VALUES ($1, $2, 'apply', $3::jsonb, $4)
     ON CONFLICT (user_id, job_id) DO UPDATE SET action = 'apply', at = now()`,
    [user.id, job.id, JSON.stringify(job.skills), job.company])
  await query(
    `INSERT INTO applications (id, user_id, job, status, confirm_token, cover_letter) VALUES ($1, $2, $3::jsonb, 'started', $4, $5)`,
    [id, user.id, JSON.stringify({ ...job, description: job.description.slice(0, 3000) }), randomBytes(24).toString('hex'),
      typeof body.coverLetter === 'string' ? body.coverLetter.slice(0, 10000) : null])
  return Response.json({ applicationId: id })
})
