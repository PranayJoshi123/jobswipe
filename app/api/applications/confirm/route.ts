import { HttpError, query } from '@/lib/db'
import { handle, readJson } from '@/lib/http'

// Called by the browser extension from its background worker, so it authenticates with the one-off token, not the cookie.
export const POST = (request: Request) => handle(async () => {
  const { applicationId, confirmToken } = await readJson(request)
  const rows = await query(
    `UPDATE applications SET status = 'applied', confirmed_by = 'company-site', applied_at = now()
     WHERE id = $1 AND confirm_token = $2 AND (status = 'started' OR confirmed_by = 'user') RETURNING id`,
    [String(applicationId), String(confirmToken)])
  if (!rows.length) throw new HttpError(404, 'Unknown or already confirmed application.')
  return Response.json({ success: true })
})
