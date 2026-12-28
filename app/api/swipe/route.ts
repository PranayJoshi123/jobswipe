import { requireUser } from '@/lib/auth'
import { HttpError, query } from '@/lib/db'
import { handle, readJson } from '@/lib/http'
import { getJob } from '@/lib/match'

export const POST = (request: Request) => handle(async () => {
  const user = await requireUser()
  const job = await getJob(String((await readJson(request)).jobId))
  if (!job) throw new HttpError(404, 'This job is no longer listed.')
  await query(
    `INSERT INTO swipes (user_id, job_id, action, skills, company) VALUES ($1, $2, 'skip', $3::jsonb, $4)
     ON CONFLICT DO NOTHING`, [user.id, job.id, JSON.stringify(job.skills), job.company])
  return Response.json({ success: true })
})
