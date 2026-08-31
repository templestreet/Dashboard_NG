import { getDb } from './db'

function seed() {
  const db = getDb()

  // Clear existing
  db.exec('DELETE FROM audit_events; DELETE FROM report_metadata; DELETE FROM quality_gate_thresholds; DELETE FROM productivity_metrics; DELETE FROM defect_records; DELETE FROM security_findings; DELETE FROM quality_metrics; DELETE FROM releases; DELETE FROM projects; DELETE FROM teams; DELETE FROM business_units; DELETE FROM organizations; DELETE FROM users;')

  // Organization
  db.prepare('INSERT INTO organizations (id, name) VALUES (?, ?)').run(1, 'Acme Corporation')

  // Business Units
  const bus = [
    [1, 1, 'Platform Engineering'],
    [2, 1, 'Product Development'],
    [3, 1, 'Security & Compliance'],
  ]
  bus.forEach(b => db.prepare('INSERT INTO business_units (id, org_id, name) VALUES (?, ?, ?)').run(b[0], b[1], b[2]))

  // Teams
  const teams = [
    [1, 1, 'Payments Squad'],
    [2, 1, 'Identity Squad'],
    [3, 1, 'Platform Squad'],
    [4, 2, 'Frontend Squad'],
    [5, 2, 'Mobile Squad'],
    [6, 3, 'AppSec Team'],
  ]
  teams.forEach(t => db.prepare('INSERT INTO teams (id, bu_id, name) VALUES (?, ?, ?)').run(t[0], t[1], t[2]))

  // Projects
  const projects = [
    [1, 1, 'payment-service', 'Java', 45000],
    [2, 1, 'payment-gateway', 'Java', 28000],
    [3, 2, 'auth-service', 'Go', 32000],
    [4, 3, 'inventory-api', 'Python', 18000],
    [5, 3, 'notification-svc', 'Node.js', 12000],
    [6, 4, 'user-portal', 'TypeScript', 35000],
    [7, 4, 'admin-dashboard', 'TypeScript', 22000],
    [8, 5, 'ios-app', 'Swift', 40000],
    [9, 5, 'android-app', 'Kotlin', 38000],
    [10, 6, 'security-scanner', 'Python', 15000],
  ]
  projects.forEach(p => db.prepare('INSERT INTO projects (id, team_id, name, language, lines_of_code) VALUES (?, ?, ?, ?, ?)').run(p[0], p[1], p[2], p[3], p[4]))

  // Releases
  const releases = [
    [1, 1, 'v2.4.0', 'active'],
    [2, 1, 'v2.3.9', 'closed'],
    [3, 3, 'v1.8.2', 'active'],
    [4, 6, 'v3.1.0', 'active'],
    [5, 4, 'v1.2.0', 'active'],
  ]
  releases.forEach(r => db.prepare('INSERT INTO releases (id, project_id, version, status) VALUES (?, ?, ?, ?)').run(r[0], r[1], r[2], r[3]))

  // Quality Metrics
  const metrics = [
    [1, 'coverage', 62, 'percent', 'SonarQube'],
    [1, 'maintainability', 2.1, 'rating', 'SonarQube'],
    [1, 'reliability', 1.7, 'rating', 'SonarQube'],
    [1, 'complexity', 245, '', 'SonarQube'],
    [1, 'debt_ratio', 12.4, 'percent', 'SonarQube'],
    [3, 'coverage', 71, 'percent', 'SonarQube'],
    [3, 'complexity', 198, '', 'SonarQube'],
    [3, 'debt_ratio', 8.9, 'percent', 'SonarQube'],
    [4, 'coverage', 84, 'percent', 'SonarQube'],
    [4, 'complexity', 156, '', 'SonarQube'],
    [4, 'debt_ratio', 5.2, 'percent', 'SonarQube'],
    [5, 'coverage', 89, 'percent', 'SonarQube'],
    [5, 'complexity', 112, '', 'SonarQube'],
    [6, 'coverage', 91, 'percent', 'SonarQube'],
    [6, 'complexity', 98, '', 'SonarQube'],
    [6, 'debt_ratio', 2.8, 'percent', 'SonarQube'],
  ]
  metrics.forEach(m => db.prepare('INSERT INTO quality_metrics (project_id, metric_name, value, unit, source) VALUES (?, ?, ?, ?, ?)').run(m[0], m[1], m[2], m[3], m[4]))

  // Security Findings
  const findings = [
    [1, 'Fortify', 'CRITICAL', 'CWE-89', 'SQL Injection in PaymentDao.java', 'Open'],
    [3, 'Trivy', 'CRITICAL', 'CVE-2024-22243', 'Spring Framework RCE', 'Open'],
    [1, 'BlackDuck', 'CRITICAL', 'BDSA-2024-1234', 'Log4j 2.14.1 - Remote Code Execution', 'In Progress'],
    [4, 'Fortify', 'HIGH', 'CWE-22', 'Path Traversal in FileUploadController', 'Open'],
    [3, 'Trivy', 'HIGH', 'CVE-2024-1597', 'PostgreSQL JDBC Driver - SQL Injection', 'Open'],
    [5, 'Scantist', 'HIGH', 'CVE-2024-22234', 'Netty HTTP Request Smuggling', 'Resolved'],
    [1, 'Fortify', 'HIGH', 'CWE-798', 'Hardcoded Credentials in Config.java', 'Open'],
    [6, 'BlackDuck', 'HIGH', 'BDSA-2024-5678', 'AngularJS 1.8.2 - XSS Vulnerability', 'In Progress'],
    [1, 'Trivy', 'MEDIUM', 'CVE-2024-1111', 'Outdated dependency', 'Open'],
    [3, 'Fortify', 'MEDIUM', 'CWE-352', 'CSRF vulnerability', 'Open'],
    [4, 'Trivy', 'MEDIUM', 'CVE-2024-2222', 'Information disclosure', 'Open'],
    [6, 'Scantist', 'LOW', 'CVE-2024-3333', 'Minor version mismatch', 'Open'],
  ]
  findings.forEach(f => {
    const daysAgo = Math.floor(Math.random() * 20) + 1
    db.prepare('INSERT INTO security_findings (project_id, source, severity, cwe, title, status, discovered_at) VALUES (?, ?, ?, ?, ?, ?, datetime("now", "-? days"))').run(f[0], f[1], f[2], f[3], f[4], f[5], daysAgo)
  })

  // Defect Records
  for (let i = 0; i < 82; i++) {
    const pid = (i % 6) + 1
    const sev = ['Critical', 'High', 'Medium', 'Low'][Math.floor(Math.random() * 4)]
    const status = Math.random() > 0.3 ? 'Open' : 'In Progress'
    const age = Math.floor(Math.random() * 45)
    db.prepare('INSERT INTO defect_records (project_id, severity, status, age_days) VALUES (?, ?, ?, ?)').run(pid, sev, status, age)
  }

  // Productivity Metrics
  const prod = [
    [1, 'velocity', 42.5, 'sprint-42'],
    [1, 'cycle_time', 3.2, 'sprint-42'],
    [1, 'defect_density', 0.85, 'sprint-42'],
    [2, 'velocity', 38.0, 'sprint-42'],
    [3, 'velocity', 45.2, 'sprint-42'],
  ]
  prod.forEach(p => db.prepare('INSERT INTO productivity_metrics (team_id, metric_name, value, period) VALUES (?, ?, ?, ?)').run(p[0], p[1], p[2], p[3]))

  // Users
  const users = [
    [1, 'sarah.chen@acme.com', 'Sarah Chen', 'executive'],
    [2, 'mike.ross@acme.com', 'Mike Ross', 'security'],
    [3, 'james.wilson@acme.com', 'James Wilson', 'pm'],
    [4, 'lisa.park@acme.com', 'Lisa Park', 'lead'],
    [5, 'david.kim@acme.com', 'David Kim', 'dev'],
    [6, 'emma.brown@acme.com', 'Emma Brown', 'qa'],
    [7, 'admin@acme.com', 'Admin User', 'admin'],
  ]
  users.forEach(u => db.prepare('INSERT INTO users (id, email, name, role) VALUES (?, ?, ?, ?)').run(u[0], u[1], u[2], u[3]))

  // Quality Gate Thresholds
  const thresholds = [
    [1, 'coverage', 80, 25],
    [1, 'debt_ratio', 10, 20],
    [3, 'coverage', 75, 25],
    [3, 'debt_ratio', 12, 20],
  ]
  thresholds.forEach(t => db.prepare('INSERT INTO quality_gate_thresholds (project_id, metric_name, threshold_value, weight) VALUES (?, ?, ?, ?)').run(t[0], t[1], t[2], t[3]))

  // Reports
  const reports = [
    ['Quality Summary', 'PDF', 'READY', 'sarah.chen@acme.com', '2026-08-31 14:50:00'],
    ['Security Assessment', 'PDF', 'PROCESSING', 'mike.ross@acme.com', null],
    ['Release Readiness', 'CSV', 'READY', 'james.wilson@acme.com', '2026-08-31 13:20:00'],
    ['Audit Compliance', 'PDF', 'QUEUED', 'lisa.park@acme.com', null],
  ]
  reports.forEach(r => db.prepare('INSERT INTO report_metadata (report_type, format, status, requested_by, completed_at) VALUES (?, ?, ?, ?, ?)').run(r[0], r[1], r[2], r[3], r[4]))

  // Audit Events
  const audits = [
    ['sarah.chen@acme.com', 'VIEW_DASHBOARD', 'API', '/dashboard/executive', '10.0.4.12', 'Portfolio view accessed'],
    ['sarah.chen@acme.com', 'EXPORT_REPORT', 'API', 'report-8842', '10.0.4.12', 'PDF export queued'],
    ['mike.ross@acme.com', 'INGEST_DATA', 'SonarQube', 'payment-service', '10.0.1.45', '142 metrics ingested'],
    ['system', 'ALERT_TRIGGERED', 'EventBridge', 'alert-critical-topic', '-', 'Critical finding: SQL Injection'],
    ['james.wilson@acme.com', 'UPDATE_THRESHOLD', 'API', 'quality_gate_threshold', '10.0.2.89', 'Coverage threshold 75% → 80%'],
    ['lisa.park@acme.com', 'DRILL_DOWN', 'API', 'payment-service', '10.0.3.21', 'File-level metrics viewed'],
    ['system', 'ARCHIVE_AUDIT', 'Lambda', 'audit-archive-bucket', '-', '1,247 events archived'],
    ['david.kim@acme.com', 'AUTH_LOGIN', 'Cognito', 'user-pool', '203.0.113.45', 'JWT issued, role: dev'],
  ]
  audits.forEach(a => db.prepare('INSERT INTO audit_events (user_email, action, source, resource, ip, detail) VALUES (?, ?, ?, ?, ?, ?)').run(a[0], a[1], a[2], a[3], a[4], a[5]))

  // Historical trend data (last 12 months)
  for (let i = 0; i < 12; i++) {
    const month = new Date()
    month.setMonth(month.getMonth() - (11 - i))
    const monthStr = month.toISOString().slice(0, 7)
    const cov = 68 + i * 1.2 + Math.random() * 3
    const maint = 3.5 - i * 0.12
    db.prepare('INSERT INTO quality_metrics (project_id, metric_name, value, unit, source, ingested_at) VALUES (?, ?, ?, ?, ?, ?)').run(1, 'coverage', cov, 'percent', 'SonarQube', monthStr + '-15')
    db.prepare('INSERT INTO quality_metrics (project_id, metric_name, value, unit, source, ingested_at) VALUES (?, ?, ?, ?, ?, ?)').run(1, 'maintainability', maint, 'rating', 'SonarQube', monthStr + '-15')
  }

  console.log('✅ Database seeded with demo data')
}

seed()
