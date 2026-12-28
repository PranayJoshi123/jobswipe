'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Zap, ArrowLeft, ExternalLink, ChevronRight, Briefcase, Calendar, Clock } from 'lucide-react'
import { api } from '@/lib/api'
import { sendToExtension } from '@/lib/extension'
import type { Application, ApplicationStatus } from '@/types'

const COLUMNS: { key: ApplicationStatus; label: string; color: string; bg: string }[] = [
  { key: 'started', label: 'To finish', color: '#38bdf8', bg: 'rgba(56,189,248,0.1)' },
  { key: 'applied', label: 'Applied', color: '#7c3aed', bg: 'rgba(124,58,237,0.12)' },
  { key: 'interviewing', label: 'Interviewing', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  { key: 'offered', label: 'Offered', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  { key: 'rejected', label: 'Rejected', color: '#6b7280', bg: 'rgba(107,114,128,0.08)' },
]

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function ApplicationCard({
  app,
  onStatusChange,
}: {
  app: Application
  onStatusChange: (id: string, status: ApplicationStatus) => void
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div
      className="rounded-2xl overflow-hidden transition-all hover:border-white/15"
      style={{
        background: 'linear-gradient(145deg, #111827, #0f172a)',
        border: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      <div className="p-4">
        <div className="flex items-start gap-3 mb-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
          >
            {app.job.company[0]}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-white text-sm truncate">{app.job.title}</p>
            <p className="text-xs text-slate-400 truncate">{app.job.company} · {app.job.location}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
          <span className="text-xs text-slate-500">{app.appliedAt ? `Applied ${formatDate(app.appliedAt)}` : `Started ${formatDate(app.createdAt)}, not submitted yet`}</span>
          {app.confirmedBy && (
            <span className="ml-auto text-xs text-right" style={{ color: app.confirmedBy === 'company-site' ? '#34d399' : '#94a3b8' }}>
              {app.confirmedBy === 'company-site' ? '✓ Confirmed by company site' : 'Marked by you'}
            </span>
          )}
        </div>

        {app.status === 'started' && (
          <button
            onClick={async () => { if (!await sendToExtension(app.id)) window.open(app.job.applyUrl, '_blank', 'noopener') }}
            className="btn-primary w-full py-2 mb-3"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Finish application
          </button>
        )}

        {/* Status selector */}
        <div className="flex gap-1.5 flex-wrap">
          {COLUMNS.map(col => (
            <button
              key={col.key}
              onClick={() => onStatusChange(app.id, col.key)}
              className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
              style={
                app.status === col.key
                  ? { background: col.bg, color: col.color, border: `1px solid ${col.color}40` }
                  : { background: 'rgba(255,255,255,0.04)', color: '#6b7280', border: '1px solid rgba(255,255,255,0.07)' }
              }
            >
              {col.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expand for details */}
      <div
        className="px-4 py-2 flex items-center justify-between cursor-pointer hover:bg-white/3 transition-colors"
        style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
        onClick={() => setExpanded(!expanded)}
      >
        <span className="text-xs text-slate-500">View details</span>
        <ChevronRight
          className="w-4 h-4 text-slate-500 transition-transform"
          style={{ transform: expanded ? 'rotate(90deg)' : 'none' }}
        />
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          {app.job.skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {app.job.skills.slice(0, 6).map(s => (
                <span
                  key={s}
                  className="text-xs px-2 py-0.5 rounded-md"
                  style={{ background: 'rgba(124,58,237,0.12)', color: '#a78bfa' }}
                >
                  {s}
                </span>
              ))}
            </div>
          )}
          <a
            href={app.job.careersUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View job posting
          </a>
        </div>
      )}
    </div>
  )
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<ApplicationStatus>('started')

  useEffect(() => {
    const load = () => api<Application[]>('/api/applications').then(setApplications).catch(() => {}).finally(() => setLoading(false))
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [])

  const handleStatusChange = async (id: string, status: ApplicationStatus) => {
    await api('/api/applications', 'PATCH', { id, status })
    setApplications(await api<Application[]>('/api/applications'))
  }

  const byStatus = (status: ApplicationStatus) => applications.filter(a => a.status === status)

  return (
    <div className="min-h-screen mesh-bg flex flex-col">
      {/* Nav */}
      <nav
        className="flex items-center gap-4 px-4 py-3"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <Link href="/swipe" className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Swipe
        </Link>
        <div className="flex items-center gap-2 ml-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white text-sm">My Applications</span>
        </div>
      </nav>

      <div className="flex-1 p-4 max-w-6xl mx-auto w-full">
        {/* Summary stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
          {COLUMNS.map(col => (
            <div
              key={col.key}
              className="p-4 rounded-2xl"
              style={{ background: col.bg, border: `1px solid ${col.color}25` }}
            >
              <div className="text-2xl font-black" style={{ color: col.color }}>
                {byStatus(col.key).length}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">{col.label}</div>
            </div>
          ))}
        </div>

        {/* Mobile tab selector */}
        <div className="flex gap-2 mb-4 lg:hidden overflow-x-auto pb-1">
          {COLUMNS.map(col => (
            <button
              key={col.key}
              onClick={() => setActiveTab(col.key)}
              className="flex-shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
              style={
                activeTab === col.key
                  ? { background: col.bg, color: col.color, border: `1px solid ${col.color}40` }
                  : { background: 'rgba(255,255,255,0.05)', color: '#6b7280', border: '1px solid rgba(255,255,255,0.07)' }
              }
            >
              {col.label} ({byStatus(col.key).length})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-400">
            <Clock className="w-5 h-5 animate-spin mr-2" />
            Loading applications…
          </div>
        ) : applications.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4 text-center">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(124,58,237,0.15)' }}
            >
              <Briefcase className="w-8 h-8 text-violet-400" />
            </div>
            <div>
              <p className="text-white font-semibold mb-1">No applications yet</p>
              <p className="text-slate-400 text-sm">Go swipe some jobs!</p>
            </div>
            <Link
              href="/swipe"
              className="px-5 py-2.5 rounded-xl text-white font-semibold text-sm"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
            >
              Start Swiping
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop kanban */}
            <div className="hidden lg:grid grid-cols-5 gap-4">
              {COLUMNS.map(col => (
                <div key={col.key}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-sm font-semibold" style={{ color: col.color }}>{col.label}</span>
                    <span
                      className="text-xs px-1.5 py-0.5 rounded-full font-bold"
                      style={{ background: col.bg, color: col.color }}
                    >
                      {byStatus(col.key).length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {byStatus(col.key).map(app => (
                      <ApplicationCard key={app.id} app={app} onStatusChange={handleStatusChange} />
                    ))}
                    {byStatus(col.key).length === 0 && (
                      <div
                        className="rounded-2xl p-6 text-center text-xs text-slate-600"
                        style={{ border: '1px dashed rgba(255,255,255,0.08)' }}
                      >
                        None yet
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile list */}
            <div className="lg:hidden space-y-3">
              {byStatus(activeTab).map(app => (
                <ApplicationCard key={app.id} app={app} onStatusChange={handleStatusChange} />
              ))}
              {byStatus(activeTab).length === 0 && (
                <div className="text-center py-12 text-slate-500 text-sm">
                  Nothing here yet
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
