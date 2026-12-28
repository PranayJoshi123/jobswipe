import { requireUser } from '@/lib/auth'
import { HttpError, query } from '@/lib/db'
import { handle } from '@/lib/http'
import { MAX_RESUME_BYTES, parseResume } from '@/lib/resume'
import { extractSkills } from '@/lib/skills'

export const GET = () => handle(async () => {
  const user = await requireUser()
  const [r] = await query<{ filename: string; mime: string; data: Uint8Array }>('SELECT filename, mime, data FROM resumes WHERE user_id = $1', [user.id])
  if (!r) throw new HttpError(404, 'No resume uploaded.')
  return new Response(new Uint8Array(r.data), {
    headers: {
      'Content-Type': r.mime,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(r.filename)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
})

export const POST = (request: Request) => handle(async () => {
  const user = await requireUser()
  const file = (await request.formData()).get('resume')
  if (!(file instanceof File) || !file.size) throw new HttpError(400, 'Choose a file to upload.')
  if (file.size > MAX_RESUME_BYTES) throw new HttpError(413, 'That file is larger than 4 MB.')
  const data = new Uint8Array(await file.arrayBuffer())
  const { mime, text } = await parseResume(file.name, data)
  const content = text.replaceAll('\u0000', '').slice(0, 100000)
  await query(
    `INSERT INTO resumes (user_id, filename, mime, data, content) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET filename = excluded.filename, mime = excluded.mime,
       data = excluded.data, content = excluded.content, uploaded_at = now()`,
    [user.id, file.name.slice(0, 200), mime, Buffer.from(data), content])
  return Response.json({ filename: file.name, readable: content.trim().length > 100, detectedSkills: extractSkills(content) })
})

export const DELETE = () => handle(async () => {
  const user = await requireUser()
  await query('DELETE FROM resumes WHERE user_id = $1', [user.id])
  return Response.json({ success: true })
})
