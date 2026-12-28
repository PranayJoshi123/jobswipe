'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, MapPin, Briefcase, DollarSign, Clock, Wifi, ExternalLink,
  CheckCircle2, XCircle, Sparkles, ChevronDown, ChevronUp, Copy, Check,
} from 'lucide-react'
import type { Job, TailorResult } from '@/types'

const ATS_GUIDE: Record<string, { name: string; steps: string[] }> = {
  workday: {
    name: 'Workday',
    steps: [
      'Click "Open Apply Link" below',
      'Create a Workday account (or sign in with Google)',
      'Your tailored resume is ready — download it and upload',
      'Paste your cover letter in the "Cover Letter" field',
      'Fill in experience sections (pre-filled data copied to clipboard)',
    ],
  },
  greenhouse: {
    name: 'Greenhouse',
    steps: [
      'Click "Open Apply Link" below',
      'Fill in your name, email, and phone',
      'Upload the tailored resume (download below)',
      'Paste the cover letter when prompted',
    ],
  },
  lever: {
    name: 'Lever',
    steps: [
      'Click "Open Apply Link" below',
      'Enter your LinkedIn profile URL for quick apply',
      'Upload the tailored resume',
      'Add cover letter in the text field',
    ],
  },
  email: {
    name: 'Email Application',
    steps: [
      'An email draft has been prepared for you',
      'Attach the tailored resume',
      'Send to the hiring email below',
    ],
  },
  other: {
    name: 'Direct Application',
    steps: [
      'Click "Open Apply Link" to go to the company careers page',
      'Upload your tailored resume',
      'Use the cover letter provided below',
    ],
  },
}

function formatSalary(salary: Job['salary']): string {
  if (!salary) return 'Not disclosed'
  const sym = salary.currency === 'USD' ? '$' : salary.currency
  const fmt = (n: number) => n >= 1000 ? `${sym}${Math.round(n / 1000)}k` : `${sym}${n}`
  return `${fmt(salary.min)} – ${fmt(salary.max)} / ${salary.period}`
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return '1 day ago'
  if (days < 7) return `${days} days ago`
  return `${Math.floor(days / 7)} weeks ago`
}

interface JobDetailsModalProps {
  job: Job | null
  onClose: () => void
  onApply: (job: Job) => void
  onSkip: (job: Job) => void
}

