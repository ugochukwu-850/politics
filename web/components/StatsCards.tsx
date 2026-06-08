'use client'

import { StatsData } from '@/lib/types'

interface StatCardProps {
  label: string
  value: number
  color: string
}

function StatCard({ label, value, color }: StatCardProps) {
  return (
    <div
      className="flex-1 min-w-[140px] rounded-lg p-4 border"
      style={{ backgroundColor: '#1a1a1a', borderColor: '#2a2a2a' }}
    >
      <p className="text-xs font-medium uppercase tracking-wide mb-2" style={{ color: '#888888' }}>
        {label}
      </p>
      <p className="text-3xl font-bold" style={{ color }}>
        {value.toLocaleString()}
      </p>
    </div>
  )
}

export default function StatsCards({ stats }: { stats: StatsData }) {
  return (
    <div className="flex flex-wrap gap-3 mb-6">
      <StatCard label="Total Companies" value={stats.total} color="#e5e5e5" />
      <StatCard label="Generalist Platforms" value={stats.generalist} color="#6366f1" />
      <StatCard label="Applied" value={stats.applied} color="#3b82f6" />
      <StatCard label="Assessment" value={stats.assessment} color="#eab308" />
      <StatCard label="Hired" value={stats.hired} color="#22c55e" />
      <StatCard label="New This Week" value={stats.new_this_week} color="#a855f7" />
    </div>
  )
}
