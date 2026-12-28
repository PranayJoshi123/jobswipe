export type ATSType = 'workday' | 'greenhouse' | 'lever' | 'ashby' | 'icims' | 'other'
export type LocationType = 'remote' | 'hybrid' | 'onsite'
export type JobType = 'full-time' | 'part-time' | 'contract' | 'internship'
export type ApplicationStatus = 'started' | 'applied' | 'interviewing' | 'offered' | 'rejected'
export type JobSource = 'greenhouse' | 'lever' | 'ashby' | 'workday' | 'remotive' | 'jsearch'

export interface Job {
  id: string
  title: string
  company: string
  companyLogo?: string
  location: string
  locationType: LocationType
  salaryText?: string
  jobType: JobType
  description: string
  skills: string[]
  applyUrl: string
  careersUrl: string
  atsType: ATSType
  postedAt: string
  source: JobSource
}

export interface RankedJob extends Job {
  matchScore: number
  matchedSkills: string[]
  recommendedBecause: string | null
}

export interface UserProfile {
  name: string
  email: string
  phone: string
  location: string
  currentRole: string
  currentCompany: string
  yearsOfExperience: number
  skills: string[]
  linkedinUrl: string
  githubUrl: string
}

export interface QuickAnswers {
  currentCtc: string
  expectedCtc: string
  noticePeriod: string
  relevantExperience: string
  willingToRelocate: boolean | null
  pitch: string
}

export interface Application {
  id: string
  job: Job
  createdAt: string
  appliedAt: string | null
  status: ApplicationStatus
  confirmedBy: 'company-site' | 'user' | null
  coverLetter: string | null
}

export interface TailorResult {
  tailoredResume: string
  coverLetter: string
  matchingSkills: string[]
  missingSkills: string[]
}
