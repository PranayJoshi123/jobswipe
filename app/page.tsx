import Link from 'next/link'
import { Zap, Sparkles, FileText, Shield, ArrowRight, CheckCircle2 } from 'lucide-react'

function FloatingCard({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`rounded-2xl p-4 ${className}`}
      style={{
        background: 'rgba(17,24,39,0.9)',
        border: '1px solid rgba(255,255,255,0.08)',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
        ...style,
      }}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-violet-600/20 flex items-center justify-center">
          <span className="text-lg font-bold text-violet-400">G</span>
        </div>
        <div>
          <div className="text-xs font-semibold text-white">Goldman Sachs</div>
          <div className="text-xs text-slate-400">Senior Data Engineer</div>
        </div>
        <div className="ml-auto text-xs font-bold text-emerald-400">92%</div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {['Scala', 'Kafka', 'AWS', 'Spark'].map(s => (
          <span key={s} className="text-xs px-2 py-0.5 rounded-md" style={{ background: 'rgba(124,58,237,0.2)', color: '#a78bfa' }}>{s}</span>
        ))}
      </div>
    </div>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-screen mesh-bg flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
          >
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white">JobSwipe</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/applications" className="text-sm text-slate-400 hover:text-white transition-colors hidden sm:block">
            My Applications
          </Link>
          <Link
            href="/onboarding"
            className="text-sm font-semibold text-white px-5 py-2.5 rounded-xl transition-all hover:opacity-90 active:scale-95"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center relative overflow-hidden">
        {/* Background orbs */}
        <div className="absolute top-20 left-1/4 w-96 h-96 rounded-full blur-3xl pointer-events-none" style={{ background: 'rgba(124,58,237,0.08)' }} />
        <div className="absolute bottom-20 right-1/4 w-80 h-80 rounded-full blur-3xl pointer-events-none" style={{ background: 'rgba(79,70,229,0.06)' }} />

        {/* Badge */}
        <div
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium mb-8"
          style={{ background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.3)', color: '#a78bfa' }}
        >
          <Sparkles className="w-4 h-4" />
          AI-powered job applications · No more Workday signups
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white mb-6 leading-[1.05] tracking-tight max-w-4xl px-2">
          Find your dream job.{' '}
          <span className="gradient-text">One swipe</span>{' '}
          at a time.
        </h1>

        <p className="text-base sm:text-lg text-slate-400 max-w-2xl mb-10 leading-relaxed px-4 sm:px-0">
          Real jobs from LinkedIn, Indeed, Glassdoor and more — in a beautiful swipe interface.
          Claude AI tailors your resume for every application. Never fill a Workday form again.
        </p>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-20">
          <Link
            href="/onboarding"
            className="group flex items-center gap-2 px-8 py-4 rounded-2xl text-white font-bold text-lg transition-all hover:opacity-90 active:scale-95 shadow-2xl"
            style={{
              background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
              boxShadow: '0 0 40px rgba(124,58,237,0.4)',
            }}
          >
            Start Swiping
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            href="/swipe"
            className="flex items-center gap-2 px-8 py-4 rounded-2xl text-slate-300 font-semibold text-lg transition-all hover:text-white hover:bg-white/5 active:scale-95"
            style={{ border: '1px solid rgba(255,255,255,0.12)' }}
          >
            Browse Jobs
          </Link>
        </div>

        {/* Floating job cards preview */}
        <div className="relative w-full max-w-sm mx-auto h-64 mb-20 animate-float">
          <FloatingCard
            style={{
              position: 'absolute',
              top: 0,
              left: '50%',
              transform: 'translateX(-50%) rotate(-6deg)',
              width: 280,
              zIndex: 1,
              opacity: 0.6,
            }}
          />
          <FloatingCard
            style={{
              position: 'absolute',
              top: 10,
              left: '50%',
              transform: 'translateX(-50%) rotate(3deg)',
              width: 280,
              zIndex: 2,
              opacity: 0.8,
            }}
          />
          <div
            className="rounded-2xl p-4"
            style={{
              position: 'absolute',
              top: 20,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 300,
              zIndex: 3,
              background: 'linear-gradient(145deg, #111827, #0f172a)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 25px 50px rgba(0,0,0,0.6)',
            }}
          >
            <div
              className="h-1 rounded-t-sm -mx-4 -mt-4 mb-4"
              style={{ background: 'linear-gradient(90deg, #7c3aed, #4f46e5, #0891b2)' }}
            />
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl font-bold" style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>S</div>
              <div>
                <div className="text-xs text-slate-400">Stripe</div>
                <div className="text-sm font-bold text-white">Staff Data Engineer</div>
              </div>
              <div className="ml-auto px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981' }}>95%</div>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {['Scala', 'Kafka', 'Snowflake', 'AWS'].map(s => (
                <span key={s} className="text-xs px-2 py-0.5 rounded-md" style={{ background: 'rgba(124,58,237,0.2)', color: '#a78bfa' }}>{s}</span>
              ))}
            </div>
            <div className="flex gap-2">
              <div className="flex-1 py-2 rounded-xl text-center text-xs font-semibold" style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>✗ Skip</div>
              <div className="flex-1 py-2 rounded-xl text-center text-xs font-semibold" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>✓ Apply</div>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-5xl w-full mb-20">
          {[
            {
              icon: <Zap className="w-6 h-6" />,
              color: '#f59e0b',
              title: 'Real Jobs, Instantly',
              desc: 'Jobs pulled hourly from LinkedIn, Indeed, Glassdoor, ZipRecruiter via JSearch API. Always fresh.',
            },
            {
              icon: <Sparkles className="w-6 h-6" />,
              color: '#7c3aed',
              title: 'AI Resume Tailoring',
              desc: 'Claude rewrites your resume to match each job description. Higher ATS score, more callbacks.',
            },
            {
              icon: <FileText className="w-6 h-6" />,
              color: '#10b981',
              title: 'Skip the Workday Signup',
              desc: 'Your profile is stored once. We pre-fill ATS forms and guide you through the apply in seconds.',
            },
          ].map(f => (
            <div
              key={f.title}
              className="p-6 rounded-2xl text-left"
              style={{ background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.07)' }}
            >
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
                style={{ background: `${f.color}20`, color: f.color }}
              >
                {f.icon}
              </div>
              <h3 className="text-base font-bold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Social proof */}
        <div
          className="inline-flex flex-wrap justify-center items-center gap-x-6 gap-y-3 px-8 py-4 rounded-2xl"
          style={{ background: 'rgba(17,24,39,0.5)', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          {[
            'Real jobs from 50+ sources',
            'AI tailoring per job',
            'ATS form guide included',
            'Privacy first — data stays local',
          ].map(item => (
            <span key={item} className="flex items-center gap-2 text-sm text-slate-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              {item}
            </span>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-8 text-xs text-slate-600">
        Built with Next.js · Claude AI · JSearch API
      </footer>
    </div>
  )
}
