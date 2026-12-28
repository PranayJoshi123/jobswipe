'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LayoutGrid, Loader2, RefreshCw, Settings, Zap } from 'lucide-react'
import FinishSheet from '@/components/FinishSheet'
import JobDetails from '@/components/JobDetails'
import QuickApplyModal from '@/components/QuickApplyModal'
import Sheet from '@/components/Sheet'
import SwipeStack from '@/components/SwipeStack'
import { api, errorText } from '@/lib/api'
import { sendToExtension } from '@/lib/extension'
import type { QuickAnswers, RankedJob, TailorResult, UserProfile } from '@/types'

interface Me { profile: UserProfile; answers: QuickAnswers | null; resumeName: string | null }
interface Feed { jobs: RankedJob[]; total: number }

export default function SwipePage() {
  const router = useRouter()
  const [me, setMe] = useState<Me | null>(null)
  const [deck, setDeck] = useState<RankedJob[]>([])
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState('Loading your jobs…')
  const [details, setDetails] = useState(false)
  const [asking, setAsking] = useState<RankedJob | null>(null)
  const [finishing, setFinishing] = useState<{ id: string; job: RankedJob } | null>(null)
  const [tailored, setTailored] = useState<Record<string, TailorResult>>({})
  const [toast, setToast] = useState('')

  const notify = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(t => (t === msg ? '' : t)), 4500)
  }, [])

  const load = useCallback(async (refresh: boolean) => {
    try {
      let feed: Feed = { jobs: [], total: 0 }
      if (!refresh) feed = await api<Feed>('/api/jobs')
      if (!feed.jobs.length) {
        setStatus('Collecting live jobs from company career pages. This can take up to a minute…')
        await api('/api/collect', 'POST')
        feed = await api<Feed>('/api/jobs')
      }
      setDeck(feed.jobs)
      setTotal(feed.total)
      setStatus('')
    } catch (err) {
      setStatus('')
      notify(errorText(err))
    }
  }, [notify])

  useEffect(() => {
    api<Me>('/api/profile').then(d => {
      if (!d.profile.skills.length) return router.push('/onboarding')
      setMe(d)
      return load(false)
    }).catch(err => { setStatus(''); notify(errorText(err)) })
  }, [load, notify, router])

  const remove = async (job: RankedJob) => {
    const rest = deck.filter(j => j.id !== job.id)
    setDeck(rest)
    setTotal(t => t - 1)
    setDetails(false)
    return rest.length
  }

  const reloadIfEmpty = (left: number) => { if (!left && total > 1) { setStatus('Loading more jobs…'); load(false) } }

  const skip = async (job: RankedJob) => {
    const left = await remove(job)
    try {
      await api('/api/swipe', 'POST', { jobId: job.id })
      reloadIfEmpty(left)
    } catch (err) {
      notify(errorText(err))
    }
  }

  const startApplication = async (job: RankedJob) => {
    const left = await remove(job)
    try {
      const { applicationId } = await api<{ applicationId: string }>('/api/apply', 'POST', { jobId: job.id, coverLetter: tailored[job.id]?.coverLetter })
      if (await sendToExtension(applicationId)) {
        notify(`Filling in ${job.company}'s form in a new tab. Check it and press Submit.`)
        reloadIfEmpty(left)
      } else {
        setFinishing({ id: applicationId, job })
      }
    } catch (err) {
      setDeck(d => [job, ...d.filter(j => j.id !== job.id)])
      setTotal(t => t + 1)
      notify(errorText(err))
    }
  }

  const apply = (job: RankedJob) => {
    if (me?.answers) startApplication(job)
    else { setDetails(false); setAsking(job); setDeck(d => d.filter(j => j.id !== job.id)) }
  }

  const cancelAsking = () => {
    if (asking) setDeck(d => [asking, ...d])
    setAsking(null)
  }

  const top = deck[0]
  const detailProps = top && {
    job: top, tailored: tailored[top.id], onTailored: (r: TailorResult) => setTailored(t => ({ ...t, [top.id]: r })),
    onApply: () => apply(top), onSkip: () => skip(top),
  }
  const navLink = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5'

  return (
    <div className="mesh-bg flex flex-col overflow-hidden" style={{ height: '100dvh' }}>
      <nav className="flex items-center justify-between px-4 sm:px-6 py-2.5 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <Link href="/" className="flex items-center gap-2" aria-label="JobSwipe home">
          <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}><Zap className="w-4 h-4 text-white" /></span>
          <span className="font-bold text-white text-sm hidden sm:block">JobSwipe</span>
        </Link>
        <div className="flex items-center gap-1">
          <button onClick={() => { setStatus('Refreshing…'); load(true) }} disabled={!!status} aria-label="Refresh jobs" className={navLink}><RefreshCw className="w-4 h-4" /><span className="hidden sm:inline">Refresh</span></button>
          <Link href="/applications" aria-label="My applications" className={navLink}><LayoutGrid className="w-4 h-4" /><span className="hidden sm:inline">Applications</span></Link>
          <Link href="/onboarding" aria-label="Edit profile" className={navLink}><Settings className="w-4 h-4" /><span className="hidden sm:inline">Profile</span></Link>
        </div>
      </nav>

      <main className="flex-1 min-h-0 flex">
        {status ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8 text-center text-slate-300 text-sm">
            <Loader2 className="w-8 h-8 text-violet-400 animate-spin" />{status}
          </div>
        ) : !top ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8 text-center">
            <h2 className="text-lg font-bold text-white">{asking ? 'One moment…' : 'No more matching jobs right now'}</h2>
            <p className="text-sm text-slate-400 max-w-sm">Add more skills to your profile to widen the search, or check back later for new postings.</p>
            <Link href="/onboarding" className="btn-primary px-5 py-2.5">Edit my skills</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 lg:flex-none lg:w-[480px] min-w-0 px-4 py-3 flex justify-center overflow-hidden">
              <div className="w-full max-w-md h-full">
                <SwipeStack deck={deck} total={total} onSkip={skip} onApply={apply} onDetails={() => setDetails(true)} />
              </div>
            </div>
            <section className="hidden lg:block flex-1 min-w-0 px-8 py-5" style={{ borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
              <JobDetails key={top.id} {...detailProps} />
            </section>
          </>
        )}
      </main>

      {details && top && <Sheet title="Job details" onClose={() => setDetails(false)}><div className="min-h-0 flex-1 flex flex-col overflow-hidden"><JobDetails {...detailProps} /></div></Sheet>}
      {asking && me && (
        <QuickApplyModal initial={me.answers} onClose={cancelAsking} onSaved={answers => {
          setMe({ ...me, answers })
          setAsking(null)
          startApplication(asking)
        }} />
      )}
      {finishing && me && (
        <FinishSheet applicationId={finishing.id} job={finishing.job} {...me} onClose={applied => {
          notify(applied ? `Marked as applied to ${finishing.job.company}.` : 'Saved under Applications → To finish.')
          setFinishing(null)
          reloadIfEmpty(deck.length)
        }} />
      )}
      {toast && <div role="status" className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-xl text-sm font-semibold text-white bg-slate-800 border border-white/10 shadow-2xl w-max max-w-[calc(100vw-2rem)] text-center">{toast}</div>}
    </div>
  )
}
