import { NextRequest } from 'next/server'
import { recordSwipe } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { jobId, action } = await request.json()
    recordSwipe(jobId, action)
    return Response.json({ success: true })
  } catch (err) {
    return Response.json({ error: String(err) }, { status: 500 })
  }
}
