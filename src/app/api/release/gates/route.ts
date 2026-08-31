import { NextResponse } from 'next/server'
import { getQualityGates } from '@/lib/data'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get('projectId')
  const data = getQualityGates(projectId ? parseInt(projectId) : undefined)
  return NextResponse.json(data)
}
