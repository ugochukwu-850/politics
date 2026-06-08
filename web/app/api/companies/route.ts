import { NextResponse } from 'next/server'
import { getCompanies } from '@/lib/db'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const companies = await getCompanies({
      companyType: searchParams.get('type') ?? undefined,
      dateRange: searchParams.get('date') ?? undefined,
      geography: searchParams.get('geo') ?? undefined,
      applicationStatus: searchParams.get('status') ?? undefined,
    })
    return NextResponse.json(companies)
  } catch (error) {
    console.error('GET /api/companies error:', error)
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }
}
