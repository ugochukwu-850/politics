'use client'

import { useState, useRef, useEffect } from 'react'
import { ApplicationStatus } from '@/lib/types'

const STATUS_CONFIG: Record<ApplicationStatus, { label: string; bg: string; text: string }> = {
  not_applied: { label: 'Not Applied', bg: 'rgba(107,114,128,0.20)', text: '#9ca3af' },
  applied:     { label: 'Applied',     bg: 'rgba(59,130,246,0.20)',  text: '#60a5fa' },
  assessment:  { label: 'Assessment',  bg: 'rgba(234,179,8,0.20)',   text: '#facc15' },
  hired:       { label: 'Hired',       bg: 'rgba(34,197,94,0.20)',   text: '#4ade80' },
  rejected:    { label: 'Rejected',    bg: 'rgba(239,68,68,0.20)',   text: '#f87171' },
}

const ALL_STATUSES: ApplicationStatus[] = [
  'not_applied', 'applied', 'assessment', 'hired', 'rejected',
]

interface Props {
  companyId: string
  status: ApplicationStatus
  onStatusChange: (companyId: string, status: ApplicationStatus) => void
}

export default function ApplicationBadge({ companyId, status, onStatusChange }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.not_applied

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer border-0 transition-opacity hover:opacity-80"
        style={{ backgroundColor: config.bg, color: config.text }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{ backgroundColor: config.text }}
        />
        {config.label}
        <svg
          className="w-3 h-3 opacity-60"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div
          className="absolute z-50 mt-1 left-0 rounded-lg overflow-hidden shadow-xl border"
          style={{
            backgroundColor: '#1a1a1a',
            borderColor: '#2a2a2a',
            minWidth: '150px',
          }}
        >
          {ALL_STATUSES.map((s) => {
            const c = STATUS_CONFIG[s]
            const isActive = s === status
            return (
              <button
                key={s}
                onClick={() => {
                  onStatusChange(companyId, s)
                  setOpen(false)
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-colors"
                style={{
                  backgroundColor: isActive ? 'rgba(99,102,241,0.10)' : 'transparent',
                  color: isActive ? c.text : '#e5e5e5',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#2a2a2a'
                }}
                onMouseLeave={(e) => {
                  if (!isActive) (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent'
                }}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: c.text }}
                />
                {c.label}
                {isActive && (
                  <svg className="w-3 h-3 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
