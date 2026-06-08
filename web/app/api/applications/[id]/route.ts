import { NextResponse } from 'next/server'
import { updateApplicationStatus } from '@/lib/db'

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { status, notes, application_url } = body

    if (!status) {
      return NextResponse.json({ error: 'status is required' }, { status: 400 })
    }

    await updateApplicationStatus(params.id, status, notes, application_url)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('PATCH /api/applications error:', error)
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }
}
