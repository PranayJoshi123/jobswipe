'use client'

import { useState } from 'react'
import { CheckCircle2, ChevronDown, ExternalLink, Loader2, Sparkles, XCircle } from 'lucide-react'
import { CompanyLogo, JobMeta, SkillChips } from './JobCard'
import { api, errorText } from '@/lib/api'
import type { RankedJob, TailorResult } from '@/types'

function Tailor({ job, result, onResult }: { job: RankedJob; result?: TailorResult; onResult: (r: TailorResult) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      onResult(await api<TailorResult>('/api/tailor', 'POST', { jobId: job.id }))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-2xl p-4" style={{ border: '1px solid rgba(124,58,237,0.25)', background: 'rgba(124,58,237,0.06)' }}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-white"><Sparkles className="w-4 h-4 text-violet-400" />AI resume tailoring</span>
        {!result && (
          <button onClick={run} disabled={busy} className="btn-primary px-3 py-1.5">
            {busy && <Loader2 className="w-3 h-3 animate-spin" />}{busy ? 'Tailoring…' : 'Tailor'}
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-red-400 mt-2">{error}</p>}
      {result && [['Tailored resume', result.tailoredResume], ['Cover letter', result.coverLetter]].map(([title, text]) => (
        <details key={title} className="mt-3 group">
          <summary className="flex items-center justify-between cursor-pointer text-sm text-slate-300 list-none">{title}<ChevronDown className="w-4 h-4 group-open:rotate-180" /></summary>
          <button onClick={() => navigator.clipboard.writeText(text)} className="text-xs font-semibold text-violet-400 my-2">Copy text</button>
          <pre className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed max-h-72 overflow-auto p-3 rounded-xl bg-black/30">{text}</pre>
        </details>
      ))}
    </div>
  )
}

interface Props {
  job: RankedJob
  tailored?: TailorResult
  onTailored: (r: TailorResult) => void
  onApply: () => void
  onSkip: () => void
}

export default function JobDetails({ job, tailored, onTailored, onApply, onSkip }: Props) {
  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto space-y-5 pr-1">
        <div className="flex items-start gap-3">
          <CompanyLogo company={job.company} logo={job.companyLogo} />
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white leading-tight">{job.title}</h2>
            <p className="text-sm text-slate-400">{job.company}</p>
          </div>
        </div>
        <JobMeta job={job} />
        <a href={job.careersUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-violet-400 hover:text-violet-300">
          <ExternalLink className="w-4 h-4" />View the original posting
        </a>
        <div>
          <p className="field-label">Skills: {job.matchedSkills.length} of {job.skills.length} match yours</p>
          <SkillChips job={job} />
        </div>
        <Tailor key={job.id} job={job} result={tailored} onResult={onTailored} />
        <div>
          <p className="field-label">About the role</p>
          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line break-words">{job.description}</p>
        </div>
      </div>
      <div className="flex gap-3 pt-3 flex-shrink-0">
        <button onClick={onSkip} className="btn-ghost flex-1 py-3" style={{ color: '#f87171', borderColor: 'rgba(239,68,68,0.3)' }}><XCircle className="w-4 h-4" />Skip</button>
        <button onClick={onApply} className="btn-primary flex-1 py-3" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}><CheckCircle2 className="w-4 h-4" />Apply</button>
      </div>
    </div>
  )
}
