import { Building2, Clock, MapPin, Sparkles, Wallet, Wifi } from 'lucide-react'
import { ATS, SOURCE_LABEL, timeAgo } from '@/lib/format'
import type { RankedJob } from '@/types'

const COLORS = ['#7c3aed', '#2563eb', '#059669', '#d97706', '#dc2626', '#0891b2']

export function CompanyLogo({ company, logo }: { company: string; logo?: string }) {
  if (logo) return <img src={logo} alt="" draggable={false} className="w-12 h-12 rounded-2xl object-contain bg-white/10 p-1 flex-shrink-0" />
  return (
    <span className="w-12 h-12 rounded-2xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0" style={{ background: COLORS[company.charCodeAt(0) % COLORS.length] }}>
      {company[0]?.toUpperCase()}
    </span>
  )
}

export function JobMeta({ job }: { job: RankedJob }) {
  const Place = job.locationType === 'remote' ? Wifi : MapPin
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-400">
      <span className="flex items-center gap-1 min-w-0"><Place className="w-3.5 h-3.5 flex-shrink-0" /><span className="line-clamp-2">{job.location || 'Location not listed'}</span></span>
      {job.salaryText && <span className="flex items-center gap-1 text-violet-400 font-semibold"><Wallet className="w-3.5 h-3.5" />{job.salaryText}</span>}
      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{timeAgo(job.postedAt)}</span>
    </div>
  )
}

export function SkillChips({ job, limit }: { job: RankedJob; limit?: number }) {
  const others = job.skills.filter(s => !job.matchedSkills.includes(s))
  const all = [...job.matchedSkills, ...others]
  const shown = all.slice(0, limit)
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map(s => <span key={s} className={`chip ${job.matchedSkills.includes(s) ? 'chip-on' : ''}`}>{job.matchedSkills.includes(s) && '✓ '}{s}</span>)}
      {all.length > shown.length && <span className="chip">+{all.length - shown.length} more</span>}
    </div>
  )
}

export default function JobCard({ job }: { job: RankedJob }) {
  const ats = ATS[job.atsType]
  const matchColor = job.matchScore >= 70 ? '#10b981' : job.matchScore >= 45 ? '#f59e0b' : '#94a3b8'
  return (
    <div className="panel relative w-full h-full flex flex-col overflow-hidden rounded-3xl">
      <div className="h-1 flex-shrink-0" style={{ background: 'linear-gradient(90deg, #7c3aed, #4f46e5, #0891b2)' }} />
      {/* pan-y must be set on the scroller itself, or mobile browsers take the sideways swipe for scrolling. */}
      <div className="flex-1 min-h-0 overflow-y-auto p-5" style={{ touchAction: 'pan-y' }}>
        <div className="flex items-start gap-3 mb-3">
          <CompanyLogo company={job.company} logo={job.companyLogo} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-300 truncate">{job.company}</p>
            <span className="text-xs font-semibold" style={{ color: ats.color }}>{ats.label}</span>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap" style={{ background: `${matchColor}20`, color: matchColor, border: `1px solid ${matchColor}40` }}>
            {job.matchScore}% match
          </span>
        </div>
        <h2 className="text-xl font-bold text-white mb-1.5 leading-tight">{job.title}</h2>
        <div className="mb-3"><JobMeta job={job} /></div>
        <div className="mb-3"><SkillChips job={job} limit={9} /></div>
        <p className="text-sm text-slate-400 leading-relaxed whitespace-pre-line line-clamp-[12]">{job.description}</p>
      </div>
      {job.recommendedBecause && (
        <p className="px-5 py-2 flex items-center gap-1.5 text-xs text-violet-400 flex-shrink-0" style={{ background: 'rgba(124,58,237,0.08)' }}>
          <Sparkles className="w-3 h-3 flex-shrink-0" />{job.recommendedBecause}
        </p>
      )}
      <p className="px-5 py-2.5 flex items-center gap-1.5 text-xs text-slate-500 flex-shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <Building2 className="w-3.5 h-3.5" />{SOURCE_LABEL[job.source]}
      </p>
    </div>
  )
}
