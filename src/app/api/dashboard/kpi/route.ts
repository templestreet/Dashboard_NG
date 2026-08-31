import { NextResponse } from 'next/server'
import { getKpis, logAudit } from '@/lib/data'

export async function GET() {
  const data = getKpis()
  logAudit({ user_email: 'anonymous', action: 'VIEW_DASHBOARD', source: 'API', resource: '/api/dashboard/kpi', ip: '0.0.0.0', detail: 'KPI data fetched' })
  return NextResponse.json(data)
}
