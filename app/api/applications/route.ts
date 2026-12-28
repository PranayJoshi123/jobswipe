import { requireUser } from '@/lib/auth'
import { HttpError, query } from '@/lib/db'
import { handle, readJson } from '@/lib/http'

const STATUSES = ['started', 'applied', 'interviewing', 'offered', 'rejected']

export const GET = () => handle(async () => {
  const user = await requireUser()
  return Response.json(await query(
    `SELECT id, job, status, confirmed_by AS "confirmedBy", cover_letter AS "coverLetter",
       created_at AS "createdAt", applied_at AS "appliedAt"
     FROM applications WHERE user_id = $1 ORDER BY created_at DESC`, [user.id]))
})

export const PATCH = (request: Request) => handle(async () => {
  const user = await requireUser()
  const { id, status } = await readJson(request)
  if (!STATUSES.includes(String(status))) throw new HttpError(400, 'Unknown status.')
  await query(
    `UPDATE applications SET status = $3::text,
       confirmed_by = CASE WHEN $3::text = 'started' THEN NULL ELSE COALESCE(confirmed_by, 'user') END,
       applied_at = CASE WHEN $3::text = 'started' THEN NULL ELSE COALESCE(applied_at, now()) END
     WHERE id = $1 AND user_id = $2`, [String(id), user.id, String(status)])
  return Response.json({ success: true })
})
