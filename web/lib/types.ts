export type ApplicationStatus = 'not_applied' | 'applied' | 'assessment' | 'hired' | 'rejected'
export type CompanyType = 'generalist' | 'domain_specific' | 'hybrid' | 'unknown'

export interface Company {
  id: string
  name: string
  website: string | null
  description: string | null
  company_type: CompanyType
  domain_focus: string
  founded_date: string | null
  discovered_at: string
  geographic_availability: string[]
  is_generalist_platform: boolean
  generalist_score: number
  requires_specialized_degree: boolean
  has_automated_onboarding: boolean
  uses_micro_tasks: boolean
  source: string
  source_url: string | null
  tags: string[]
  is_verified: boolean
  // Joined from application_tracking
  application_status: ApplicationStatus
  application_id: string | null
  applied_date: string | null
  notes: string | null
  application_url: string | null
}

export interface StatsData {
  total: number
  generalist: number
  applied: number
  assessment: number
  hired: number
  new_this_week: number
}

export interface FilterState {
  companyType: string
  dateRange: string
  geography: string
  applicationStatus: string
  generalistOnly: boolean
  search: string
}
