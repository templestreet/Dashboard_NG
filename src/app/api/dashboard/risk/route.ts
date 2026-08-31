import { NextResponse } from 'next/server'
import { getRiskProjects } from '@/lib/data'

export async function GET() {
  const data = getRiskProjects()
  return NextResponse.json(data)
}
