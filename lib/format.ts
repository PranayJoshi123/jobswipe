import type { ATSType, JobSource } from '@/types'

export const ATS: Record<ATSType, { label: string; color: string }> = {
  workday: { label: 'Workday', color: '#60a5fa' },
  greenhouse: { label: 'Greenhouse', color: '#34d399' },
  lever: { label: 'Lever', color: '#a78bfa' },
  ashby: { label: 'Ashby', color: '#fb7185' },
  icims: { label: 'iCIMS', color: '#38bdf8' },
  other: { label: 'Job board', color: '#94a3b8' },
}

export const SOURCE_LABEL: Record<JobSource, string> = {
  greenhouse: 'Company careers page', lever: 'Company careers page', ashby: 'Company careers page',
  workday: 'Company careers page', remotive: 'Remotive', jsearch: 'LinkedIn / Indeed / Glassdoor',
}

export function timeAgo(iso: string): string {
  const days = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000))
  if (days === 0) return 'Today'
  if (days < 7) return `${days}d ago`
  if (days < 30) return `${Math.floor(days / 7)}w ago`
  return days < 365 ? `${Math.floor(days / 30)}mo ago` : `${Math.floor(days / 365)}y ago`
}
