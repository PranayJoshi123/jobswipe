'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Zap, User, Briefcase, Code2, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react'

const PRANAY_DEFAULTS = {
  name: 'Pranay Joshi',
  email: 'pranayj675@gmail.com',
  phone: '+91-7678032469',
  location: 'Mumbai, India',
  currentRole: 'Senior Data Engineer',
  yearsOfExperience: 6,
  linkedinUrl: 'https://linkedin.com/in/pranay-joshi',
  githubUrl: 'https://github.com/pranay-joshi',
  skills: [
    'Scala', 'Python', 'PySpark', 'SQL', 'Spark', 'Kafka', 'Kinesis',
    'Snowflake', 'Databricks', 'Delta Lake', 'Airflow', 'AWS', 'EMR',
    'S3', 'Glue', 'Redshift', 'Terraform', 'CI/CD', 'Hive', 'HDFS',
    'GCP', 'BigQuery',
  ],
}

const ALL_SKILLS = [
  'Scala', 'Python', 'PySpark', 'SQL', 'Java', 'Spark', 'Kafka', 'Kinesis', 'Flink',
  'Snowflake', 'Databricks', 'Delta Lake', 'dbt', 'Airflow', 'AWS', 'GCP', 'Azure',
  'EMR', 'S3', 'Glue', 'Athena', 'Redshift', 'BigQuery', 'Lambda', 'Terraform',
  'Kubernetes', 'Docker', 'CI/CD', 'Jenkins', 'Hive', 'Presto', 'HDFS', 'Hadoop',
  'DynamoDB', 'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Elasticsearch',
  'React', 'TypeScript', 'Node.js', 'FastAPI', 'Django', 'Go', 'Rust',
  'GDPR', 'HIPAA', 'Data Modeling', 'SCD Type 2', 'Star Schema', 'MLflow',
]

