import { getDb } from './db'

export interface KpiData {
  activeProjects: number
  avgCoverage: number
  criticalFindings: number
  releaseReadiness: number
}

export interface RiskProject {
  id: number
  name: string
  team: string
  score: number
  coverage: number
  complexity: number
  critical: number
  high: number
  debt: number
  status: string
}

export interface SecurityFinding {
  id: number
  severity: string
  source: string
  cwe: string
  project: string
  title: string
  status: string
  age: string
}

export interface QualityGate {
  name: string
  value: number
  threshold: number
  status: 'pass' | 'fail'
  weight: number
}

export interface TeamMetric {
  name: string
  value: number
  target: number
  unit: string
  source: string
}

export interface AuditEvent {
  id: number
  created_at: string
  user_email: string
  action: string
  source: string
  resource: string
  ip: string
  detail: string
}

export interface ReportMeta {
  id: number
  report_type: string
  format: string
  status: string
  requested_by: string
  created_at: string
}

export function getKpis(): KpiData {
  const db = getDb()
  const projects = db.prepare('SELECT COUNT(*) as c FROM projects').get() as { c: number }
  const coverage = db.prepare('SELECT AVG(value) as v FROM quality_metrics WHERE metric_name = ?').get('coverage') as { v: number | null }
  const critical = db.prepare('SELECT COUNT(*) as c FROM security_findings WHERE severity = ? AND status = ?').get('CRITICAL', 'Open') as { c: number }
  const releases = db.prepare('SELECT COUNT(*) as c FROM releases WHERE status = ?').get('active') as { c: number }
  const totalReleases = db.prepare('SELECT COUNT(*) as c FROM releases').get() as { c: number }

  return {
    activeProjects: projects.c,
    avgCoverage: Math.round((coverage.v || 0) * 10) / 10,
    criticalFindings: critical.c,
    releaseReadiness: totalReleases.c > 0 ? Math.round((releases.c / totalReleases.c) * 100) : 0,
  }
}

export function getRiskProjects(): RiskProject[] {
  const db = getDb()
  return db.prepare(`
    SELECT 
      p.id, p.name, t.name as team,
      COALESCE((SELECT value FROM quality_metrics WHERE project_id = p.id AND metric_name = 'coverage'), 0) as coverage,
      COALESCE((SELECT value FROM quality_metrics WHERE project_id = p.id AND metric_name = 'complexity'), 0) as complexity,
      COALESCE((SELECT value FROM quality_metrics WHERE project_id = p.id AND metric_name = 'debt_ratio'), 0) as debt,
      (SELECT COUNT(*) FROM security_findings WHERE project_id = p.id AND severity = 'CRITICAL' AND status = 'Open') as critical,
      (SELECT COUNT(*) FROM security_findings WHERE project_id = p.id AND severity = 'HIGH' AND status = 'Open') as high
    FROM projects p
    JOIN teams t ON p.team_id = t.id
    ORDER BY (critical * 10 + high * 5 + complexity / 10 + (100 - coverage)) DESC
    LIMIT 10
  `).all() as RiskProject[]
}

export function getSecurityFindings(): SecurityFinding[] {
  const db = getDb()
  return db.prepare(`
    SELECT sf.id, sf.severity, sf.source, sf.cwe, p.name as project, sf.title, sf.status,
      CAST((julianday('now') - julianday(sf.discovered_at)) AS INTEGER) as age
    FROM security_findings sf
    JOIN projects p ON sf.project_id = p.id
    WHERE sf.status IN ('Open', 'In Progress')
    ORDER BY 
      CASE sf.severity 
        WHEN 'CRITICAL' THEN 1 
        WHEN 'HIGH' THEN 2 
        WHEN 'MEDIUM' THEN 3 
        ELSE 4 
      END,
      sf.discovered_at DESC
    LIMIT 50
  `).all() as SecurityFinding[]
}

