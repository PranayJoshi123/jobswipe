import { X } from 'lucide-react'

export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="panel relative w-full max-w-lg max-h-[92dvh] rounded-t-3xl sm:rounded-3xl p-5 flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-4 flex-shrink-0">
          <h2 className="text-lg font-bold text-white leading-tight">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="text-slate-400 hover:text-white p-1"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
