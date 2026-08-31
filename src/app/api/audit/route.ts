import { NextResponse } from 'next/server'
import { getAuditEvents } from '@/lib/data'

export async function GET() {
  const data = getAuditEvents()
  return NextResponse.json(data)
}
