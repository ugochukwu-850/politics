import { getCompanies } from '@/lib/db'
import CompanyTable from '@/components/CompanyTable'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function DashboardPage() {
  let companies: Awaited<ReturnType<typeof getCompanies>> = []
  let error: string | null = null

  try {
    companies = await getCompanies({})
  } catch (e) {
    error = 'Cannot connect to database. Make sure to run: docker compose up'
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-4xl mb-4">&#x26A0;&#xFE0F;</div>
          <h1 className="text-xl font-bold text-[#e5e5e5] mb-2">Database not connected</h1>
          <p className="text-[#888] mb-4">{error}</p>
          <code className="bg-[#1a1a1a] border border-[#2a2a2a] rounded px-3 py-2 text-[#6366f1] text-sm">
            docker compose up
          </code>
        </div>
      </div>
    )
  }

  return <CompanyTable companies={companies} />
}
