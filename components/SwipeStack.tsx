'use client'

import { useState, useEffect } from 'react'
import { motion, useMotionValue, useTransform, PanInfo, AnimatePresence } from 'framer-motion'
import { CheckCircle2, XCircle, Info, Briefcase, Loader2 } from 'lucide-react'
import JobCard from './JobCard'
import type { Job } from '@/types'

const SWIPE_THRESHOLD = 100

interface SwipeStackProps {
  jobs: Job[]
  onSkip: (job: Job) => void
  onApply: (job: Job) => void
  onViewDetails: (job: Job) => void
  onCurrentJobChange?: (job: Job | null) => void
  skipCount: number
  applyCount: number
  applying?: boolean
}

interface CardProps {
  job: Job
  isTop: boolean
  stackIndex: number
  onSwipe: (dir: 'left' | 'right') => void
}

function SwipeCard({ job, isTop, stackIndex, onSwipe }: CardProps) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-300, 300], [-18, 18])
  const rightOpacity = useTransform(x, [20, 120], [0, 1])
  const leftOpacity = useTransform(x, [-120, -20], [1, 0])
  const cardScale = useTransform(x, [-300, 0, 300], [0.92, 1, 0.92])

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (!isTop) return
    if (info.offset.x > SWIPE_THRESHOLD) onSwipe('right')
    else if (info.offset.x < -SWIPE_THRESHOLD) onSwipe('left')
  }

  const bgScale = 1 - stackIndex * 0.04
  const bgY = stackIndex * 14

  return (
    <motion.div
      className={`absolute w-full h-full ${isTop ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
      style={{
        zIndex: 10 - stackIndex,
        scale: isTop ? cardScale : bgScale,
        y: isTop ? 0 : bgY,
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
        originX: 0.5,
        originY: 1,
        touchAction: isTop ? 'none' : 'auto',
      }}
      animate={isTop ? {} : { scale: bgScale, y: bgY }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={handleDragEnd}
    >
      {isTop && (
        <>
          <motion.div
            className="absolute inset-0 rounded-3xl z-20 flex items-start justify-start p-6 pointer-events-none"
            style={{ opacity: rightOpacity }}
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl border-4 font-black text-xl tracking-widest rotate-[-12deg]"
              style={{ borderColor: '#10b981', color: '#10b981', background: 'rgba(16,185,129,0.12)' }}>
              <CheckCircle2 className="w-6 h-6" /> APPLY
            </div>
          </motion.div>
          <motion.div
            className="absolute inset-0 rounded-3xl z-20 flex items-start justify-end p-6 pointer-events-none"
            style={{ opacity: leftOpacity }}
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl border-4 font-black text-xl tracking-widest rotate-[12deg]"
              style={{ borderColor: '#ef4444', color: '#ef4444', background: 'rgba(239,68,68,0.12)' }}>
              SKIP <XCircle className="w-6 h-6" />
            </div>
          </motion.div>
        </>
      )}
      <JobCard job={job} isBackground={!isTop} />
    </motion.div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-5 text-center">
      <div className="w-20 h-20 rounded-3xl flex items-center justify-center"
        style={{ background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.3)' }}>
        <Briefcase className="w-10 h-10 text-violet-400" />
      </div>
      <div>
        <h3 className="text-lg font-bold text-white mb-1">You&apos;ve seen all jobs!</h3>
        <p className="text-slate-400 text-sm">New jobs collected hourly. Check back soon.</p>
      </div>
      <button onClick={() => window.location.reload()}
        className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm"
        style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
        Refresh feed
      </button>
    </div>
  )
}

export default function SwipeStack({
  jobs,
  onSkip,
  onApply,
  onViewDetails,
  onCurrentJobChange,
  skipCount,
  applyCount,
  applying = false,
}: SwipeStackProps) {
  const [deck, setDeck] = useState<Job[]>(jobs)

  useEffect(() => { setDeck(jobs) }, [jobs])
  useEffect(() => { onCurrentJobChange?.(deck[0] ?? null) }, [deck, onCurrentJobChange])

  const handleSwipe = (direction: 'left' | 'right', job: Job) => {
    setDeck(prev => prev.filter(j => j.id !== job.id))
    if (direction === 'right') onApply(job)
    else onSkip(job)
  }

  const handleButtonSwipe = (dir: 'left' | 'right') => {
    if (deck.length === 0 || applying) return
    handleSwipe(dir, deck[0])
  }

  if (deck.length === 0) return <EmptyState />

  const visible = deck.slice(0, 3)

  return (
    <div className="relative w-full h-full flex flex-col select-none">
      {/* Stats bar */}
      <div className="flex items-center justify-between mb-3 px-1 flex-shrink-0">
        <div className="flex items-center gap-1.5 text-sm text-slate-400">
          <XCircle className="w-4 h-4 text-red-400" />
          <span className="font-semibold text-white">{skipCount}</span>
          <span className="hidden sm:inline text-xs">skipped</span>
        </div>
        <div className="text-xs text-slate-500 font-medium">{deck.length} jobs left</div>
        <div className="flex items-center gap-1.5 text-sm text-slate-400">
          <span className="hidden sm:inline text-xs">applied</span>
          <span className="font-semibold text-white">{applyCount}</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        </div>
      </div>

      {/* Card stack — fills all remaining space, card fills it via h-full */}
      <div className="relative flex-1 min-h-0">
        <AnimatePresence>
          {[...visible].reverse().map((job, ri) => {
            const i = visible.length - 1 - ri
            return (
              <SwipeCard
                key={job.id}
                job={job}
                isTop={i === 0}
                stackIndex={i}
                onSwipe={(dir) => handleSwipe(dir, job)}
              />
            )
          })}
        </AnimatePresence>
      </div>

      {/* Action buttons — right below the card, no gap */}
      <div className="flex items-center justify-center gap-5 pt-4 pb-2 flex-shrink-0">
        {/* Skip */}
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={() => handleButtonSwipe('left')}
            disabled={applying}
            className="group w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 disabled:opacity-40"
            style={{ background: 'rgba(239,68,68,0.15)', border: '2px solid rgba(239,68,68,0.5)', boxShadow: '0 4px 20px rgba(239,68,68,0.2)' }}
          >
            <XCircle className="w-7 h-7 text-red-400 group-hover:text-red-300 transition-colors" />
          </button>
          <span className="text-xs text-red-400/70 font-medium">Skip</span>
        </div>

        {/* Details */}
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={() => deck[0] && onViewDetails(deck[0])}
            className="group w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95"
            style={{ background: 'rgba(99,102,241,0.2)', border: '2px solid rgba(99,102,241,0.5)', boxShadow: '0 4px 16px rgba(99,102,241,0.2)' }}
          >
            <Info className="w-5 h-5 text-indigo-400 group-hover:text-indigo-300 transition-colors" />
          </button>
          <span className="text-xs text-indigo-400/70 font-medium">Details</span>
        </div>

        {/* Apply */}
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={() => handleButtonSwipe('right')}
            disabled={applying}
            className="group w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 disabled:opacity-40"
            style={{ background: 'rgba(16,185,129,0.15)', border: '2px solid rgba(16,185,129,0.5)', boxShadow: '0 4px 20px rgba(16,185,129,0.2)' }}
          >
            {applying
              ? <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
              : <CheckCircle2 className="w-7 h-7 text-emerald-400 group-hover:text-emerald-300 transition-colors" />
            }
          </button>
          <span className="text-xs text-emerald-400/70 font-medium">Apply</span>
        </div>
      </div>
    </div>
  )
}
