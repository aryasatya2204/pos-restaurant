import { useState, useEffect } from 'react'
import { Clock } from 'lucide-react'

export const LiveClock = () => {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const formattedDate = now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const formattedTime = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })

  return (
    <div className="hidden md:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
      <Clock className="h-4 w-4 text-emerald-700 shrink-0" />
      <span>{formattedDate}</span>
      <span className="text-slate-300">|</span>
      <span className="font-mono font-semibold text-slate-900">{formattedTime}</span>
    </div>
  )
}