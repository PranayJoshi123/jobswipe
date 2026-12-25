import fs from 'fs'
import path from 'path'

const DATA_DIR = process.env.NODE_ENV === 'production'
  ? '/tmp/jobswipe'
  : path.join(process.cwd(), 'data')
const FILE = path.join(DATA_DIR, 'quick-answers.json')

export interface QuickAnswers {
  currentCtc: string
  expectedCtc: string
  noticePeriod: string
  totalExperience: string
  relevantExperience: string
  currentLocation: string
  willingToRelocate: boolean
  preferredWorkMode: 'Remote' | 'Hybrid' | 'Onsite'
  linkedinUrl: string
  githubUrl: string
  pitch: string
  updatedAt: string
}

const DEFAULTS: QuickAnswers = {
  currentCtc: '',
  expectedCtc: '',
  noticePeriod: '30 days',
  totalExperience: '6 years',
  relevantExperience: '6 years',
  currentLocation: 'Mumbai, India',
  willingToRelocate: true,
  preferredWorkMode: 'Remote',
  linkedinUrl: 'https://linkedin.com/in/pranay-joshi',
  githubUrl: 'https://github.com/pranay-joshi',
  pitch: 'Senior Data Engineer with 6+ years building petabyte-scale ETL/ELT pipelines on AWS. Expert in Scala, Spark, Kafka, and Snowflake. WOW Award recipient at Capgemini for 55-65% throughput gains.',
  updatedAt: new Date().toISOString(),
}

export function getQuickAnswers(): QuickAnswers {
  try {
    if (!fs.existsSync(FILE)) return DEFAULTS
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(FILE, 'utf-8')) }
  } catch {
    return DEFAULTS
  }
}

export function saveQuickAnswers(answers: Partial<QuickAnswers>): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  const existing = getQuickAnswers()
  const updated = { ...existing, ...answers, updatedAt: new Date().toISOString() }
  fs.writeFileSync(FILE, JSON.stringify(updated, null, 2))
}
