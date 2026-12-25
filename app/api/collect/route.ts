import { NextRequest } from 'next/server'
import { upsertJobs } from '@/lib/db'
import { fetchFromJSearch, fetchFromRemotive } from '@/lib/jobs'
import { generateAllMockJobs } from '@/lib/mockJobs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const query = body.query || 'Data Engineer'
    const location = body.location || ''

    const [jsearchJobs, remotiveJobs] = await Promise.all([
      fetchFromJSearch(query, location),
      fetchFromRemotive('data'),
    ])

    const liveJobs = [...jsearchJobs, ...remotiveJobs]
    // Always include mock jobs so there's a full catalogue regardless of API availability
    const mockJobs = generateAllMockJobs()
    upsertJobs([...mockJobs, ...liveJobs])

    return Response.json({
      collected: mockJobs.length + liveJobs.length,
      mock: mockJobs.length,
      jsearch: jsearchJobs.length,
      remotive: remotiveJobs.length,
      source: liveJobs.length > 0 ? 'live+mock' : 'mock',
    })
  } catch (err) {
    const mockJobs = generateAllMockJobs()
    upsertJobs(mockJobs)
    return Response.json({ collected: mockJobs.length, source: 'mock', error: String(err) })
  }
}
