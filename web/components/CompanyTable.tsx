'use client'

import { useState, useCallback } from 'react'
import { Company, ApplicationStatus, FilterState, StatsData } from '@/lib/types'
import ApplicationBadge from './ApplicationBadge'
import Filters from './Filters'
import StatsCards from './StatsCards'

interface Props {
  companies: Company[]
}

const DEFAULT_FILTERS: FilterState = {
  companyType: 'all',
  dateRange: 'all',
  geography: 'all',
  applicationStatus: 'all',
  generalistOnly: false,
  search: '',
}

const TYPE_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  generalist:     { label: 'Generalist',     bg: 'rgba(99,102,241,0.15)',  color: '#818cf8' },
  domain_specific:{ label: 'Domain Specific',bg: 'rgba(249,115,22,0.15)', color: '#fb923c' },
  hybrid:         { label: 'Hybrid',         bg: 'rgba(20,184,166,0.15)',  color: '#2dd4bf' },
  unknown:        { label: 'Unknown',        bg: 'rgba(107,114,128,0.15)', color: '#9ca3af' },
}

function relativeTime(isoDate: string): string {
  const now = Date.now()
  const then = new Date(isoDate).getTime()
  const diffMs = now - then
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays < 1)   return 'today'
  if (diffDays < 7)   return `${diffDays}d ago`
  if (diffDays < 30)  return `${Math.floor(diffDays / 7)}w ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`
  return new Date(isoDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

function computeStats(companies: Company[]): StatsData {
  const now = Date.now()
  const weekMs = 7 * 24 * 60 * 60 * 1000
  return {
    total: companies.length,
    generalist: companies.filter((c) => c.is_generalist_platform).length,
    applied: companies.filter((c) => c.application_status === 'applied').length,
    assessment: companies.filter((c) => c.application_status === 'assessment').length,
    hired: companies.filter((c) => c.application_status === 'hired').length,
    new_this_week: companies.filter((c) => now - new Date(c.discovered_at).getTime() < weekMs).length,
  }
}

function filterCompanies(companies: Company[], filters: FilterState): Company[] {
  const now = Date.now()
  const dayMs = 24 * 60 * 60 * 1000

  return companies.filter((c) => {
    // Search
    if (filters.search && !c.name.toLowerCase().includes(filters.search.toLowerCase())) {
      return false
    }

    // Company type
    if (filters.companyType !== 'all' && c.company_type !== filters.companyType) {
      return false
    }

    // Date range
    if (filters.dateRange !== 'all') {
      const days =
        filters.dateRange === '30d' ? 30 :
        filters.dateRange === '90d' ? 90 :
        filters.dateRange === '180d' ? 180 : null
      if (days !== null) {
        const diffMs = now - new Date(c.discovered_at).getTime()
        if (diffMs > days * dayMs) return false
      }
    }

    // Geography
    if (filters.geography !== 'all') {
      const avail = (c.geographic_availability ?? []).map((g: string) => g.toLowerCase())
      if (!avail.includes(filters.geography.toLowerCase())) return false
    }

    // Application status
    if (filters.applicationStatus !== 'all' && c.application_status !== filters.applicationStatus) {
      return false
    }

    // Generalist only
    if (filters.generalistOnly && !c.is_generalist_platform) {
      return false
    }

    return true
  })
}

export default function CompanyTable({ companies: initialCompanies }: Props) {
  const [companies, setCompanies] = useState<Company[]>(initialCompanies)
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)
  const [updating, setUpdating] = useState<Set<string>>(new Set())

  const stats = computeStats(companies)
  const filtered = filterCompanies(companies, filters)

  const handleStatusChange = useCallback(
    async (companyId: string, status: ApplicationStatus) => {
      // Optimistically update local state
      setCompanies((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, application_status: status } : c))
      )
      setUpdating((prev) => new Set(prev).add(companyId))

      try {
        const res = await fetch(`/api/applications/${companyId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        })
        if (!res.ok) {
          // Revert on error
          setCompanies(initialCompanies)
        }
      } catch {
        setCompanies(initialCompanies)
      } finally {
        setUpdating((prev) => {
          const next = new Set(prev)
          next.delete(companyId)
          return next
        })
      }
    },
    [initialCompanies]
  )

  return (
    <div
      className="min-h-screen px-6 py-8"
      style={{ backgroundColor: '#0f0f0f', color: '#e5e5e5' }}
    >
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
            style={{ backgroundColor: '#6366f1' }}
          >
            AI
          </div>
          <h1 className="text-2xl font-bold" style={{ color: '#e5e5e5' }}>
            AI Training Job Tracker
          </h1>
        </div>
        <p className="text-sm" style={{ color: '#888888' }}>
          Track AI training, data labeling &amp; RLHF companies for freelance opportunities
        </p>
      </div>

      {/* Stats */}
      <StatsCards stats={stats} />

      {/* Filters */}
      <Filters filters={filters} onChange={setFilters} />

      {/* Results count */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm" style={{ color: '#888888' }}>
          Showing{' '}
          <span style={{ color: '#e5e5e5', fontWeight: 600 }}>{filtered.length}</span>
          {' '}of {companies.length} companies
        </p>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div
          className="rounded-xl border flex flex-col items-center justify-center py-20"
          style={{ backgroundColor: '#1a1a1a', borderColor: '#2a2a2a' }}
        >
          <div className="text-4xl mb-4">&#x1F50D;</div>
          <p className="text-base font-medium mb-1" style={{ color: '#e5e5e5' }}>
            No companies found
          </p>
          <p className="text-sm" style={{ color: '#888888' }}>
            Try adjusting your filters or search query.
          </p>
        </div>
      ) : (
        <div
          className="rounded-xl border overflow-hidden"
          style={{ borderColor: '#2a2a2a', backgroundColor: '#1a1a1a' }}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr style={{ backgroundColor: '#1a1a1a', borderBottom: '1px solid #2a2a2a' }}>
                  {['Company', 'Type', 'Score', 'Tags', 'Geography', 'Discovered', 'Status'].map(
                    (col) => (
                      <th
                        key={col}
                        className="text-left font-medium px-4 py-3 whitespace-nowrap"
                        style={{ color: '#888888', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                      >
                        {col}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((company, idx) => (
                  <TableRow
                    key={company.id}
                    company={company}
                    isEven={idx % 2 === 0}
                    isUpdating={updating.has(company.id)}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

interface RowProps {
  company: Company
  isEven: boolean
  isUpdating: boolean
  onStatusChange: (companyId: string, status: ApplicationStatus) => void
}

function TableRow({ company, isEven: _isEven, isUpdating, onStatusChange }: RowProps) {
  const [hovered, setHovered] = useState(false)
  const typeConfig = TYPE_CONFIG[company.company_type] ?? TYPE_CONFIG.unknown
  const tags = (company.tags ?? []).slice(0, 3)
  const geos = (company.geographic_availability ?? []).slice(0, 2)

  return (
    <tr
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        backgroundColor: hovered ? '#1f1f1f' : 'transparent',
        borderBottom: '1px solid #2a2a2a',
        opacity: isUpdating ? 0.6 : 1,
        transition: 'background-color 0.1s, opacity 0.15s',
      }}
    >
      {/* Company */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div>
            <div className="font-medium" style={{ color: '#e5e5e5' }}>
              {company.name}
              {company.is_verified && (
                <span
                  className="ml-1.5 inline-flex items-center text-xs px-1.5 py-0.5 rounded"
                  style={{ backgroundColor: 'rgba(99,102,241,0.15)', color: '#818cf8' }}
                >
                  &#x2713;
                </span>
              )}
            </div>
            {company.source && (
              <div className="text-xs mt-0.5" style={{ color: '#666' }}>
                {company.source}
              </div>
            )}
          </div>
          {company.website && (
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0"
              style={{ color: '#888' }}
              title={company.website}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                <polyline points="15 3 21 3 21 9"/>
                <line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
            </a>
          )}
        </div>
      </td>

      {/* Type */}
      <td className="px-4 py-3">
        <span
          className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap"
          style={{ backgroundColor: typeConfig.bg, color: typeConfig.color }}
        >
          {typeConfig.label}
        </span>
      </td>

      {/* Score */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div
            className="flex-1 rounded-full overflow-hidden"
            style={{ height: '4px', backgroundColor: '#2a2a2a', minWidth: '60px' }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max(0, Math.min(100, (company.generalist_score ?? 0) * 100))}%`,
                backgroundColor:
                  (company.generalist_score ?? 0) >= 0.70
                    ? '#22c55e'
                    : (company.generalist_score ?? 0) >= 0.40
                    ? '#eab308'
                    : '#6b7280',
              }}
            />
          </div>
          <span className="text-xs w-8 text-right" style={{ color: '#888' }}>
            {Math.round((company.generalist_score ?? 0) * 100)}%
          </span>
        </div>
      </td>

      {/* Tags */}
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {tags.length > 0 ? (
            tags.map((tag: string) => (
              <span
                key={tag}
                className="inline-block px-1.5 py-0.5 rounded text-xs"
                style={{ backgroundColor: '#2a2a2a', color: '#aaa' }}
              >
                {tag}
              </span>
            ))
          ) : (
            <span style={{ color: '#555' }}>—</span>
          )}
        </div>
      </td>

      {/* Geography */}
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {geos.length > 0 ? (
            <>
              {geos.map((g: string) => (
                <span
                  key={g}
                  className="text-xs"
                  style={{ color: '#aaa' }}
                >
                  {g}
                </span>
              ))}
              {(company.geographic_availability ?? []).length > 2 && (
                <span className="text-xs" style={{ color: '#666' }}>
                  +{(company.geographic_availability ?? []).length - 2}
                </span>
              )}
            </>
          ) : (
            <span style={{ color: '#555' }}>—</span>
          )}
        </div>
      </td>

      {/* Discovered */}
      <td className="px-4 py-3 whitespace-nowrap">
        <span className="text-xs" style={{ color: '#888' }}>
          {company.discovered_at ? relativeTime(company.discovered_at) : '—'}
        </span>
      </td>

      {/* Status */}
      <td className="px-4 py-3">
        <ApplicationBadge
          companyId={company.id}
          status={company.application_status}
          onStatusChange={onStatusChange}
        />
      </td>
    </tr>
  )
}
