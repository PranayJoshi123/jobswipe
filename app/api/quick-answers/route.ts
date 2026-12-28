import { requireUser } from '@/lib/auth'
import { query } from '@/lib/db'
import { handle, readJson } from '@/lib/http'
import type { QuickAnswers } from '@/types'

export const POST = (request: Request) => handle(async () => {
  const user = await requireUser()
  const b = await readJson(request)
  const text = (v: unknown) => String(v ?? '').trim().slice(0, 300)
  const answers: QuickAnswers = {
    currentCtc: text(b.currentCtc), expectedCtc: text(b.expectedCtc), noticePeriod: text(b.noticePeriod),
    relevantExperience: text(b.relevantExperience), pitch: text(b.pitch),
    willingToRelocate: typeof b.willingToRelocate === 'boolean' ? b.willingToRelocate : null,
  }
  await query('UPDATE users SET answers = $2::jsonb WHERE id = $1', [user.id, JSON.stringify(answers)])
  return Response.json({ answers })
})
