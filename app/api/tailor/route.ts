import { NextRequest } from 'next/server'
import { tailorResume, PRANAY_RESUME } from '@/lib/claude'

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

    // Guarantee all fields are always present — Claude can omit or leave empty strings
    return Response.json({
      ...result,
      tailoredResume: result.tailoredResume || PRANAY_RESUME,
      matchingSkills: result.matchingSkills ?? [],
      missingSkills: result.missingSkills ?? [],
      highlights: result.highlights ?? [],
      matchScore: result.matchScore ?? 70,
    })
  } catch (err) {
    // On any error, return a usable mock instead of a bare error object
    return Response.json({
      tailoredResume: PRANAY_RESUME,
      coverLetter: '',
      matchScore: 70,
      matchingSkills: [],
      missingSkills: [],
      highlights: [],
      _error: String(err),
    })
  }
}
