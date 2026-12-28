export async function api<T>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  const res = await fetch(url, {
    method,
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: isForm ? (body as FormData) : body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && !url.startsWith('/api/auth/')) window.location.href = '/login'
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.')
  return data as T
}

export const errorText = (err: unknown) => err instanceof Error ? err.message : 'Something went wrong.'
