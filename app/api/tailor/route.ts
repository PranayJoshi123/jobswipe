import { NextRequest } from 'next/server'
import { tailorResume } from '@/lib/claude'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { jobTitle, jobDescription, requiredSkills, resumeText } = body

    if (!jobTitle || !jobDescription) {
      return Response.json({ error: 'jobTitle and jobDescription are required' }, { status: 400 })
    }

    const result = await tailorResume(
      jobTitle,
      jobDescription,
      requiredSkills || [],
      resumeText
    )

    return Response.json(result)
  } catch (err) {
    return Response.json({ error: String(err) }, { status: 500 })
  }
}
