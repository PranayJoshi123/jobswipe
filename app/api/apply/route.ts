import { NextRequest } from 'next/server'
import { saveApplication, recordSwipe, getProfile } from '@/lib/db'
import { directApply } from '@/lib/apply'
import type { Application } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { job, tailoredResume, coverLetter } = body

    if (!job) {
      return Response.json({ error: 'job is required' }, { status: 400 })
    }

    // Load user profile for apply
    const profile = getProfile()
    const user = profile
      ? { name: profile.name, email: profile.email, phone: profile.phone, linkedinUrl: profile.linkedinUrl }
      : { name: 'Pranay Joshi', email: 'pranayj675@gmail.com', phone: '+91-7678032469', linkedinUrl: 'https://linkedin.com/in/pranay-joshi' }

    // Attempt direct apply
    const result = await directApply(job, user, tailoredResume, coverLetter)

    // Record the application regardless of auto-apply success
    const application: Application = {
      id: `app-${job.id}-${Date.now()}`,
      job,
      appliedAt: new Date().toISOString(),
      status: 'applied',
      tailoredResume,
      coverLetter,
    }
    saveApplication(application)
    recordSwipe(job.id, 'apply')

    return Response.json({
      ...result,
      applicationId: application.id,
    })
  } catch (err) {
    return Response.json({ error: String(err) }, { status: 500 })
  }
}
