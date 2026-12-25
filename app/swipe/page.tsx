'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Zap, Briefcase, LayoutGrid, RefreshCw, Settings,
  CheckCircle2, XCircle, Sparkles, ChevronDown, ChevronUp,
  MapPin, DollarSign, Wifi, ExternalLink, Loader2,
} from 'lucide-react'
import Link from 'next/link'
import SwipeStack from '@/components/SwipeStack'
import JobDetailsModal from '@/components/JobDetailsModal'
import QuickApplyModal from '@/components/QuickApplyModal'
import type { Job, TailorResult } from '@/types'

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6">
      <div
        className="w-20 h-20 rounded-3xl flex items-center justify-center"
        style={{ background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.3)' }}
      >
        <Zap className="w-10 h-10 text-violet-400 animate-pulse" />
      </div>
      <div className="text-center">
        <p className="text-white font-semibold mb-1">Loading your job feed…</p>
        <p className="text-slate-400 text-sm">Collecting real jobs from top boards</p>
      </div>
      <div className="flex gap-2">
        {[0, 1, 2].map(i => (
          <div key={i} className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#7c3aed', animationDelay: `${i * 0.2}s` }} />
        ))}
      </div>
    </div>
  )
}

// ─── Desktop right panel ───────────────────────────────────────────────────────
function JobDetailPanel({
  job,
  applying,
  onApply,
  onSkip,
}: {
  job: Job | null
  applying: boolean
  onApply: (j: Job, tailored?: TailorResult) => void
  onSkip: (j: Job) => void
}) {
  const [tailoring, setTailoring] = useState(false)
  const [tailorResult, setTailorResult] = useState<TailorResult | null>(null)
  const [showResume, setShowResume] = useState(false)
  const [prevJobId, setPrevJobId] = useState<string | null>(null)

  // Reset tailor result when job changes
  if (job && job.id !== prevJobId) {
    setPrevJobId(job.id)
    setTailorResult(null)
    setShowResume(false)
  }

  const handleTailor = async () => {
    if (!job) return
    setTailoring(true)
    try {
      const res = await fetch('/api/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobTitle: job.title, jobDescription: job.description, requiredSkills: job.skills }),
      })
      const data = await res.json()
      // Guard: only set if we got a real TailorResult back (not a bare error)
      if (data.tailoredResume) {
        setTailorResult(data)
      }
    } finally {
      setTailoring(false)
    }
  }

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center gap-4 px-8">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(124,58,237,0.1)' }}>
          <Briefcase className="w-8 h-8 text-violet-400" />
        </div>
        <p className="text-slate-400 text-sm">Swipe through jobs to see details here</p>
      </div>
    )
  }

  const formatSalary = (s: Job['salary']) => {
    if (!s) return null
    const sym = s.currency === 'USD' ? '$' : s.currency
    const f = (n: number) => n >= 1000 ? `${sym}${Math.round(n / 1000)}k` : `${sym}${n}`
    return `${f(s.min)} – ${f(s.max)}`
  }

  return (
    <div className="h-full overflow-y-auto flex flex-col gap-5 py-2 pr-1">
      {/* Header */}
      <div>
        <div className="flex items-start gap-3 mb-3">
          {job.companyLogo ? (
            <img src={job.companyLogo} alt={job.company} className="w-14 h-14 rounded-2xl object-contain bg-white/10 p-1 flex-shrink-0" />
          ) : (
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
              {job.company[0]}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white leading-tight">{job.title}</h2>
            <p className="text-sm text-slate-400">{job.company}</p>
          </div>
        </div>

        {/* Meta chips */}
        <div className="flex flex-wrap gap-2 mb-3">
          <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)', color: '#94a3b8' }}>
            {job.locationType === 'remote' ? <Wifi className="w-3 h-3 text-emerald-400" /> : <MapPin className="w-3 h-3" />}
            {job.locationType === 'remote' ? <span className="text-emerald-400">Remote</span> : job.location}
          </span>
          {job.salary && (
            <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-semibold" style={{ background: 'rgba(124,58,237,0.12)', color: '#a78bfa' }}>
              <DollarSign className="w-3 h-3" />{formatSalary(job.salary)}
            </span>
          )}
          {job.matchScore !== undefined && (
            <span className="text-xs px-2.5 py-1 rounded-lg font-bold" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981' }}>
              {job.matchScore}% match
            </span>
          )}
        </div>

        {/* Skills */}
        <div className="flex flex-wrap gap-1.5">
          {job.skills.slice(0, 8).map(s => (
            <span key={s} className="text-xs px-2 py-0.5 rounded-md" style={{ background: 'rgba(124,58,237,0.15)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.2)' }}>
              {s}
            </span>
          ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">About the Role</p>
        <p className="text-sm text-slate-400 leading-relaxed line-clamp-6">{job.description}</p>
      </div>

      {/* AI Tailoring */}
      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(124,58,237,0.25)', background: 'rgba(124,58,237,0.06)' }}>
        <div className="p-4">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span className="text-sm font-semibold text-white">AI Resume Tailoring</span>
            </div>
            {!tailorResult && (
              <button
                onClick={handleTailor}
                disabled={tailoring}
                className="text-xs px-3 py-1.5 rounded-lg font-semibold text-white disabled:opacity-50 transition-all hover:opacity-90 active:scale-95"
                style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
              >
                {tailoring ? (
                  <span className="flex items-center gap-1.5"><Loader2 className="w-3 h-3 animate-spin" />Tailoring…</span>
                ) : 'Tailor'}
              </button>
            )}
          </div>
          {!tailorResult && <p className="text-xs text-slate-500">Claude rewrites your resume to match this JD</p>}
        </div>

        {tailorResult && (
          <div className="px-4 pb-4 space-y-3">
            <div className="flex gap-2 text-xs">
              <span className="font-bold text-2xl text-violet-400">{tailorResult.matchScore}%</span>
              <div className="flex flex-col justify-center">
                <span className="text-slate-300 font-medium">AI Match Score</span>
                <span className="text-slate-500">{tailorResult.matchingSkills?.length ?? 0} skills matched</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {(tailorResult.matchingSkills ?? []).slice(0, 5).map(s => (
                <span key={s} className="text-xs px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">{s}</span>
              ))}
            </div>
            <button
              onClick={() => setShowResume(!showResume)}
              className="w-full flex items-center justify-between p-2.5 rounded-xl text-xs text-slate-300 hover:bg-white/5 transition-colors"
              style={{ border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <span>View tailored resume</span>
              {showResume ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {showResume && (
              <div
                className="rounded-xl overflow-auto"
                style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.08)', maxHeight: '320px' }}
              >
                {tailorResult.tailoredResume ? (
                  <pre className="text-xs text-slate-300 p-4 font-mono whitespace-pre-wrap leading-relaxed">
                    {tailorResult.tailoredResume}
                  </pre>
                ) : (
                  <p className="text-xs text-slate-500 p-4 text-center">Resume preview unavailable — add your ANTHROPIC_API_KEY to .env.local for AI tailoring.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 mt-auto pb-2">
        <button
          onClick={() => onSkip(job)}
          className="flex-1 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all hover:bg-red-500/15 active:scale-95"
          style={{ border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}
        >
          <XCircle className="w-4 h-4" /> Skip
        </button>
        <button
          onClick={() => onApply(job, tailorResult ?? undefined)}
          disabled={applying}
          className="flex-1 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 text-white transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
        >
          {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          {applying ? 'Applying…' : 'Apply Now'}
        </button>
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function SwipePage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [collecting, setCollecting] = useState(false)
  const [currentJob, setCurrentJob] = useState<Job | null>(null)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)   // mobile modal
  const [applying, setApplying] = useState(false)
  const [skipCount, setSkipCount] = useState(0)
  const [applyCount, setApplyCount] = useState(0)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'skip' | 'error' } | null>(null)
  const [quickApplyJob, setQuickApplyJob] = useState<{ job: Job; tailorResult?: TailorResult | null } | null>(null)

  const showToast = (msg: string, type: 'success' | 'skip' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const collectAndLoad = useCallback(async () => {
    setCollecting(true)
    await fetch('/api/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Data Engineer' }),
    })
    const res = await fetch('/api/jobs?limit=50')
    const data = await res.json()
    setJobs(data.jobs || [])
    setCurrentJob(data.jobs?.[0] ?? null)
    setCollecting(false)
  }, [])

  const loadJobs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/jobs?limit=50')
      const data = await res.json()
      if (data.jobs?.length > 0) {
        setJobs(data.jobs)
        setCurrentJob(data.jobs[0] ?? null)
      } else {
        // No unswiped jobs — collect a fresh batch (always includes 100 mock jobs)
        await collectAndLoad()
      }
    } finally {
      setLoading(false)
    }
  }, [collectAndLoad])

  useEffect(() => { loadJobs() }, [loadJobs])

  const handleSkip = useCallback(async (job: Job) => {
    setSkipCount(c => c + 1)
    showToast(`Skipped ${job.company}`, 'skip')
    fetch('/api/swipe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jobId: job.id, action: 'skip' }) })
  }, [])

  // Opens the Quick Apply modal; actual apply happens in handleQuickApplyConfirm
  const handleApply = useCallback(async (job: Job, tailorResult?: TailorResult | null) => {
    setQuickApplyJob({ job, tailorResult })
  }, [])

  const handleQuickApplyConfirm = useCallback(async (answers: Record<string, unknown>) => {
    const { job, tailorResult } = quickApplyJob!
    setApplying(true)
    setQuickApplyJob(null)
    try {
      const res = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job,
          tailoredResume: tailorResult?.tailoredResume,
          coverLetter: tailorResult?.coverLetter,
          quickAnswers: answers,
        }),
      })
      const data = await res.json()

      if (data.success) {
        setApplyCount(c => c + 1)
        showToast(`✓ Applied to ${job.title} at ${job.company}!`, 'success')
      } else if (data.redirectUrl) {
        window.open(data.redirectUrl, '_blank', 'noopener,noreferrer')
        setApplyCount(c => c + 1)
        const atsName = data.method === 'workday' ? 'Workday' : 'ATS'
        showToast(`Opening ${atsName} — complete the form there`, 'success')
      } else {
        showToast(data.message || 'Apply failed', 'error')
      }
    } catch {
      showToast('Network error — try again', 'error')
    } finally {
      setApplying(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickApplyJob])

  const handleCollect = async () => {
    await collectAndLoad()
    showToast('New jobs loaded!', 'success')
  }

  const toastBg: Record<string, string> = {
    success: 'linear-gradient(135deg, #10b981, #059669)',
    skip: 'rgba(31,41,55,0.95)',
    error: 'linear-gradient(135deg, #ef4444, #dc2626)',
  }

  return (
    <div className="min-h-screen mesh-bg flex flex-col overflow-hidden" style={{ height: '100dvh' }}>
      {/* Toast */}
      {toast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl text-sm font-semibold text-white shadow-2xl whitespace-nowrap"
          style={{
            background: toastBg[toast.type],
            border: '1px solid rgba(255,255,255,0.1)',
            maxWidth: 'calc(100vw - 2rem)',
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Nav */}
      <nav
        className="flex items-center justify-between px-4 sm:px-6 py-3 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white text-sm hidden sm:block">JobSwipe</span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={handleCollect}
            disabled={collecting}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${collecting ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link href="/applications" className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-all">
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Applications</span>
            {applyCount > 0 && (
              <span className="w-4 h-4 rounded-full flex items-center justify-center font-bold text-white" style={{ background: '#7c3aed', fontSize: 10 }}>
                {applyCount}
              </span>
            )}
          </Link>
          <Link href="/onboarding" className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all">
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </nav>

      {/* Main content */}
      <div className="flex-1 overflow-hidden flex">
        {loading || collecting ? (
          <div className="flex-1 flex items-center justify-center">
            <LoadingState />
          </div>
        ) : (
          <>
            {/* ── Mobile layout: full-width card stack ── */}
            <div className="lg:hidden flex-1 flex flex-col items-center justify-center px-4 py-4 overflow-hidden">
              <div className="w-full max-w-sm h-full flex flex-col">
                <SwipeStack
                  jobs={jobs}
                  onSkip={handleSkip}
                  onApply={(job) => handleApply(job)}
                  onViewDetails={setSelectedJob}
                  onCurrentJobChange={setCurrentJob}
                  skipCount={skipCount}
                  applyCount={applyCount}
                  applying={applying}
                />
              </div>
            </div>

            {/* ── Desktop layout: 2-column ── */}
            <div className="hidden lg:flex flex-1 overflow-hidden">
              {/* Left: card stack */}
              <div
                className="flex flex-col items-center justify-center px-8 py-6 flex-shrink-0"
                style={{ width: 480, borderRight: '1px solid rgba(255,255,255,0.06)' }}
              >
                <div className="w-full h-full flex flex-col" style={{ maxWidth: 400 }}>
                  <SwipeStack
                    jobs={jobs}
                    onSkip={handleSkip}
                    onApply={(job) => handleApply(job)}
                    onViewDetails={setSelectedJob}
                    onCurrentJobChange={setCurrentJob}
                    skipCount={skipCount}
                    applyCount={applyCount}
                    applying={applying}
                  />
                </div>
              </div>

              {/* Right: job detail panel */}
              <div className="flex-1 px-8 py-6 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between mb-5 flex-shrink-0">
                  <h2 className="text-base font-semibold text-slate-300">Job Details</h2>
                  {currentJob && (
                    <button
                      onClick={() => setSelectedJob(currentJob)}
                      className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Full view
                    </button>
                  )}
                </div>
                <div className="flex-1 overflow-hidden">
                  <JobDetailPanel
                    job={currentJob}
                    applying={applying}
                    onApply={(job, tailored) => handleApply(job, tailored)}
                    onSkip={handleSkip}
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Mobile modal */}
      <JobDetailsModal
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onApply={(job) => { handleApply(job); setSelectedJob(null) }}
        onSkip={(job) => { handleSkip(job); setSelectedJob(null) }}
      />

      {/* Quick Apply modal */}
      {quickApplyJob && (
        <QuickApplyModal
          job={quickApplyJob.job}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onConfirm={handleQuickApplyConfirm as any}
          onClose={() => setQuickApplyJob(null)}
        />
      )}
    </div>
  )
}
