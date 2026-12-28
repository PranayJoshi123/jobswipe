'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, Code2, FileText, Loader2, LogOut, Trash2, Upload, User, Zap } from 'lucide-react'
import { api, errorText } from '@/lib/api'
import { SKILLS } from '@/lib/skills'
import type { UserProfile } from '@/types'

const STEPS = [
  { title: 'Who are you?', subtitle: 'Used to fill in your applications', icon: User },
  { title: 'Your experience', subtitle: 'Add your resume and background', icon: Briefcase },
  { title: 'Your skills', subtitle: 'Jobs are picked by the skills you select', icon: Code2 },
]

type TextKey = 'name' | 'email' | 'phone' | 'location' | 'currentRole' | 'currentCompany' | 'linkedinUrl' | 'githubUrl'
const FIELDS: { step: number; key: TextKey; label: string; placeholder: string; type?: string; auto?: string }[] = [
  { step: 0, key: 'name', label: 'Full name', placeholder: 'Your full name', auto: 'name' },
  { step: 0, key: 'email', label: 'Email', placeholder: 'you@example.com', type: 'email', auto: 'email' },
  { step: 0, key: 'phone', label: 'Phone (with country code)', placeholder: '+91 98765 43210', type: 'tel', auto: 'tel' },
  { step: 0, key: 'location', label: 'Location', placeholder: 'City, Country' },
  { step: 0, key: 'linkedinUrl', label: 'LinkedIn URL (optional)', placeholder: 'https://linkedin.com/in/…', type: 'url' },
  { step: 0, key: 'githubUrl', label: 'GitHub URL (optional)', placeholder: 'https://github.com/…', type: 'url' },
  { step: 1, key: 'currentRole', label: 'Current / most recent role', placeholder: 'e.g. Data Engineer' },
  { step: 1, key: 'currentCompany', label: 'Current / most recent company (optional)', placeholder: 'Company name' },
]

