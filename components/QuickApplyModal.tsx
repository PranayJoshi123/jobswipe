'use client'

import { useState } from 'react'
import Sheet from './Sheet'
import { api, errorText } from '@/lib/api'
import type { QuickAnswers } from '@/types'

const NOTICE = ['Immediate', '15 days', '30 days', '45 days', '60 days', '90 days', '6 months']
const EMPTY: QuickAnswers = { currentCtc: '', expectedCtc: '', noticePeriod: '', relevantExperience: '', willingToRelocate: null, pitch: '' }

interface Props {
  initial: QuickAnswers | null
  onSaved: (answers: QuickAnswers) => void
  onClose: () => void
}

export default function QuickApplyModal({ initial, onSaved, onClose }: Props) {
  const [answers, setAnswers] = useState<QuickAnswers>(initial ?? EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (patch: Partial<QuickAnswers>) => setAnswers(a => ({ ...a, ...patch }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const saved = await api<{ answers: QuickAnswers }>('/api/quick-answers', 'POST', answers)
      onSaved(saved.answers)
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  const input = (key: 'currentCtc' | 'expectedCtc' | 'relevantExperience', label: string, placeholder: string) => (
    <div>
      <label htmlFor={key} className="field-label">{label}</label>
      <input id={key} value={answers[key]} placeholder={placeholder} onChange={e => set({ [key]: e.target.value })} className="input-field" />
    </div>
  )

  return (
    <Sheet title="Questions employers often ask" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col min-h-0">
        <div className="overflow-y-auto space-y-4 pr-1">
          <p className="text-sm text-slate-400">Answer once and we reuse them for every application. Leave blank anything you would rather answer yourself.</p>
          <div className="grid grid-cols-2 gap-3">
            {input('currentCtc', 'Current salary', 'e.g. 18 LPA')}
            {input('expectedCtc', 'Expected salary', 'e.g. 25 LPA')}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="notice" className="field-label">Notice period</label>
              <select id="notice" value={answers.noticePeriod} onChange={e => set({ noticePeriod: e.target.value })} className="input-field">
                <option value="">Not set</option>
                {NOTICE.map(n => <option key={n}>{n}</option>)}
              </select>
            </div>
            {input('relevantExperience', 'Relevant experience', 'e.g. 4 years')}
          </div>
          <div>
            <span className="field-label">Willing to relocate?</span>
            <div className="flex gap-2">
              {([['Yes', true], ['No', false], ['Ask me each time', null]] as const).map(([label, value]) => (
                <button type="button" key={label} aria-pressed={answers.willingToRelocate === value} onClick={() => set({ willingToRelocate: value })}
                  className={`chip ${answers.willingToRelocate === value ? 'chip-on' : ''}`}>{label}</button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="pitch" className="field-label">Short pitch</label>
            <textarea id="pitch" rows={3} maxLength={280} value={answers.pitch} onChange={e => set({ pitch: e.target.value })} className="input-field resize-none" />
          </div>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        </div>
        <button type="submit" disabled={busy} className="btn-primary py-3 mt-4 flex-shrink-0">Save and continue</button>
      </form>
    </Sheet>
  )
}
