import { requireUser } from '@/lib/auth'
import { handle } from '@/lib/http'
import { collectJobs } from '@/lib/ingest'

export const maxDuration = 300

export const POST = () => handle(async () => {
  const user = await requireUser()
  return Response.json({ collected: await collectJobs(user.profile) })
})
