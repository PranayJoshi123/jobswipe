import { signup } from '@/lib/auth'
import { handle, readJson } from '@/lib/http'

export const POST = (request: Request) => handle(async () => {
  await signup(request, await readJson(request))
  return Response.json({ success: true })
})