function StepIndicator({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="rounded-full transition-all duration-300"
          style={{
            width: i === step ? 24 : 8,
            height: 8,
            background: i <= step ? '#7c3aed' : 'rgba(255,255,255,0.1)',
          }}
        />
      ))}
    </div>
  )
}

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)

  const [profile, setProfile] = useState({
    name: PRANAY_DEFAULTS.name,
    email: PRANAY_DEFAULTS.email,
    phone: PRANAY_DEFAULTS.phone,
    location: PRANAY_DEFAULTS.location,
    currentRole: PRANAY_DEFAULTS.currentRole,
    yearsOfExperience: PRANAY_DEFAULTS.yearsOfExperience,
    linkedinUrl: PRANAY_DEFAULTS.linkedinUrl,
    githubUrl: PRANAY_DEFAULTS.githubUrl,
    skills: [...PRANAY_DEFAULTS.skills],
    resumeText: '',
  })

  const toggleSkill = (skill: string) => {
    setProfile(p => ({
      ...p,
      skills: p.skills.includes(skill) ? p.skills.filter(s => s !== skill) : [...p.skills, skill],
    }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      // Save profile
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      })

      // Trigger job collection
      await fetch('/api/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: profile.currentRole, location: '' }),
      })

      router.push('/swipe')
    } finally {
      setSaving(false)
    }
  }

  const steps = [
    {
      title: 'Who are you?',
      subtitle: 'Your basic info (pre-filled from your resume)',
      icon: <User className="w-6 h-6" />,
    },
    {
      title: 'Your experience',
      subtitle: 'Tell us about your background',
      icon: <Briefcase className="w-6 h-6" />,
    },
    {
      title: 'Your skills',
      subtitle: 'Select all technologies you know',
      icon: <Code2 className="w-6 h-6" />,
    },
  ]

  return (
    <div className="min-h-screen mesh-bg flex flex-col items-center justify-center px-4 py-10">
      {/* Logo */}
      <div className="flex items-center gap-2 mb-10">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
          <Zap className="w-5 h-5 text-white" />
        </div>
        <span className="text-lg font-bold text-white">JobSwipe</span>
      </div>

      {/* Card */}
      <div
        className="w-full max-w-lg rounded-3xl p-8"
        style={{
          background: 'linear-gradient(145deg, #111827, #0f172a)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
        }}
      >
        {/* Top accent */}
        <div className="h-1 rounded-full mb-6" style={{ background: 'linear-gradient(90deg, #7c3aed, #4f46e5, #0891b2)' }} />

        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(124,58,237,0.2)', color: '#a78bfa' }}>
            {steps[step].icon}
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">{steps[step].title}</h1>
            <p className="text-sm text-slate-400">{steps[step].subtitle}</p>
          </div>
        </div>

        <StepIndicator step={step} total={3} />

        <div className="mt-8 space-y-4">
          {/* Step 0: Basic info */}
          {step === 0 && (
            <>
              {[
                { label: 'Full Name', key: 'name', placeholder: 'Your full name' },
                { label: 'Email', key: 'email', placeholder: 'you@example.com', type: 'email' },
                { label: 'Phone', key: 'phone', placeholder: '+1 234 567 8900' },
                { label: 'Location', key: 'location', placeholder: 'City, Country' },
                { label: 'LinkedIn URL', key: 'linkedinUrl', placeholder: 'https://linkedin.com/in/...' },
                { label: 'GitHub URL', key: 'githubUrl', placeholder: 'https://github.com/...' },
              ].map(({ label, key, placeholder, type = 'text' }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{label}</label>
                  <input
                    type={type}
                    value={(profile as Record<string, unknown>)[key] as string}
                    onChange={e => setProfile(p => ({ ...p, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-slate-600 outline-none transition-all focus:ring-1"
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                  />
                </div>
              ))}
            </>
          )}

          {/* Step 1: Experience */}
          {step === 1 && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Current / Most Recent Role</label>
                <input
                  type="text"
                  value={profile.currentRole}
                  onChange={e => setProfile(p => ({ ...p, currentRole: e.target.value }))}
                  placeholder="e.g. Senior Data Engineer"
                  className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-slate-600 outline-none"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Years of Experience: <span className="text-violet-400">{profile.yearsOfExperience} yrs</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={profile.yearsOfExperience}
                  onChange={e => setProfile(p => ({ ...p, yearsOfExperience: parseInt(e.target.value) }))}
                  className="w-full accent-violet-500"
                />
                <div className="flex justify-between text-xs text-slate-600 mt-1">
                  <span>0</span><span>5</span><span>10</span><span>15</span><span>20+</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Resume / Summary (optional)</label>
                <textarea
                  value={profile.resumeText}
                  onChange={e => setProfile(p => ({ ...p, resumeText: e.target.value }))}
                  placeholder="Paste your resume text here for better AI tailoring (or leave blank to use our built-in profile)"
                  rows={6}
                  className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-slate-600 outline-none resize-none font-mono"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                />
                <p className="text-xs text-slate-500 mt-1.5">
                  Your Pranay Joshi resume is pre-loaded. Paste a different one to override.
                </p>
              </div>
            </>
          )}

          {/* Step 2: Skills */}
          {step === 2 && (
            <>
              <p className="text-sm text-slate-400 mb-4">
                Selected <span className="font-bold text-violet-400">{profile.skills.length}</span> skills.
                These are used to calculate job match scores.
              </p>
              <div className="flex flex-wrap gap-2 max-h-72 overflow-y-auto pr-1">
                {ALL_SKILLS.map(skill => {
                  const selected = profile.skills.includes(skill)
                  return (
                    <button
                      key={skill}
                      onClick={() => toggleSkill(skill)}
                      className="text-xs px-3 py-1.5 rounded-lg font-medium transition-all hover:scale-105 active:scale-95"
                      style={
                        selected
                          ? { background: 'rgba(124,58,237,0.3)', color: '#c4b5fd', border: '1px solid rgba(124,58,237,0.5)' }
                          : { background: 'rgba(255,255,255,0.05)', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.1)' }
                      }
                    >
                      {selected && '✓ '}
                      {skill}
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Navigation */}
        <div className="flex gap-3 mt-8">
          {step > 0 && (
            <button
              onClick={() => setStep(s => s - 1)}
              className="flex items-center gap-2 px-5 py-3 rounded-xl text-slate-300 font-semibold text-sm transition-all hover:bg-white/5 active:scale-95"
              style={{ border: '1px solid rgba(255,255,255,0.1)' }}
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          )}
          <button
            onClick={step === 2 ? handleSave : () => setStep(s => s + 1)}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-white font-semibold text-sm transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Collecting jobs…
              </>
            ) : step === 2 ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Start Swiping
              </>
            ) : (
              <>
                Continue
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
