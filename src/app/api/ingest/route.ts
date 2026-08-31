import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

export async function POST(request: Request) {
  const body = await request.json()
  const db = getDb()
  const { source, projectId, metrics } = body

  metrics.forEach((m: any) => {
    db.prepare('INSERT INTO quality_metrics (project_id, metric_name, value, unit, source) VALUES (?, ?, ?, ?, ?)')
      .run(projectId, m.name, m.value, m.unit || '', source)
  })

  return NextResponse.json({ success: true, ingested: metrics.length, source })
}
