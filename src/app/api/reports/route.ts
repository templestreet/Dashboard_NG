import { NextResponse } from 'next/server'
import { getReports, createReport } from '@/lib/data'

export async function GET() {
  const data = getReports()
  return NextResponse.json(data)
}

export async function POST(request: Request) {
  const body = await request.json()
  const id = createReport(body.type, body.format, body.requestedBy || 'anonymous')
  return NextResponse.json({ id, status: 'QUEUED' })
}
