import { connection } from 'next/server'
import { HttpError } from './db'

export async function handle(fn: () => Promise<Response>): Promise<Response> {
  // Keeps the build from trying to prerender these per-user routes.
  await connection()
  try {
    return await fn()
  } catch (err) {
    if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status })
    console.error(err)
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Invalid request.')
  return body
}
