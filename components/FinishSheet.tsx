'use client'

import { useState } from 'react'
import { Check, Copy, Download, ExternalLink } from 'lucide-react'
import Sheet from './Sheet'
import { api, errorText } from '@/lib/api'
import type { Job, QuickAnswers, UserProfile } from '@/types'

interface Props {
  applicationId: string
  job: Job
  profile: UserProfile
  answers: QuickAnswers | null
  resumeName: string | null
  onClose: (applied: boolean) => void
}

// Shown when the browser extension isn't installed (always the case on phones).
export default function FinishSheet({ applicationId, job, profile, answers, resumeName, onClose }: Props) {
  const [copied, setCopied] = useState('')
  const [opened, setOpened] = useState(false)
  const [error, setError] = useState('')
  const rows = [
    ['Name', profile.name], ['Email', profile.email], ['Phone', profile.phone], ['Location', profile.location],
    ['LinkedIn', profile.linkedinUrl], ['GitHub', profile.githubUrl], ['Current salary', answers?.currentCtc],
    ['Expected salary', answers?.expectedCtc], ['Notice period', answers?.noticePeriod], ['Pitch', answers?.pitch],
  ].filter((r): r is [string, string] => !!r[1])

  const copy = async (label: string, value: string) => {
    await navigator.clipboard.writeText(value).catch(() => {})
    setCopied(label)
  }

  const markApplied = async () => {
    try {
      await api('/api/applications', 'PATCH', { id: applicationId, status: 'applied' })
      onClose(true)
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <Sheet title={`Finish applying at ${job.company}`} onClose={() => onClose(false)}>
      <div className="overflow-y-auto space-y-3 pr-1">
        <p className="text-sm text-slate-400">
          {job.company} only accepts applications through its own form. Open it, tap to copy your details, then submit.
          <span className="hidden lg:inline"> Install the JobSwipe browser extension to have the form filled in for you.</span>
        </p>
        <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)} className="btn-primary w-full py-3">
          <ExternalLink className="w-4 h-4" />Open {job.company}&apos;s application form
        </a>
        {resumeName && <a href="/api/resume" className="btn-ghost w-full py-2.5"><Download className="w-4 h-4" />Download resume to attach</a>}
        <div className="rounded-xl divide-y divide-white/5" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
          {rows.map(([label, value]) => (
            <button key={label} onClick={() => copy(label, value)} className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-white/5">
              <span className="text-xs text-slate-500 w-28 flex-shrink-0">{label}</span>
              <span className="text-sm text-slate-200 truncate flex-1">{value}</span>
              {copied === label ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-500" />}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </div>
      <div className="flex gap-3 mt-4 flex-shrink-0">
        <button onClick={() => onClose(false)} className="btn-ghost flex-1 py-3">Finish later</button>
        <button onClick={markApplied} disabled={!opened} className="btn-primary flex-1 py-3">I submitted it</button>
      </div>
    </Sheet>
  )
}
