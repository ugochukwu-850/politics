import { Pool } from 'pg'

const globalForPg = globalThis as unknown as { pgPool: Pool }

export const pool = globalForPg.pgPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
})

if (process.env.NODE_ENV !== 'production') {
  globalForPg.pgPool = pool
}

export async function getCompanies(filters: {
  companyType?: string
  dateRange?: string
  geography?: string
  applicationStatus?: string
}): Promise<import('./types').Company[]> {
  let query = `
    SELECT
      c.id, c.name, c.website, c.description, c.company_type, c.domain_focus,
      c.founded_date, c.discovered_at, c.geographic_availability,
      c.is_generalist_platform, c.generalist_score, c.requires_specialized_degree,
      c.has_automated_onboarding, c.uses_micro_tasks, c.source, c.source_url,
      c.tags, c.is_verified,
      COALESCE(at.status, 'not_applied') as application_status,
      at.id as application_id,
      at.applied_date,
      at.notes,
      at.application_url
    FROM companies c
    LEFT JOIN application_tracking at ON at.company_id = c.id
    WHERE 1=1
  `
  const params: unknown[] = []
  let idx = 1

  if (filters.companyType && filters.companyType !== 'all') {
    query += ` AND c.company_type = $${idx++}`
    params.push(filters.companyType)
  }

  if (filters.dateRange && filters.dateRange !== 'all') {
    const days = filters.dateRange === '30d' ? 30 : filters.dateRange === '90d' ? 90 : 180
    query += ` AND c.discovered_at >= NOW() - INTERVAL '${days} days'`
  }

  if (filters.geography && filters.geography !== 'all') {
    query += ` AND $${idx++} = ANY(c.geographic_availability)`
    params.push(filters.geography)
  }

  if (filters.applicationStatus && filters.applicationStatus !== 'all') {
    query += ` AND COALESCE(at.status, 'not_applied') = $${idx++}`
    params.push(filters.applicationStatus)
  }

  query += ' ORDER BY c.discovered_at DESC'

  const result = await pool.query(query, params)
  return result.rows
}

export async function getStats(): Promise<import('./types').StatsData> {
  const result = await pool.query(`
    SELECT
      COUNT(DISTINCT c.id) as total,
      COUNT(DISTINCT CASE WHEN c.is_generalist_platform = true THEN c.id END) as generalist,
      COUNT(DISTINCT CASE WHEN COALESCE(at.status, 'not_applied') = 'applied' THEN c.id END) as applied,
      COUNT(DISTINCT CASE WHEN COALESCE(at.status, 'not_applied') = 'assessment' THEN c.id END) as assessment,
      COUNT(DISTINCT CASE WHEN COALESCE(at.status, 'not_applied') = 'hired' THEN c.id END) as hired,
      COUNT(DISTINCT CASE WHEN c.discovered_at >= NOW() - INTERVAL '7 days' THEN c.id END) as new_this_week
    FROM companies c
    LEFT JOIN application_tracking at ON at.company_id = c.id
  `)
  const row = result.rows[0]
  return {
    total: Number(row.total),
    generalist: Number(row.generalist),
    applied: Number(row.applied),
    assessment: Number(row.assessment),
    hired: Number(row.hired),
    new_this_week: Number(row.new_this_week),
  }
}

export async function updateApplicationStatus(
  companyId: string,
  status: string,
  notes?: string,
  applicationUrl?: string,
): Promise<void> {
  await pool.query(`
    INSERT INTO application_tracking (company_id, status, notes, application_url, applied_date)
    VALUES ($1, $2, $3, $4, CASE WHEN $2 = 'applied' THEN NOW() ELSE NULL END)
    ON CONFLICT (company_id) DO UPDATE SET
      status = EXCLUDED.status,
      notes = COALESCE(EXCLUDED.notes, application_tracking.notes),
      application_url = COALESCE(EXCLUDED.application_url, application_tracking.application_url),
      applied_date = CASE WHEN EXCLUDED.status = 'applied' AND application_tracking.applied_date IS NULL
                          THEN NOW() ELSE application_tracking.applied_date END,
      updated_at = NOW()
  `, [companyId, status, notes ?? null, applicationUrl ?? null])
}
