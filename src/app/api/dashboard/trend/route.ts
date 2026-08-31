import { NextResponse } from 'next/server'
import { getTrendData } from '@/lib/data'

export async function GET() {
  const data = getTrendData()
  return NextResponse.json(data)
}
