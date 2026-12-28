'use client'

import { animate, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { CheckCircle2, Info, XCircle } from 'lucide-react'
import JobCard from './JobCard'
import type { RankedJob } from '@/types'

const SWIPE_DISTANCE = 90
const SWIPE_VELOCITY = 500
const PEEK = 12

function SwipeCard({ job, depth, onSwipe }: { job: RankedJob; depth: number; onSwipe: (dir: 'left' | 'right') => void }) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-300, 300], [-14, 14])
  const applyOpacity = useTransform(x, [20, 110], [0, 1])
  const skipOpacity = useTransform(x, [-110, -20], [1, 0])
  const isTop = depth === 0

  const onDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    const dir = offset.x > SWIPE_DISTANCE || (velocity.x > SWIPE_VELOCITY && offset.x > 30) ? 'right'
      : offset.x < -SWIPE_DISTANCE || (velocity.x < -SWIPE_VELOCITY && offset.x < -30) ? 'left' : null
    if (!dir) return
    animate(x, dir === 'right' ? 700 : -700, { duration: 0.2 }).then(() => onSwipe(dir))
  }

  return (
    <motion.div
      className="absolute inset-x-0 top-0"
      // Room below the top card for the two cards peeking out, so they never reach the buttons.
      style={{ bottom: PEEK * 2, zIndex: 3 - depth, originY: 1 }}
      initial={false}
      animate={{ scale: 1 - depth * 0.04, y: depth * PEEK }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
    >
      <motion.div
        data-testid={isTop ? 'top-card' : undefined}
        className={`relative h-full ${isTop ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
        style={{ x, rotate }}
        drag={isTop ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.8}
        onDragEnd={onDragEnd}
      >
        <motion.span className="absolute left-5 top-5 z-10 px-3 py-1 rounded-xl border-4 border-emerald-500 text-emerald-400 bg-gray-900/90 font-black text-xl tracking-widest -rotate-12 pointer-events-none" style={{ opacity: applyOpacity }}>APPLY</motion.span>
        <motion.span className="absolute right-5 top-5 z-10 px-3 py-1 rounded-xl border-4 border-red-500 text-red-400 bg-gray-900/90 font-black text-xl tracking-widest rotate-12 pointer-events-none" style={{ opacity: skipOpacity }}>SKIP</motion.span>
        <JobCard job={job} />
      </motion.div>
    </motion.div>
  )
}

interface Props {
  deck: RankedJob[]
  total: number
  onSkip: (job: RankedJob) => void
  onApply: (job: RankedJob) => void
  onDetails: (job: RankedJob) => void
}

export default function SwipeStack({ deck, total, onSkip, onApply, onDetails }: Props) {
  const top = deck[0]
  const buttons = [
    { label: 'Skip', icon: XCircle, rgb: '239,68,68', size: 'w-14 h-14', onClick: () => onSkip(top) },
    { label: 'Details', icon: Info, rgb: '129,140,248', size: 'w-12 h-12', onClick: () => onDetails(top) },
    { label: 'Apply', icon: CheckCircle2, rgb: '16,185,129', size: 'w-14 h-14', onClick: () => onApply(top) },
  ]
  return (
    <div className="h-full flex flex-col select-none">
      <p className="text-xs text-slate-400 text-center mb-2 flex-shrink-0">{total} {total === 1 ? 'job matches' : 'jobs match'} your skills</p>
      <div className="relative isolate flex-1 min-h-0">
        {deck.slice(0, 3).map((job, depth) => (
          <SwipeCard key={job.id} job={job} depth={depth} onSwipe={dir => (dir === 'right' ? onApply : onSkip)(job)} />
        ))}
      </div>
      <div data-testid="actions" className="flex items-end justify-center gap-6 pt-3 pb-1 flex-shrink-0">
        {buttons.map(({ label, icon: Icon, rgb, size, onClick }) => (
          <button key={label} onClick={onClick} className="flex flex-col items-center gap-1 text-xs font-medium active:scale-95 transition-transform" style={{ color: `rgb(${rgb})` }}>
            <span className={`${size} rounded-full flex items-center justify-center`} style={{ background: `rgba(${rgb},0.15)`, border: `2px solid rgba(${rgb},0.55)` }}>
              <Icon className="w-6 h-6" />
            </span>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
