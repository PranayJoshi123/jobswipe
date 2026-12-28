import { login } from '@/lib/auth'
import { handle, readJson } from '@/lib/http'

export const POST = (request: Request) => handle(async () => Response.json(await login(request, await readJson(request))))
