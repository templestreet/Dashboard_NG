import { NextResponse } from 'next/server'
import { getSecurityFindings } from '@/lib/data'

export async function GET() {
  const data = getSecurityFindings()
  return NextResponse.json(data)
}
