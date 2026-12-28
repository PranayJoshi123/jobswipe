import { requireUser } from '@/lib/auth'
import { tailorResume } from '@/lib/claude'
import { HttpError, query } from '@/lib/db'
import { handle, readJson } from '@/lib/http'
import { getJob } from '@/lib/match'

export const maxDuration = 120

export const POST = (request: Request) => handle(async () => {
  const user = await requireUser()
  const job = await getJob(String((await readJson(request)).jobId))
  if (!job) throw new HttpError(404, 'This job is no longer listed.')
  const [resume] = await query<{ content: string }>('SELECT content FROM resumes WHERE user_id = $1', [user.id])
  if (!resume?.content.trim()) throw new HttpError(400, 'Upload your resume in your profile first.')
  return Response.json(await tailorResume(job, resume.content))
})
