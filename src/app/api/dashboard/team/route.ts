import { NextResponse } from 'next/server'
import { getTeamMetrics, getDefectAging } from '@/lib/data'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const teamId = searchParams.get('teamId')
  const metrics = getTeamMetrics(teamId ? parseInt(teamId) : undefined)
  const aging = getDefectAging()
  return NextResponse.json({ metrics, aging })
}
