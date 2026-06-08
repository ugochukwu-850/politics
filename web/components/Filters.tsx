'use client'

import { FilterState } from '@/lib/types'

interface Props {
  filters: FilterState
  onChange: (f: FilterState) => void
}

const selectStyle: React.CSSProperties = {
  backgroundColor: '#1a1a1a',
  border: '1px solid #2a2a2a',
  color: '#e5e5e5',
  borderRadius: '0.5rem',
  padding: '6px 10px',
  fontSize: '0.875rem',
  outline: 'none',
  cursor: 'pointer',
}

export default function Filters({ filters, onChange }: Props) {
  function set<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    onChange({ ...filters, [key]: value })
  }

  return (
    <div className="flex flex-wrap items-center gap-3 mb-5">
      {/* Search */}
      <input
        type="text"
        placeholder="Search companies..."
        value={filters.search}
        onChange={(e) => set('search', e.target.value)}
        style={{
          ...selectStyle,
          minWidth: '200px',
          flex: '1 1 200px',
        }}
      />

      {/* Company Type */}
      <select
        value={filters.companyType}
        onChange={(e) => set('companyType', e.target.value)}
        style={selectStyle}
      >
        <option value="all">All Types</option>
        <option value="generalist">Generalist</option>
        <option value="domain_specific">Domain Specific</option>
        <option value="hybrid">Hybrid</option>
      </select>

      {/* Date Range */}
      <select
        value={filters.dateRange}
        onChange={(e) => set('dateRange', e.target.value)}
        style={selectStyle}
      >
        <option value="all">All Time</option>
        <option value="30d">Last 30 days</option>
        <option value="90d">Last 90 days</option>
        <option value="180d">Last 6 months</option>
      </select>

      {/* Geography */}
      <select
        value={filters.geography}
        onChange={(e) => set('geography', e.target.value)}
        style={selectStyle}
      >
        <option value="all">All Regions</option>
        <option value="global">Global</option>
        <option value="us">US-only</option>
        <option value="emea">EMEA</option>
        <option value="apac">Asia-Pacific</option>
      </select>

      {/* Application Status */}
      <select
        value={filters.applicationStatus}
        onChange={(e) => set('applicationStatus', e.target.value)}
        style={selectStyle}
      >
        <option value="all">All Statuses</option>
        <option value="not_applied">Not Applied</option>
        <option value="applied">Applied</option>
        <option value="assessment">Assessment</option>
        <option value="hired">Hired</option>
        <option value="rejected">Rejected</option>
      </select>

      {/* Generalist Only toggle */}
      <button
        onClick={() => set('generalistOnly', !filters.generalistOnly)}
        style={{
          backgroundColor: filters.generalistOnly ? 'rgba(99,102,241,0.20)' : '#1a1a1a',
          border: `1px solid ${filters.generalistOnly ? '#6366f1' : '#2a2a2a'}`,
          color: filters.generalistOnly ? '#818cf8' : '#888888',
          borderRadius: '0.5rem',
          padding: '6px 12px',
          fontSize: '0.875rem',
          cursor: 'pointer',
          fontWeight: filters.generalistOnly ? 600 : 400,
          whiteSpace: 'nowrap',
          transition: 'all 0.15s',
        }}
      >
        &#x26A1; Generalist Only
      </button>
    </div>
  )
}
