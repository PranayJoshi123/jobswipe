export type ATSType = 'workday' | 'greenhouse' | 'lever' | 'ashby' | 'icims' | 'email' | 'other'
export type LocationType = 'remote' | 'hybrid' | 'onsite'
export type JobType = 'full-time' | 'part-time' | 'contract' | 'internship'
export type ApplicationStatus = 'applied' | 'interviewing' | 'offered' | 'rejected'
export type JobSource = 'jsearch' | 'remotive' | 'mock'

export interface Salary {
  min: number
  max: number
  currency: string
  period: 'yearly' | 'monthly' | 'hourly'
}

export interface Job {
  id: string
  title: string
  company: string
  companyLogo?: string
  location: string
  locationType: LocationType
  salary?: Salary
  jobType: JobType
  description: string
  requirements: string[]
  skills: string[]
  applyUrl: string
  applyEmail?: string
  atsType: ATSType
  postedAt: string
  source: JobSource
  matchScore?: number
  recommendedBecause?: string | null
}

export interface UserProfile {
  name: string
  email: string
  phone: string
  location: string
  currentRole: string
  yearsOfExperience: number
  skills: string[]
  resumeText: string
  linkedinUrl?: string
  githubUrl?: string
}

export interface Application {
  id: string
  job: Job
  appliedAt: string
  status: ApplicationStatus
  tailoredResume?: string
  coverLetter?: string
  notes?: string
}

export interface TailorResult {
  tailoredResume: string
  coverLetter: string
  matchScore: number
  matchingSkills: string[]
  missingSkills: string[]
  highlights: string[]
}
