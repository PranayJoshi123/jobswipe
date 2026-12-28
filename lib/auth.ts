import { createHash, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from 'crypto'
import { promisify } from 'util'
import { cookies } from 'next/headers'
import { HttpError, query } from './db'
import type { QuickAnswers, UserProfile } from '@/types'

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>
export const SESSION_COOKIE = 'jobswipe_session'
const SESSION_DAYS = 30
const MAX_ATTEMPTS = 10

export interface User {
  id: string
  email: string
  profile: UserProfile
  answers: QuickAnswers | null
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await scrypt(password, salt, 64)).toString('hex')}`
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(':')
  const expected = Buffer.from(hash, 'hex')
  return timingSafeEqual(await scrypt(password, Buffer.from(salt, 'hex'), 64), expected)
}

async function startSession(userId: string) {
  const token = randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000)
  await query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [sha256(token), userId, expires.toISOString()])
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires,
  })
}

async function limitAttempts(request: Request, email: string) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'
  await query(`DELETE FROM auth_attempts WHERE at < now() - interval '15 minutes'`)
  for (const key of [`email:${email}`, `ip:${ip}`]) {
    const [{ n }] = await query<{ n: number }>('SELECT count(*)::int AS n FROM auth_attempts WHERE key = $1', [key])
    if (n >= (key.startsWith('ip:') ? MAX_ATTEMPTS * 3 : MAX_ATTEMPTS)) {
      throw new HttpError(429, 'Too many attempts. Please wait 15 minutes and try again.')
    }
    await query('INSERT INTO auth_attempts (key) VALUES ($1)', [key])
  }
}

function readCredentials(body: Record<string, unknown>) {
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) throw new HttpError(400, 'Enter a valid email address.')
  if (password.length > 200) throw new HttpError(400, 'Password is too long.')
  return { email, password }
}

export async function signup(request: Request, body: Record<string, unknown>) {
  const { email, password } = readCredentials(body)
  const name = String(body.name ?? '').trim().slice(0, 120)
  if (!name) throw new HttpError(400, 'Enter your name.')
  if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.')
  await limitAttempts(request, email)

  const profile: UserProfile = {
    name, email, phone: '', location: '', currentRole: '', currentCompany: '',
    yearsOfExperience: 0, skills: [], linkedinUrl: '', githubUrl: '',
  }
  const rows = await query<{ id: string }>(
    `INSERT INTO users (id, email, password_hash, profile) VALUES ($1, $2, $3, $4::jsonb)
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [randomUUID(), email, await hashPassword(password), JSON.stringify(profile)]
  )
  if (!rows.length) throw new HttpError(409, 'An account with this email already exists. Log in instead.')
  await startSession(rows[0].id)
}

export async function login(request: Request, body: Record<string, unknown>) {
  const { email, password } = readCredentials(body)
  await limitAttempts(request, email)
  const [user] = await query<{ id: string; password_hash: string; profile: UserProfile }>(
    'SELECT id, password_hash, profile FROM users WHERE email = $1', [email])
  // Hash even when the account is missing so response time doesn't reveal which emails exist.
  const ok = user ? await verifyPassword(password, user.password_hash) : (await hashPassword(password), false)
  if (!ok) throw new HttpError(401, 'Wrong email or password.')
  await query('DELETE FROM auth_attempts WHERE key = $1', [`email:${email}`])
  await query('DELETE FROM sessions WHERE expires_at < now()')
  await startSession(user.id)
  return { onboarded: user.profile.skills.length > 0 }
}

export async function logout() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)])
  jar.delete(SESSION_COOKIE)
}

export async function requireUser(): Promise<User> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) throw new HttpError(401, 'Please log in.')
  const [user] = await query<User>(
    `SELECT u.id, u.email, u.profile, u.answers FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`, [sha256(token)])
  if (!user) throw new HttpError(401, 'Please log in.')
  return user
}
