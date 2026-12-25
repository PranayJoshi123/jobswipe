import { NextRequest } from 'next/server'
import { getProfile, saveProfile } from '@/lib/db'

export async function GET() {
  const profile = getProfile()
  return Response.json(profile)
}

export async function POST(request: NextRequest) {
  try {
    const profile = await request.json()
    saveProfile(profile)
    return Response.json({ success: true })
  } catch (err) {
    return Response.json({ error: String(err) }, { status: 500 })
  }
}
