import { requireUser } from '@/lib/auth'
import { handle } from '@/lib/http'
import { rankJobs } from '@/lib/match'

export const GET = () => handle(async () => Response.json(await rankJobs(await requireUser(), 50)))