export default function JobDetailsModal({ job, onClose, onApply, onSkip }: JobDetailsModalProps) {
  const [tailoring, setTailoring] = useState(false)
  const [tailorResult, setTailorResult] = useState<TailorResult | null>(null)
  const [showResume, setShowResume] = useState(false)
  const [showCover, setShowCover] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleTailor = async () => {
    if (!job) return
    setTailoring(true)
    try {
      const res = await fetch('/api/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobTitle: job.title,
          jobDescription: job.description,
          requiredSkills: job.skills,
        }),
      })
      const data = await res.json()
      if (data.tailoredResume) {
        setTailorResult(data)
      }
    } finally {
      setTailoring(false)
    }
  }

  const handleCopyAndApply = () => {
    if (!job) return
    const textToCopy = [
      `Job: ${job.title} at ${job.company}`,
      `Location: ${job.location}`,
      tailorResult?.coverLetter || '',
    ].join('\n\n')
    navigator.clipboard.writeText(textToCopy).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const atsGuide = ATSGUIDE(job?.atsType)

  if (!job) return null

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Backdrop */}
        <motion.div
          className="absolute inset-0"
          style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          className="relative w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl"
          style={{
            background: 'linear-gradient(145deg, #111827 0%, #0f172a 100%)',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 25px 60px rgba(0,0,0,0.8)',
          }}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        >
          {/* Top accent */}
          <div
            className="sticky top-0 h-1 rounded-t-3xl z-10"
            style={{ background: 'linear-gradient(90deg, #7c3aed, #4f46e5, #0891b2)' }}
          />

          <div className="p-6">
            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                {job.companyLogo ? (
                  <img src={job.companyLogo} alt={job.company} className="w-16 h-16 rounded-2xl object-contain bg-white/10 p-1" />
                ) : (
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-bold"
                    style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
                  >
                    {job.company[0]}
                  </div>
                )}
                <div>
                  <h2 className="text-xl font-bold text-white">{job.title}</h2>
                  <p className="text-slate-400 font-medium">{job.company}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Meta */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              {[
                { icon: <MapPin className="w-4 h-4" />, label: job.locationType === 'remote' ? 'Remote' : job.location },
                { icon: <Briefcase className="w-4 h-4" />, label: job.jobType.charAt(0).toUpperCase() + job.jobType.slice(1) },
                { icon: <DollarSign className="w-4 h-4" />, label: formatSalary(job.salary) },
                { icon: <Clock className="w-4 h-4" />, label: `Posted ${timeAgo(job.postedAt)}` },
              ].map(({ icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-slate-300"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  <span className="text-violet-400">{icon}</span>
                  {label}
                </div>
              ))}
            </div>

            {/* Match score */}
            {job.matchScore !== undefined && (
              <div
                className="flex items-center gap-3 p-4 rounded-xl mb-6"
                style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}
              >
                <div className="flex-shrink-0 text-2xl font-black text-emerald-400">{job.matchScore}%</div>
                <div>
                  <p className="font-semibold text-emerald-400 text-sm">Profile Match</p>
                  <p className="text-xs text-slate-400">Based on your skills and experience</p>
                </div>
                <div
                  className="ml-auto h-2 rounded-full overflow-hidden"
                  style={{ width: 80, background: 'rgba(255,255,255,0.1)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${job.matchScore}%`, background: 'linear-gradient(90deg, #10b981, #34d399)' }}
                  />
                </div>
              </div>
            )}

            {/* Skills */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-wider">Required Skills</h3>
              <div className="flex flex-wrap gap-2">
                {job.skills.map(skill => (
                  <span
                    key={skill}
                    className="text-xs px-2.5 py-1 rounded-lg font-medium"
                    style={{ background: 'rgba(124,58,237,0.15)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.25)' }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-wider">About the Role</h3>
              <p className="text-sm text-slate-400 leading-relaxed whitespace-pre-wrap">{job.description}</p>
            </div>

            {/* Requirements */}
            {job.requirements.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-wider">Requirements</h3>
                <ul className="space-y-2">
                  {job.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-400">
                      <span className="mt-1 text-violet-400">•</span>
                      {req}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* AI Tailoring */}
            <div
              className="rounded-2xl mb-6 overflow-hidden"
              style={{ border: '1px solid rgba(124,58,237,0.3)' }}
            >
              <div className="p-4" style={{ background: 'rgba(124,58,237,0.1)' }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-violet-400" />
                    <h3 className="font-semibold text-white">AI Resume Tailoring</h3>
                  </div>
                  {!tailorResult && (
                    <button
                      onClick={handleTailor}
                      disabled={tailoring}
                      className="px-4 py-1.5 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
                    >
                      {tailoring ? (
                        <span className="flex items-center gap-2">
                          <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Tailoring…
                        </span>
                      ) : 'Tailor Resume'}
                    </button>
                  )}
                </div>
                {!tailorResult && (
                  <p className="text-xs text-slate-400 mt-1">
                    Claude AI rewrites your resume to match this job description
                  </p>
                )}
              </div>

              {tailorResult && (
                <div className="p-4 space-y-4">
                  {/* Match breakdown */}
                  <div className="flex gap-3">
                    <div className="flex-1 p-3 rounded-xl" style={{ background: 'rgba(16,185,129,0.1)' }}>
                      <p className="text-xs text-emerald-400 font-semibold mb-1.5">Matching Skills</p>
                      <div className="flex flex-wrap gap-1">
                        {(tailorResult.matchingSkills ?? []).map(s => (
                          <span key={s} className="text-xs px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">{s}</span>
                        ))}
                      </div>
                    </div>
                    {(tailorResult.missingSkills ?? []).length > 0 && (
                      <div className="flex-1 p-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)' }}>
                        <p className="text-xs text-red-400 font-semibold mb-1.5">To Learn</p>
                        <div className="flex flex-wrap gap-1">
                          {tailorResult.missingSkills.slice(0, 4).map(s => (
                            <span key={s} className="text-xs px-1.5 py-0.5 rounded bg-red-500/20 text-red-300">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Tailored Resume */}
                  <div>
                    <button
                      onClick={() => setShowResume(!showResume)}
                      className="w-full flex items-center justify-between p-3 rounded-xl text-sm font-medium text-white hover:bg-white/5 transition-colors"
                      style={{ border: '1px solid rgba(255,255,255,0.08)' }}
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        View Tailored Resume
                      </span>
                      {showResume ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </button>
                    {showResume && (
                      <div className="mt-2 rounded-xl overflow-auto" style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.08)', maxHeight: '400px' }}>
                        {tailorResult.tailoredResume ? (
                          <pre className="p-4 text-xs text-slate-300 font-mono leading-relaxed whitespace-pre-wrap">
                            {tailorResult.tailoredResume}
                          </pre>
                        ) : (
                          <p className="text-xs text-slate-500 p-4 text-center">Resume preview unavailable — add ANTHROPIC_API_KEY to .env.local for AI tailoring.</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Cover Letter */}
                  <div>
                    <button
                      onClick={() => setShowCover(!showCover)}
                      className="w-full flex items-center justify-between p-3 rounded-xl text-sm font-medium text-white hover:bg-white/5 transition-colors"
                      style={{ border: '1px solid rgba(255,255,255,0.08)' }}
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-violet-400" />
                        View Cover Letter
                      </span>
                      {showCover ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </button>
                    {showCover && (
                      <pre className="mt-2 p-4 rounded-xl text-xs text-slate-300 overflow-auto max-h-60 font-mono leading-relaxed whitespace-pre-wrap"
                        style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)' }}>
                        {tailorResult.coverLetter}
                      </pre>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ATS Guide */}
            {atsGuide && (
              <div
                className="rounded-2xl p-4 mb-6"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                <h3 className="text-sm font-semibold text-slate-300 mb-3">
                  How to apply via {atsGuide.name}
                </h3>
                <ol className="space-y-2">
                  {atsGuide.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3 text-xs text-slate-400">
                      <span
                        className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold"
                        style={{ background: 'rgba(124,58,237,0.3)', color: '#a78bfa' }}
                      >
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3 sticky bottom-0 py-2" style={{ background: 'linear-gradient(to top, #111827 80%, transparent)' }}>
              <button
                onClick={() => { onSkip(job); onClose() }}
                className="flex-1 py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all hover:bg-red-500/20 active:scale-95"
                style={{ border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}
              >
                <XCircle className="w-4 h-4" />
                Skip
              </button>

              <button
                onClick={handleCopyAndApply}
                className="w-12 rounded-xl flex items-center justify-center transition-all hover:bg-white/10 active:scale-95"
                style={{ border: '1px solid rgba(255,255,255,0.1)', color: copied ? '#10b981' : '#94a3b8' }}
                title="Copy profile data"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>

              <button
                onClick={() => {
                  onApply(job)
                  onClose()
                }}
                className="flex-1 py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 text-white transition-all hover:opacity-90 active:scale-95"
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
              >
                <CheckCircle2 className="w-4 h-4" />
                Apply Now
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

function ATSGUIDE(atsType?: string) {
  if (!atsType) return null
  return ATS_GUIDE[atsType] || ATS_GUIDE.other
}