export default function OnboardingPage() {
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState(0)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [resumeName, setResumeName] = useState<string | null>(null)
  const [resumeNote, setResumeNote] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState('')
  const [customSkill, setCustomSkill] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api<{ profile: UserProfile; resumeName: string | null }>('/api/profile')
      .then(d => { setProfile(d.profile); setResumeName(d.resumeName) })
      .catch(err => setError(errorText(err)))
  }, [])

  const update = (patch: Partial<UserProfile>) => setProfile(p => p && { ...p, ...patch })

  const toggleSkill = (skill: string) => profile && update({
    skills: profile.skills.includes(skill) ? profile.skills.filter(s => s !== skill) : [...profile.skills, skill],
  })

  const addCustomSkill = () => {
    const typed = customSkill.trim()
    if (!typed || !profile) return
    const skill = SKILLS.find(s => s.toLowerCase() === typed.toLowerCase()) ?? typed
    if (!profile.skills.some(s => s.toLowerCase() === skill.toLowerCase())) update({ skills: [...profile.skills, skill] })
    setCustomSkill('')
  }

  const uploadResume = async (file: File | undefined) => {
    if (!file || !profile) return
    setError('')
    if (file.size > 4 * 1024 * 1024) return setError('That file is larger than 4 MB.')
    setUploading(true)
    try {
      const form = new FormData()
      form.append('resume', file)
      const r = await api<{ filename: string; readable: boolean; detectedSkills: string[] }>('/api/resume', 'POST', form)
      setResumeName(r.filename)
      const added = r.detectedSkills.filter(s => !profile.skills.includes(s))
      update({ skills: [...profile.skills, ...added] })
      setResumeNote(!r.readable
        ? 'Uploaded, but we could not find text in it (it may be a scan), so AI tailoring will not work with this file.'
        : added.length ? `Found ${added.length} skills in your resume. You can change them in the next step.` : '')
    } catch (err) {
      setError(errorText(err))
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const removeResume = async () => {
    await api('/api/resume', 'DELETE')
    setResumeName(null)
    setResumeNote('')
  }

  const next = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (step < 2) return setStep(step + 1)
    if (!profile?.skills.length) return setError('Select at least one skill.')
    try {
      setSaving('Saving…')
      await api('/api/profile', 'POST', profile)
      setSaving('Collecting live jobs (up to a minute)…')
      await api('/api/collect', 'POST')
      router.push('/swipe')
    } catch (err) {
      setError(errorText(err))
      setSaving('')
    }
  }

  const leave = async (deleteAccount: boolean) => {
    if (deleteAccount && !window.confirm('Permanently delete your account, resume and applications?')) return
    await api(deleteAccount ? '/api/profile' : '/api/auth/logout', deleteAccount ? 'DELETE' : 'POST')
    // A full page load, so nothing from this account stays in memory.
    window.location.assign('/')
  }

  const StepIcon = STEPS[step].icon

  return (
    <div className="min-h-screen mesh-bg flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-lg flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
            <Zap className="w-5 h-5 text-white" />
          </span>
          <span className="text-lg font-bold text-white">JobSwipe</span>
        </div>
        <button onClick={() => leave(false)} className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <LogOut className="w-4 h-4" /> Log out
        </button>
      </div>

      <form onSubmit={next} className="panel w-full max-w-lg rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-3">
          <span className="w-10 h-10 rounded-xl flex items-center justify-center text-violet-400" style={{ background: 'rgba(124,58,237,0.2)' }}>
            <StepIcon className="w-6 h-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-white">{STEPS[step].title}</h1>
            <p className="text-sm text-slate-400">{STEPS[step].subtitle}</p>
          </div>
        </div>
        <div className="flex gap-2 mb-7">
          {STEPS.map((s, i) => (
            <span key={s.title} className="h-2 rounded-full transition-all" style={{ width: i === step ? 24 : 8, background: i <= step ? '#7c3aed' : 'rgba(255,255,255,0.1)' }} />
          ))}
        </div>

        {!profile ? (
          <div className="flex justify-center py-12">{!error && <Loader2 className="w-6 h-6 text-violet-400 animate-spin" />}</div>
        ) : (
          <div className="space-y-4">
            {step === 1 && (
              <div>
                <span className="field-label">Your resume (PDF or Word, up to 4 MB)</span>
                <input ref={fileInput} type="file" accept=".pdf,.docx" aria-label="Upload resume" className="hidden" onChange={e => uploadResume(e.target.files?.[0])} />
                {resumeName ? (
                  <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)' }}>
                    <FileText className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                    <a href="/api/resume" className="text-sm text-white truncate flex-1 hover:underline">{resumeName}</a>
                    <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading} className="text-xs font-semibold text-violet-400">
                      {uploading ? 'Uploading…' : 'Replace'}
                    </button>
                    <button type="button" onClick={removeResume} aria-label="Remove resume" className="text-slate-400 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading}
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => { e.preventDefault(); uploadResume(e.dataTransfer.files[0]) }}
                    className="w-full flex flex-col items-center gap-2 py-7 rounded-xl text-slate-300 hover:bg-white/5"
                    style={{ border: '2px dashed rgba(124,58,237,0.45)' }}>
                    {uploading ? <Loader2 className="w-6 h-6 text-violet-400 animate-spin" /> : <Upload className="w-6 h-6 text-violet-400" />}
                    <span className="text-sm font-semibold">{uploading ? 'Uploading…' : 'Upload your resume'}</span>
                    <span className="text-xs text-slate-500">It is attached when you apply</span>
                  </button>
                )}
                {resumeNote && <p className="text-xs text-slate-400 mt-2">{resumeNote}</p>}
              </div>
            )}

            {FIELDS.filter(f => f.step === step).map(f => (
              <div key={f.key}>
                <label htmlFor={f.key} className="field-label">{f.label}</label>
                <input id={f.key} type={f.type ?? 'text'} autoComplete={f.auto ?? 'off'} value={profile[f.key]} placeholder={f.placeholder}
                  required={!f.label.includes('optional')} onChange={e => update({ [f.key]: e.target.value })} className="input-field" />
              </div>
            ))}

            {step === 1 && (
              <div>
                <label htmlFor="years" className="field-label">Years of experience: <span className="text-violet-400">{profile.yearsOfExperience}</span></label>
                <input id="years" type="range" min={0} max={30} value={profile.yearsOfExperience} onChange={e => update({ yearsOfExperience: Number(e.target.value) })} className="w-full accent-violet-500" />
              </div>
            )}

            {step === 2 && (
              <>
                <p className="text-sm text-slate-400"><span className="font-bold text-violet-400">{profile.skills.length}</span> selected. You will only see jobs that ask for these.</p>
                <div className="flex flex-wrap gap-2 max-h-72 overflow-y-auto pr-1">
                  {[...profile.skills.filter(s => !SKILLS.includes(s)), ...SKILLS].map(skill => {
                    const on = profile.skills.includes(skill)
                    return (
                      <button type="button" key={skill} aria-pressed={on} onClick={() => toggleSkill(skill)} className={`chip ${on ? 'chip-on' : ''}`}>
                        {on && '✓ '}{skill}
                      </button>
                    )
                  })}
                </div>
                <div className="flex gap-2">
                  <input value={customSkill} onChange={e => setCustomSkill(e.target.value)} aria-label="Add another skill" placeholder="Add another skill" maxLength={40}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSkill() } }} className="input-field" />
                  <button type="button" onClick={addCustomSkill} className="btn-ghost px-4">Add</button>
                </div>
              </>
            )}
          </div>
        )}

        {error && <p role="alert" className="text-sm text-red-400 mt-4">{error}</p>}

        <div className="flex gap-3 mt-7">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} disabled={!!saving} className="btn-ghost px-5 py-3"><ArrowLeft className="w-4 h-4" /> Back</button>
          )}
          <button type="submit" disabled={!profile || !!saving || uploading} className="btn-primary flex-1 py-3">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" />{saving}</>
              : step === 2 ? <><CheckCircle2 className="w-4 h-4" />Start swiping</>
              : <>Continue<ArrowRight className="w-4 h-4" /></>}
          </button>
        </div>
      </form>
      <button onClick={() => leave(true)} className="mt-6 text-xs text-slate-500 hover:text-red-400">Delete my account and data</button>
    </div>
  )
}
