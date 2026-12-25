'use client'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ChevronDown, Loader2, CheckCircle, Sparkles } from 'lucide-react'
import type { Job } from '@/types'

interface QuickAnswers {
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
}

interface Props {
  job: Job
  onConfirm: (answers: QuickAnswers) => Promise<void>
  onClose: () => void
}

const NOTICE_OPTIONS = ['Immediate', '15 days', '30 days', '45 days', '60 days', '90 days', '3 months', '6 months']
const WORK_MODE_OPTIONS: Array<'Remote' | 'Hybrid' | 'Onsite'> = ['Remote', 'Hybrid', 'Onsite']

export default function QuickApplyModal({ job, onConfirm, onClose }: Props) {
  const [answers, setAnswers] = useState<QuickAnswers>({
    currentCtc: '',
    expectedCtc: '',
    noticePeriod: '30 days',
    totalExperience: '6 years',
    relevantExperience: '6 years',
    currentLocation: 'Mumbai, India',
    willingToRelocate: true,
    preferredWorkMode: 'Remote',
    linkedinUrl: '',
    githubUrl: '',
    pitch: '',
  })
  const [prefilled, setPrefilled] = useState<Set<string>>(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    fetch('/api/quick-answers')
      .then(r => r.json())
      .then(data => {
        const filled = new Set<string>()
        const merged: Partial<QuickAnswers> = {}
        const fields: (keyof QuickAnswers)[] = [
          'currentCtc', 'expectedCtc', 'noticePeriod', 'totalExperience', 'relevantExperience',
          'currentLocation', 'willingToRelocate', 'preferredWorkMode', 'linkedinUrl', 'githubUrl', 'pitch',
        ]
        for (const f of fields) {
          const val = data[f]
          if (val !== undefined && val !== '') {
            (merged as Record<string, unknown>)[f] = val
            filled.add(f)
          }
        }
        setAnswers(prev => ({ ...prev, ...merged }))
        setPrefilled(filled)
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [])

  const set = (field: keyof QuickAnswers, value: string | boolean) =>
    setAnswers(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async () => {
    setSubmitting(true)
    // Save answers for future use
    await fetch('/api/quick-answers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(answers),
    }).catch(() => {})
    await onConfirm(answers)
    setSubmitting(false)
  }

  const isRemoteJob = job.locationType === 'remote'

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
        {/* Backdrop */}
        <motion.div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        />

        {/* Sheet */}
        <motion.div
          className="relative w-full max-w-lg bg-gray-900 border border-white/10 rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-hidden flex flex-col z-10"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        >
          {/* Header */}
          <div className="flex items-start justify-between p-5 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles size={16} className="text-indigo-400" />
                <span className="text-xs text-indigo-400 font-medium uppercase tracking-wider">Quick Apply</span>
              </div>
              <h2 className="text-white font-bold text-lg leading-tight">{job.title}</h2>
              <p className="text-gray-400 text-sm">{job.company} · {job.location}</p>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors">
              <X size={20} />
            </button>
          </div>

          {/* Body */}
          <div className="overflow-y-auto flex-1 p-5 space-y-4">
            {!loaded ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 size={24} className="text-indigo-400 animate-spin" />
              </div>
            ) : (
              <>
                {prefilled.size > 0 && (
                  <div className="flex items-center gap-2 px-3 py-2 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <CheckCircle size={14} className="text-green-400 flex-shrink-0" />
                    <p className="text-green-400 text-xs">{prefilled.size} fields auto-filled from previous applications</p>
                  </div>
                )}

                {/* Compensation */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Compensation</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Current CTC" prefilled={prefilled.has('currentCtc')}>
                      <input
                        type="text"
                        placeholder="e.g. 18 LPA"
                        value={answers.currentCtc}
                        onChange={e => set('currentCtc', e.target.value)}
                        className="input-field"
                      />
                    </Field>
                    <Field label="Expected CTC" prefilled={prefilled.has('expectedCtc')}>
                      <input
                        type="text"
                        placeholder="e.g. 25 LPA"
                        value={answers.expectedCtc}
                        onChange={e => set('expectedCtc', e.target.value)}
                        className="input-field"
                      />
                    </Field>
                  </div>
                </div>

                {/* Availability */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Availability</h3>
                  <Field label="Notice Period" prefilled={prefilled.has('noticePeriod')}>
                    <div className="relative">
                      <select
                        value={answers.noticePeriod}
                        onChange={e => set('noticePeriod', e.target.value)}
                        className="input-field appearance-none pr-8"
                      >
                        {NOTICE_OPTIONS.map(o => (
                          <option key={o} value={o}>{o}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    </div>
                  </Field>
                </div>

                {/* Experience */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Experience</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Total Experience" prefilled={prefilled.has('totalExperience')}>
                      <input
                        type="text"
                        placeholder="e.g. 6 years"
                        value={answers.totalExperience}
                        onChange={e => set('totalExperience', e.target.value)}
                        className="input-field"
                      />
                    </Field>
                    <Field label="Relevant Experience" prefilled={prefilled.has('relevantExperience')}>
                      <input
                        type="text"
                        placeholder="e.g. 6 years"
                        value={answers.relevantExperience}
                        onChange={e => set('relevantExperience', e.target.value)}
                        className="input-field"
                      />
                    </Field>
                  </div>
                </div>

                {/* Location */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Location</h3>
                  <div className="space-y-3">
                    <Field label="Current Location" prefilled={prefilled.has('currentLocation')}>
                      <input
                        type="text"
                        placeholder="e.g. Mumbai, India"
                        value={answers.currentLocation}
                        onChange={e => set('currentLocation', e.target.value)}
                        className="input-field"
                      />
                    </Field>
                    {!isRemoteJob && (
                      <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                        <input
                          type="checkbox"
                          id="relocation"
                          checked={answers.willingToRelocate}
                          onChange={e => set('willingToRelocate', e.target.checked)}
                          className="w-4 h-4 rounded border-white/20 bg-white/5 text-indigo-500 focus:ring-indigo-500"
                        />
                        <label htmlFor="relocation" className="text-sm text-white cursor-pointer select-none">
                          Willing to relocate for this role
                        </label>
                      </div>
                    )}
                    <Field label="Preferred Work Mode" prefilled={prefilled.has('preferredWorkMode')}>
                      <div className="flex gap-2">
                        {WORK_MODE_OPTIONS.map(mode => (
                          <button
                            key={mode}
                            onClick={() => set('preferredWorkMode', mode)}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                              answers.preferredWorkMode === mode
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </Field>
                  </div>
                </div>

                {/* Profile Links */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Profile Links</h3>
                  <div className="space-y-3">
                    <Field label="LinkedIn URL" prefilled={prefilled.has('linkedinUrl')}>
                      <input
                        type="url"
                        placeholder="https://linkedin.com/in/..."
                        value={answers.linkedinUrl}
                        onChange={e => set('linkedinUrl', e.target.value)}
                        className="input-field"
                      />
                    </Field>
                    <Field label="GitHub URL" prefilled={prefilled.has('githubUrl')}>
                      <input
                        type="url"
                        placeholder="https://github.com/..."
                        value={answers.githubUrl}
                        onChange={e => set('githubUrl', e.target.value)}
                        className="input-field"
                      />
                    </Field>
                  </div>
                </div>

                {/* Pitch */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">One-line Pitch</h3>
                  <Field label="Why should we hire you?" prefilled={prefilled.has('pitch')}>
                    <textarea
                      rows={3}
                      placeholder="Senior Data Engineer with 6+ years building petabyte-scale pipelines..."
                      value={answers.pitch}
                      onChange={e => set('pitch', e.target.value)}
                      maxLength={280}
                      className="input-field resize-none"
                    />
                    <p className="text-xs text-gray-500 mt-1 text-right">{answers.pitch.length}/280</p>
                  </Field>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="p-5 border-t border-white/10 flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-xl border border-white/20 text-gray-300 font-medium hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold hover:from-green-400 hover:to-emerald-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <><Loader2 size={18} className="animate-spin" /> Applying...</>
              ) : (
                'Apply Now'
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

function Field({ label, prefilled, children }: { label: string; prefilled: boolean; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-1.5">
        <label className="text-sm text-gray-300 font-medium">{label}</label>
        {prefilled && (
          <span className="text-xs text-green-400 bg-green-500/10 px-1.5 py-0.5 rounded">Auto-filled</span>
        )}
      </div>
      {children}
    </div>
  )
}
