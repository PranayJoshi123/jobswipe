import fs from 'fs'
import path from 'path'
import type { Job, Application, UserProfile } from '@/types'

// On Vercel/serverless, process.cwd() is read-only. Use /tmp for writable ephemeral storage.
const DATA_DIR = process.env.NODE_ENV === 'production'
  ? '/tmp/jobswipe'
  : path.join(process.cwd(), 'data')

function readJson<T>(file: string, fallback: T): T {
  const p = path.join(DATA_DIR, file)
  try {
    if (!fs.existsSync(p)) return fallback
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as T
  } catch {
    return fallback
  }
}

function writeJson(file: string, data: unknown): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2))
}

// Jobs
export function getJobs(): Job[] {
  return readJson<Job[]>('jobs.json', [])
}

export function saveJobs(jobs: Job[]): void {
  writeJson('jobs.json', jobs)
}

export function upsertJobs(newJobs: Job[]): void {
  const existing = getJobs()
  const existingIds = new Set(existing.map(j => j.id))
  const merged = [...existing, ...newJobs.filter(j => !existingIds.has(j.id))]
  saveJobs(merged)
}

// Applications
export function getApplications(): Application[] {
  return readJson<Application[]>('applications.json', [])
}

export function saveApplication(app: Application): void {
  const apps = getApplications()
  const idx = apps.findIndex(a => a.id === app.id)
  if (idx >= 0) apps[idx] = app
  else apps.unshift(app)
  writeJson('applications.json', apps)
}

export function updateApplicationStatus(id: string, status: Application['status']): void {
  const apps = getApplications()
  const app = apps.find(a => a.id === id)
  if (app) {
    app.status = status
    writeJson('applications.json', apps)
  }
}

// Profile
export function getProfile(): UserProfile | null {
  return readJson<UserProfile | null>('profile.json', null)
}

export function saveProfile(profile: UserProfile): void {
  writeJson('profile.json', profile)
}

// Swipes (to avoid showing already-swiped jobs)
export function getSwipedIds(): Set<string> {
  const swipes = readJson<{ jobId: string; action: string }[]>('swipes.json', [])
  return new Set(swipes.map(s => s.jobId))
}

export function recordSwipe(jobId: string, action: 'skip' | 'apply'): void {
  const swipes = readJson<{ jobId: string; action: string; timestamp: string }[]>('swipes.json', [])
  swipes.push({ jobId, action, timestamp: new Date().toISOString() })
  writeJson('swipes.json', swipes)
}
