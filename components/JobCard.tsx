'use client'

import { MapPin, Clock, DollarSign, Briefcase, Wifi, Building2, Sparkles } from 'lucide-react'
import type { Job } from '@/types'

const ATS_COLORS: Record<string, string> = {
  workday: '#005CB9',
  greenhouse: '#24a148',
  lever: '#5842FF',
  ashby: '#E84D44',
  icims: '#00457C',
  email: '#10b981',
  other: '#6b7280',
}

const ATS_LABELS: Record<string, string> = {
  workday: 'Workday',
  greenhouse: 'Greenhouse',
  lever: 'Lever',
  ashby: 'Ashby',
  icims: 'iCIMS',
  email: 'Email',
  other: 'Direct',
}

function formatSalary(salary: Job['salary']): string {
  if (!salary) return ''
  const fmt = (n: number) =>
    n >= 1000 ? `${salary.currency === 'USD' ? '$' : ''}${Math.round(n / 1000)}k` : `${n}`
  return `${fmt(salary.min)} – ${fmt(salary.max)}`
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return '1d ago'
  if (days < 7) return `${days}d ago`
  if (days < 30) return `${Math.floor(days / 7)}w ago`
  return `${Math.floor(days / 30)}mo ago`
}

function CompanyInitial({ company }: { company: string }) {
  const colors = ['#7c3aed', '#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2']
  const idx = company.charCodeAt(0) % colors.length
  return (
    <div
      className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-lg"
      style={{ background: colors[idx] }}
    >
      {company[0]?.toUpperCase()}
    </div>
  )
}

function MatchBadge({ score }: { score: number }) {
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#6b7280'
  return (
    <div
      className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
      {score}% match
    </div>
  )
}

interface JobCardProps {
  job: Job
  isBackground?: boolean
}

export default function JobCard({ job, isBackground = false }: JobCardProps) {
  const atsColor = ATS_COLORS[job.atsType] || ATS_COLORS.other
  const atsLabel = ATS_LABELS[job.atsType] || 'Direct'

  return (
    <div
      className={`relative w-full h-full flex flex-col overflow-hidden rounded-3xl select-none ${isBackground ? 'pointer-events-none' : ''}`}
      style={{
        background: 'linear-gradient(145deg, #111827 0%, #0f172a 100%)',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)',
      }}
    >
      {/* Top gradient accent */}
      <div
        className="absolute inset-x-0 top-0 h-1 rounded-t-3xl flex-shrink-0"
        style={{ background: 'linear-gradient(90deg, #7c3aed, #4f46e5, #0891b2)' }}
      />

      {/* Content area — no overflow-y-auto so touch events reach Framer Motion drag handler */}
      <div className="flex-1 overflow-hidden pt-1">
        <div className="p-5 pb-3">
          {/* Header: logo + ATS badge */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              {job.companyLogo ? (
                <img
                  src={job.companyLogo}
                  alt={job.company}
                  className="w-12 h-12 rounded-2xl object-contain bg-white/10 p-1 flex-shrink-0"
                />
              ) : (
                <CompanyInitial company={job.company} />
              )}
              <div>
                <p className="text-sm font-medium text-slate-400">{job.company}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{ background: `${atsColor}20`, color: atsColor, border: `1px solid ${atsColor}30` }}
                  >
                    {atsLabel}
                  </span>
                </div>
              </div>
            </div>
            {job.matchScore !== undefined && <MatchBadge score={job.matchScore} />}
          </div>

          {/* Title */}
          <h2 className="text-xl font-bold text-white mb-1 leading-tight">{job.title}</h2>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3 text-sm text-slate-400">
            <span className="flex items-center gap-1">
              {job.locationType === 'remote' ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <MapPin className="w-3.5 h-3.5" />
              )}
              {job.locationType === 'remote' ? (
                <span className="text-emerald-400 font-medium">Remote</span>
              ) : (
                job.location
              )}
            </span>
            <span className="flex items-center gap-1">
              <Briefcase className="w-3.5 h-3.5" />
              {job.jobType.charAt(0).toUpperCase() + job.jobType.slice(1)}
            </span>
            {job.salary && (
              <span className="flex items-center gap-1 text-violet-400 font-semibold">
                <DollarSign className="w-3.5 h-3.5" />
                {formatSalary(job.salary)}
              </span>
            )}
            <span className="flex items-center gap-1 ml-auto">
              <Clock className="w-3.5 h-3.5" />
              {timeAgo(job.postedAt)}
            </span>
          </div>

          {/* Description snippet */}
          <p className="text-sm text-slate-400 leading-relaxed mb-3 line-clamp-4">
            {job.description}
          </p>

          {/* Skills */}
          <div className="flex flex-wrap gap-1.5">
            {job.skills.slice(0, 8).map(skill => (
              <span
                key={skill}
                className="text-xs px-2.5 py-1 rounded-lg font-medium"
                style={{
                  background: 'rgba(124, 58, 237, 0.15)',
                  color: '#a78bfa',
                  border: '1px solid rgba(124, 58, 237, 0.25)',
                }}
              >
                {skill}
              </span>
            ))}
            {job.skills.length > 8 && (
              <span className="text-xs px-2.5 py-1 rounded-lg text-slate-500 bg-white/5">
                +{job.skills.length - 8} more
              </span>
            )}
          </div>
        </div>
      </div>

      {/* AI recommendation reason */}
      {job.recommendedBecause && (
        <div className="px-5 py-2 flex items-center gap-1.5 flex-shrink-0" style={{ borderTop: '1px solid rgba(124,58,237,0.15)', background: 'rgba(124,58,237,0.06)' }}>
          <Sparkles className="w-3 h-3 text-violet-400 flex-shrink-0" />
          <p className="text-xs text-violet-400 line-clamp-1">{job.recommendedBecause}</p>
        </div>
      )}

      {/* Footer */}
      <div
        className="px-5 py-2.5 flex items-center justify-between flex-shrink-0"
        style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Building2 className="w-3.5 h-3.5" />
          {job.source === 'mock' ? 'Featured' : job.source === 'jsearch' ? 'Via JSearch' : 'Remotive'}
        </div>
        <p className="text-xs text-slate-600">Swipe or use buttons ↓</p>
      </div>
    </div>
  )
}
