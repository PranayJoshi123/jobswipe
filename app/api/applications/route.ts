import { NextRequest } from 'next/server'
import { getApplications, updateApplicationStatus } from '@/lib/db'

export async function GET() {
  const applications = getApplications()
  return Response.json(applications)
}

export async function PATCH(request: NextRequest) {
  try {
    const { id, status } = await request.json()
    updateApplicationStatus(id, status)
    return Response.json({ success: true })
  } catch (err) {
    return Response.json({ error: String(err) }, { status: 500 })
  }
}
