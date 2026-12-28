import { query } from './db'
import { sourcesFor, type Source } from './sources'
import type { UserProfile } from '@/types'

const FRESH_HOURS = 6
const LANES = 8
const MAX_DESCRIPTION = 12000

async function refresh(source: Source): Promise<number> {
  // Claims the source atomically so two people refreshing at once don't fetch it twice.
  const claimed = await query(
    `INSERT INTO sources (key, started_at) VALUES ($1, now())
     ON CONFLICT (key) DO UPDATE SET started_at = now()
     WHERE (sources.started_at IS NULL OR sources.started_at < now() - interval '2 minutes')
       AND (sources.fetched_at IS NULL OR sources.fetched_at < now() - make_interval(hours => $2::int))
     RETURNING key`, [source.key, FRESH_HOURS])
  if (!claimed.length) return 0

  try {
    const stamp = new Date().toISOString()
    const jobs = (await source.fetch()).filter(j => j.skills.length > 0)
    for (let i = 0; i < jobs.length; i += 100) {
      const rows = jobs.slice(i, i + 100).map(({ description, ...meta }) => ({ id: meta.id, meta, description: description.slice(0, MAX_DESCRIPTION).replaceAll('\u0000', '') }))
      await query(
        `INSERT INTO jobs (id, source_key, meta, description, seen_at)
         SELECT DISTINCT ON (t.id) t.id, $2, t.meta, t.description, $3::timestamptz
         FROM jsonb_to_recordset($1::jsonb) AS t(id text, meta jsonb, description text)
         ON CONFLICT (id) DO UPDATE SET source_key = excluded.source_key, meta = excluded.meta,
           description = excluded.description, seen_at = excluded.seen_at`,
        [JSON.stringify(rows), source.key, stamp])
    }
    await query('DELETE FROM jobs WHERE source_key = $1 AND seen_at < $2::timestamptz', [source.key, stamp])
    await query('UPDATE sources SET fetched_at = now(), started_at = NULL, job_count = $2, error = NULL WHERE key = $1', [source.key, jobs.length])
    return jobs.length
  } catch (err) {
    console.error(`Job source ${source.key} failed:`, err)
    await query('UPDATE sources SET error = $2 WHERE key = $1', [source.key, String(err).slice(0, 300)])
    return 0
  }
}

export async function collectJobs(profile: UserProfile): Promise<number> {
  const sources = sourcesFor(profile.currentRole, profile.skills, profile.location)
  const workday = sources.filter(s => s.key.startsWith('workday:'))
  const others = sources.filter(s => !s.key.startsWith('workday:'))
  let total = 0
  const drain = async (queue: Source[]) => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      const count = await refresh(s)
      total += count
    }
  }
  await Promise.all([...workday.map(s => drain([s])), ...Array.from({ length: LANES }, () => drain(others))])
  return total
}
