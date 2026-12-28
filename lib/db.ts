import path from 'path'
import fs from 'fs'

type Row = Record<string, unknown>
interface Driver {
  query(sql: string, params?: unknown[]): Promise<{ rows: Row[] }>
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id text PRIMARY KEY, email text UNIQUE NOT NULL, password_hash text NOT NULL,
    profile jsonb NOT NULL, answers jsonb, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS auth_attempts (key text NOT NULL, at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS auth_attempts_key ON auth_attempts (key, at)`,
  `CREATE TABLE IF NOT EXISTS resumes (
    user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    filename text NOT NULL, mime text NOT NULL, data bytea NOT NULL, content text NOT NULL,
    uploaded_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS jobs (
    id text PRIMARY KEY, source_key text NOT NULL, meta jsonb NOT NULL, description text NOT NULL,
    seen_at timestamptz NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS jobs_source ON jobs (source_key)`,
  `CREATE TABLE IF NOT EXISTS sources (
    key text PRIMARY KEY, started_at timestamptz, fetched_at timestamptz, job_count int, error text)`,
  `CREATE TABLE IF NOT EXISTS swipes (
    user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, job_id text NOT NULL,
    action text NOT NULL, skills jsonb NOT NULL, company text NOT NULL,
    at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, job_id))`,
  `CREATE TABLE IF NOT EXISTS applications (
    id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job jsonb NOT NULL, status text NOT NULL, confirmed_by text, confirm_token text NOT NULL,
    cover_letter text, created_at timestamptz NOT NULL DEFAULT now(), applied_at timestamptz)`,
  `CREATE INDEX IF NOT EXISTS applications_user ON applications (user_id, created_at)`,
]

async function connect(): Promise<Driver> {
  const url = process.env.DATABASE_URL
  let driver: Driver
  if (url) {
    const { Pool } = await import('pg')
    driver = new Pool({ connectionString: url, max: 5 })
  } else if (process.env.VERCEL) {
    throw new HttpError(503, 'Accounts are not available yet: this deployment has no database configured.')
  } else {
    const { PGlite } = await import('@electric-sql/pglite')
    const dir = path.join(process.cwd(), 'data', 'pg')
    fs.mkdirSync(dir, { recursive: true })
    driver = await PGlite.create(dir)
  }
  for (const statement of SCHEMA) await driver.query(statement)
  return driver
}

// Stored on globalThis so dev hot reloads don't open the local database twice.
const store = globalThis as unknown as { jobswipeDb?: Promise<Driver> }

export async function query<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  if (!store.jobswipeDb) {
    store.jobswipeDb = connect()
    store.jobswipeDb.catch(() => { store.jobswipeDb = undefined })
  }
  const db = await store.jobswipeDb
  return (await db.query(sql, params)).rows as T[]
}
