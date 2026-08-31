import { NextResponse } from 'next/server'
import { getFileMetrics } from '@/lib/data'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get('projectId')
  const data = getFileMetrics(projectId ? parseInt(projectId) : undefined)
  return NextResponse.json(data)
}
