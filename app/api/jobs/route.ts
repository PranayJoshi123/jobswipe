import { NextRequest } from 'next/server'
import { getJobs, getSwipedIds } from '@/lib/db'
import { computeMatchScore } from '@/lib/jobs'
import { buildPreferences, computeRecommendationScore, getReason } from '@/lib/recommendations'
import fs from 'fs'
import path from 'path'

const DEFAULT_SKILLS = [
  'Scala', 'PySpark', 'Python', 'Spark', 'Kafka', 'Kinesis', 'Snowflake',
  'Databricks', 'Airflow', 'AWS', 'EMR', 'S3', 'Glue', 'Redshift', 'SQL',
  'Hive', 'HDFS', 'Delta Lake', 'Terraform', 'CI/CD',
]

const DATA_DIR = process.env.NODE_ENV === 'production'
  ? '/tmp/jobswipe'
  : path.join(process.cwd(), 'data')

function getSwipeHistory() {
  try {
    const f = path.join(DATA_DIR, 'swipes.json')
    if (!fs.existsSync(f)) return []
    return JSON.parse(fs.readFileSync(f, 'utf-8'))
  } catch {
    return []
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const userSkillsParam = searchParams.get('skills')
  const userSkills = userSkillsParam ? userSkillsParam.split(',') : DEFAULT_SKILLS

  const swipedIds = getSwipedIds()
  const allJobs = getJobs()
  const swipeHistory = getSwipeHistory()
  const prefs = buildPreferences(swipeHistory, allJobs)

  const unswiped = allJobs
    .filter(j => !swipedIds.has(j.id))
    .map(j => {
      const baseScore = computeMatchScore(j.skills, userSkills)
      const finalScore = computeRecommendationScore(j, prefs, baseScore)
      const recommendedBecause = getReason(j, prefs)
      return { ...j, matchScore: finalScore, recommendedBecause }
    })
    .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0))

  const start = (page - 1) * limit
  const jobs = unswiped.slice(start, start + limit)

  return Response.json({
    jobs,
    total: unswiped.length,
    page,
    hasMore: start + limit < unswiped.length,
    swipeCount: swipeHistory.length,
  })
}