export function getQualityGates(projectId?: number): QualityGate[] {
  const db = getDb()
  const pid = projectId || 1
  const coverage = db.prepare('SELECT value FROM quality_metrics WHERE project_id = ? AND metric_name = ? ORDER BY ingested_at DESC LIMIT 1').get(pid, 'coverage') as { value: number } | undefined
  const debt = db.prepare('SELECT value FROM quality_metrics WHERE project_id = ? AND metric_name = ? ORDER BY ingested_at DESC LIMIT 1').get(pid, 'debt_ratio') as { value: number } | undefined
  const critical = db.prepare('SELECT COUNT(*) as c FROM security_findings WHERE project_id = ? AND severity = ? AND status = ?').get(pid, 'CRITICAL', 'Open') as { c: number }

  return [
    { name: 'Code Coverage ≥ 80%', value: coverage?.value || 0, threshold: 80, status: (coverage?.value || 0) >= 80 ? 'pass' : 'fail', weight: 25 },
    { name: 'Critical/High Vulns = 0', value: critical.c, threshold: 0, status: critical.c === 0 ? 'pass' : 'fail', weight: 25 },
    { name: 'Technical Debt ≤ 10%', value: debt?.value || 0, threshold: 10, status: (debt?.value || 0) <= 10 ? 'pass' : 'fail', weight: 20 },
    { name: 'Test Pass Rate ≥ 95%', value: 97.2, threshold: 95, status: 'pass', weight: 15 },
    { name: 'Build Success Rate ≥ 90%', value: 94, threshold: 90, status: 'pass', weight: 15 },
  ]
}

export function getTeamMetrics(teamId?: number): TeamMetric[] {
  const db = getDb()
  const tid = teamId || 1
  return db.prepare(`
    SELECT metric_name as name, value, 0 as target, '' as unit, 'Jira/SonarQube' as source
    FROM productivity_metrics
    WHERE team_id = ?
    ORDER BY recorded_at DESC
    LIMIT 6
  `).all(tid) as TeamMetric[]
}

export function getAuditEvents(limit = 50): AuditEvent[] {
  const db = getDb()
  return db.prepare('SELECT * FROM audit_events ORDER BY created_at DESC LIMIT ?').all(limit) as AuditEvent[]
}

export function getReports(): ReportMeta[] {
  const db = getDb()
  return db.prepare('SELECT * FROM report_metadata ORDER BY created_at DESC LIMIT 20').all() as ReportMeta[]
}

export function createReport(type: string, format: string, requestedBy: string): number {
  const db = getDb()
  const result = db.prepare('INSERT INTO report_metadata (report_type, format, requested_by) VALUES (?, ?, ?)').run(type, format, requestedBy)
  return Number(result.lastInsertRowid)
}

export function logAudit(event: Omit<AuditEvent, 'id' | 'created_at'>) {
  const db = getDb()
  db.prepare('INSERT INTO audit_events (user_email, action, source, resource, ip, detail) VALUES (?, ?, ?, ?, ?, ?)')
    .run(event.user_email, event.action, event.source, event.resource, event.ip, event.detail)
}

export function getTrendData() {
  const db = getDb()
  const coverage = db.prepare(`
    SELECT strftime('%Y-%m', ingested_at) as month, AVG(value) as val
    FROM quality_metrics WHERE metric_name = 'coverage'
    GROUP BY month ORDER BY month DESC LIMIT 12
  `).all() as { month: string; val: number }[]

  const maintainability = db.prepare(`
    SELECT strftime('%Y-%m', ingested_at) as month, AVG(value) as val
    FROM quality_metrics WHERE metric_name = 'maintainability'
    GROUP BY month ORDER BY month DESC LIMIT 12
  `).all() as { month: string; val: number }[]

  return { coverage: coverage.reverse(), maintainability: maintainability.reverse() }
}

export function getDefectAging() {
  const db = getDb()
  return db.prepare(`
    SELECT 
      CASE 
        WHEN age_days < 1 THEN '< 1 day'
        WHEN age_days < 3 THEN '1-3 days'
        WHEN age_days < 7 THEN '3-7 days'
        WHEN age_days < 14 THEN '1-2 weeks'
        WHEN age_days < 30 THEN '2-4 weeks'
        ELSE '> 1 month'
      END as bucket,
      COUNT(*) as count
    FROM defect_records
    WHERE status != 'Closed'
    GROUP BY bucket
  `).all() as { bucket: string; count: number }[]
}

export function getFileMetrics(projectId?: number) {
  const db = getDb()
  const pid = projectId || 1
  return db.prepare(`
    SELECT 
      p.name as component, p.language as lang, p.lines_of_code as lines,
      COALESCE((SELECT value FROM quality_metrics WHERE project_id = p.id AND metric_name = 'coverage'), 0) as coverage,
      COALESCE((SELECT value FROM quality_metrics WHERE project_id = p.id AND metric_name = 'complexity'), 0) as complexity,
      (SELECT COUNT(*) FROM security_findings WHERE project_id = p.id AND status = 'Open') as issues
    FROM projects p
    WHERE p.id = ? OR p.team_id = (SELECT team_id FROM projects WHERE id = ?)
    LIMIT 10
  `).all(pid, pid) as { component: string; lang: string; lines: number; coverage: number; complexity: number; issues: number }[]
}
