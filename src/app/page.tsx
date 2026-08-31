'use client'

import { useState, useEffect } from 'react'
import {
  LayoutDashboard, Shield, Users, Rocket, Search, FileText, ClipboardList,
  AlertTriangle, CheckCircle, Activity, Server, Database, Download
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis
} from 'recharts'

const COLORS = ['#ef4444', '#f59e0b', '#a855f7', '#38bdf8', '#22c55e']

const ROLE_VIEWS: Record<string, string[]> = {
  executive: ['portfolio', 'security', 'release', 'drilldown', 'reports', 'audit'],
  security: ['security', 'portfolio', 'drilldown', 'reports', 'audit'],
  pm: ['portfolio', 'team', 'release', 'drilldown', 'reports'],
  lead: ['team', 'portfolio', 'release', 'drilldown', 'reports'],
  dev: ['team', 'drilldown', 'reports'],
  qa: ['team', 'security', 'drilldown', 'reports'],
  admin: ['portfolio', 'team', 'security', 'release', 'drilldown', 'reports', 'audit'],
  datasource: ['portfolio', 'drilldown', 'audit'],
}

const VIEW_TITLES: Record<string, [string, string]> = {
  portfolio: ['Portfolio Overview', 'Organization-wide quality, security, and delivery metrics'],
  team: ['Team Dashboard', 'Squad-level performance, defects, and productivity'],
  security: ['Security Findings', 'Vulnerability and SCA findings across all sources'],
  release: ['Release Readiness', 'Quality gate assessment and go/no-go indicators'],
  drilldown: ['Drill-Down Explorer', 'Navigate Organization → BU → Team → Project → Release → File'],
  reports: ['Reports & Exports', 'Generate and download PDF/CSV reports'],
  audit: ['Audit Trail', 'SOC 2 compliant user action and data access logs'],
}

export default function Dashboard() {
  const [role, setRole] = useState('executive')
  const [view, setView] = useState('portfolio')
  const [kpis, setKpis] = useState({ activeProjects: 0, avgCoverage: 0, criticalFindings: 0, releaseReadiness: 0 })
  const [riskProjects, setRiskProjects] = useState<any[]>([])
  const [trendData, setTrendData] = useState<any>({ coverage: [], maintainability: [] })
  const [securityFindings, setSecurityFindings] = useState<any[]>([])
  const [qualityGates, setQualityGates] = useState<any[]>([])
  const [teamData, setTeamData] = useState<any>({ metrics: [], aging: [] })
  const [auditEvents, setAuditEvents] = useState<any[]>([])
  const [reports, setReports] = useState<any[]>([])
  const [fileMetrics, setFileMetrics] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null)

  const availableViews = ROLE_VIEWS[role] || ROLE_VIEWS.executive

  useEffect(() => {
    if (!availableViews.includes(view)) setView(availableViews[0])
  }, [role])

  useEffect(() => {
    setLoading(true)
    Promise.all([
      fetch('/api/dashboard/kpi').then(r => r.json()),
      fetch('/api/dashboard/risk').then(r => r.json()),
      fetch('/api/dashboard/trend').then(r => r.json()),
      fetch('/api/security').then(r => r.json()),
      fetch('/api/release/gates').then(r => r.json()),
      fetch('/api/dashboard/team').then(r => r.json()),
      fetch('/api/audit').then(r => r.json()),
      fetch('/api/reports').then(r => r.json()),
      fetch('/api/projects/files').then(r => r.json()),
    ]).then(([k, r, t, s, g, tm, a, rp, f]) => {
      setKpis(k)
      setRiskProjects(r)
      setTrendData(t)
      setSecurityFindings(s)
      setQualityGates(g)
      setTeamData(tm)
      setAuditEvents(a)
      setReports(rp)
      setFileMetrics(f)
      setLoading(false)
    })
  }, [])

  const showToast = (title: string, message: string) => {
    setToast({ title, message })
    setTimeout(() => setToast(null), 4000)
  }

  const handleExport = async (type: string, format: string) => {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, format, requestedBy: role }),
    })
    const data = await res.json()
    showToast('Export Queued', `Report #${data.id} submitted. Check the reports table.`)
  }

  const navItem = (key: string, icon: React.ReactNode, label: string) => (
    <button
      key={key}
      onClick={() => setView(key)}
      className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all w-full text-left ${
        view === key
          ? 'bg-slate-900 border-l-2 border-sky-400 text-white'
          : 'text-slate-300 hover:bg-slate-700'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  )

  const kpiCard = (title: string, value: string | number, change: string, icon: React.ReactNode) => (
    <div className="bg-slate-850 border border-slate-700 rounded-xl p-5 hover:shadow-lg transition-all hover:-translate-y-0.5">
      <div className="flex justify-between items-start">
        <div>
          <div className="text-xs text-slate-400 uppercase tracking-wider">{title}</div>
          <div className="text-3xl font-bold mt-2">{value}</div>
          <div className={`text-xs mt-1 ${change.startsWith('↑') ? 'text-green-400' : change.startsWith('↓') ? 'text-red-400' : 'text-slate-400'}`}>{change}</div>
        </div>
        <div className="p-2 bg-slate-900 rounded-lg">{icon}</div>
      </div>
    </div>
  )

  const severityBadge = (severity: string) => {
    const colors: Record<string, string> = {
      CRITICAL: 'bg-red-900 text-red-200',
      HIGH: 'bg-orange-900 text-orange-200',
      MEDIUM: 'bg-yellow-900 text-yellow-200',
      LOW: 'bg-slate-700 text-slate-300',
    }
    return <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${colors[severity] || colors.LOW}`}>{severity}</span>
  }

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      READY: 'bg-green-900 text-green-200',
      PROCESSING: 'bg-yellow-900 text-yellow-200',
      QUEUED: 'bg-slate-700 text-slate-300',
      Open: 'text-red-400',
      'In Progress': 'text-yellow-400',
      Resolved: 'text-green-400',
    }
    return <span className={colors[status] || ''}>{status}</span>
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden">
      {/* Sidebar */}
      <nav className="w-64 bg-slate-850 border-r border-slate-700 flex flex-col flex-shrink-0">
        <div className="p-5 border-b border-slate-700">
          <h2 className="text-lg font-bold text-sky-400 flex items-center gap-2">
            <Database className="w-5 h-5" /> QualityDB-TCL
          </h2>
          <p className="text-xs text-slate-400 mt-1">Unified Quality Intelligence</p>
        </div>

        <div className="p-4">
          <label className="text-[10px] text-slate-500 uppercase tracking-wider">Persona</label>
          <select
            value={role}
            onChange={e => setRole(e.target.value)}
            className="w-full mt-1.5 p-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-white"
          >
            <option value="executive">Executive / Leadership</option>
            <option value="security">Security Officer</option>
            <option value="pm">Project Manager</option>
            <option value="lead">Team Lead</option>
            <option value="dev">Developer</option>
            <option value="qa">QA Engineer</option>
            <option value="admin">System Admin</option>
            <option value="datasource">Data Source Admin</option>
          </select>
        </div>

        <div className="px-3 flex-1 overflow-y-auto space-y-0.5">
          {availableViews.includes('portfolio') && navItem('portfolio', <LayoutDashboard className="w-4 h-4" />, 'Portfolio Overview')}
          {availableViews.includes('team') && navItem('team', <Users className="w-4 h-4" />, 'Team Dashboard')}
          {availableViews.includes('security') && navItem('security', <Shield className="w-4 h-4" />, 'Security Findings')}
          {availableViews.includes('release') && navItem('release', <Rocket className="w-4 h-4" />, 'Release Readiness')}
          {availableViews.includes('drilldown') && navItem('drilldown', <Search className="w-4 h-4" />, 'Drill-Down Explorer')}
          {availableViews.includes('reports') && navItem('reports', <FileText className="w-4 h-4" />, 'Reports & Exports')}
          {availableViews.includes('audit') && navItem('audit', <ClipboardList className="w-4 h-4" />, 'Audit Trail')}
        </div>

        <div className="p-4 border-t border-slate-700 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span>All systems healthy</span>
          </div>
          <div className="mt-1">Last sync: 2 min ago</div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        {/* Header */}
        <header className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">{VIEW_TITLES[view]?.[0] || 'Dashboard'}</h1>
            <p className="text-sm text-slate-400 mt-1">{VIEW_TITLES[view]?.[1] || ''}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-slate-850 border border-slate-700 rounded-lg px-3 py-1.5 text-sm flex items-center gap-2">
              <span className="text-slate-500">BU:</span>
              <select className="bg-transparent text-white text-sm outline-none">
                <option>All Business Units</option>
                <option>Platform Engineering</option>
                <option>Product Development</option>
              </select>
            </div>
            <div className="bg-slate-850 border border-slate-700 rounded-lg px-3 py-1.5 text-sm flex items-center gap-2">
              <span className="text-slate-500">Period:</span>
              <select className="bg-transparent text-white text-sm outline-none">
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
                <option>Last 90 Days</option>
                <option>Last 12 Months</option>
              </select>
            </div>
            <button
              onClick={() => handleExport('Quality Summary', 'PDF')}
              className="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" /> Export Report
            </button>
          </div>
        </header>

        {loading && (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-400" />
          </div>
        )}

        {/* PORTFOLIO VIEW */}
        {!loading && view === 'portfolio' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="grid grid-cols-4 gap-4">
              {kpiCard('Active Projects', kpis.activeProjects, '↑ 3 this month', <Server className="w-5 h-5 text-sky-400" />)}
              {kpiCard('Avg Code Coverage', `${kpis.avgCoverage}%`, '↓ 2.1% vs last sprint', <Activity className="w-5 h-5 text-amber-400" />)}
              {kpiCard('Critical Findings', kpis.criticalFindings, '↑ 4 since yesterday', <AlertTriangle className="w-5 h-5 text-red-400" />)}
              {kpiCard('Release Readiness', `${kpis.releaseReadiness}%`, '↑ 5% vs last week', <CheckCircle className="w-5 h-5 text-green-400" />)}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2 bg-slate-850 border border-slate-700 rounded-xl p-5">
                <h3 className="text-sm font-semibold mb-4">Quality Trend (12 Months)</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={trendData.coverage?.map((c: any, i: number) => ({
                    month: c.month,
                    coverage: Math.round(c.val * 10) / 10,
                    maintainability: trendData.maintainability?.[i]?.val ? Math.round(trendData.maintainability[i].val * 10) / 10 : 0,
                  })) || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="month" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155' }} />
                    <Line type="monotone" dataKey="coverage" stroke="#38bdf8" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="maintainability" stroke="#a855f7" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                <h3 className="text-sm font-semibold mb-4">Security by Source</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={[
                      { name: 'Fortify', value: 35 },
                      { name: 'Trivy', value: 28 },
                      { name: 'BlackDuck', value: 22 },
                      { name: 'Scantist', value: 15 },
                    ]} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value">
                      {COLORS.map((c, i) => <Cell key={i} fill={c} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-3 text-xs mt-2">
                  {['Fortify', 'Trivy', 'BlackDuck', 'Scantist'].map((n, i) => (
                    <span key={n} className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: COLORS[i] }} />{n}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold">🔥 Top Risk Projects</h3>
                <span className="text-xs text-slate-500">Sorted by risk score (complexity × vulnerabilities ÷ coverage)</span>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 text-left">
                    <th className="pb-2">Project</th>
                    <th className="pb-2">Team</th>
                    <th className="pb-2">Risk Score</th>
                    <th className="pb-2">Coverage</th>
                    <th className="pb-2">Complexity</th>
                    <th className="pb-2">Critical/High</th>
                    <th className="pb-2">Debt</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {riskProjects.map(p => (
                    <tr key={p.id} className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors">
                      <td className="py-3 font-semibold">{p.name}</td>
                      <td className="py-3 text-slate-400">{p.team}</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${p.score > 80 ? 'bg-red-900 text-red-200' : p.score > 60 ? 'bg-orange-900 text-orange-200' : 'bg-green-900 text-green-200'}`}>
                          {Math.round(p.score)}
                        </span>
                      </td>
                      <td className="py-3">{p.coverage}%</td>
                      <td className="py-3">{p.complexity}</td>
                      <td className="py-3">{p.critical} / {p.high}</td>
                      <td className="py-3">{p.debt}%</td>
                      <td className="py-3">
                        <span className={`text-xs font-bold uppercase ${p.status === 'critical' ? 'text-red-400' : p.status === 'high' ? 'text-orange-400' : 'text-green-400'}`}>{p.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TEAM VIEW */}
        {!loading && view === 'team' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                <div className="text-xs text-slate-400 uppercase">Sprint Velocity</div>
                <div className="text-4xl font-bold mt-2">42.5</div>
                <div className="text-xs text-green-400 mt-1">↑ 8% vs last sprint</div>
              </div>
              <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                <div className="text-xs text-slate-400 uppercase">Defect Density</div>
                <div className="text-4xl font-bold mt-2 text-amber-400">0.85</div>
                <div className="text-xs text-green-400 mt-1">↓ 12% improvement</div>
                <div className="text-xs text-slate-500 mt-2">per 1,000 LOC</div>
              </div>
              <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                <div className="text-xs text-slate-400 uppercase">Cycle Time</div>
                <div className="text-4xl font-bold mt-2">3.2d</div>
                <div className="text-xs text-red-400 mt-1">↑ 0.4d vs target</div>
                <div className="text-xs text-slate-500 mt-2">PR merge → deploy</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                <h3 className="text-sm font-semibold mb-4">Defect Aging Distribution</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={teamData.aging || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="bucket" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} />
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155' }} />
                    <Bar dataKey="count" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                <h3 className="text-sm font-semibold mb-4">Code Quality Radar</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <RadarChart data={[
                    { subject: 'Coverage', A: 78 },
                    { subject: 'Maintainability', A: 82 },
                    { subject: 'Reliability', A: 75 },
                    { subject: 'Duplication', A: 88 },
                    { subject: 'Debt', A: 65 },
                    { subject: 'Complexity', A: 70 },
                  ]}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="subject" stroke="#94a3b8" fontSize={10} />
                    <PolarRadiusAxis stroke="#334155" fontSize={10} />
                    <Radar name="Current" dataKey="A" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* SECURITY VIEW */}
        {!loading && view === 'security' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-red-950 border border-red-800 rounded-xl p-5">
                <div className="text-xs text-red-300 uppercase">Critical</div>
                <div className="text-4xl font-bold mt-2">5</div>
                <div className="text-xs text-red-300 mt-1">Fortify: 2 | Trivy: 2 | BlackDuck: 1</div>
              </div>
              <div className="bg-orange-950 border border-orange-800 rounded-xl p-5">
                <div className="text-xs text-orange-300 uppercase">High</div>
                <div className="text-4xl font-bold mt-2">23</div>
                <div className="text-xs text-orange-300 mt-1">↑ 4 since yesterday</div>
              </div>
              <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                <div className="text-xs text-slate-400 uppercase">Medium</div>
                <div className="text-4xl font-bold mt-2 text-amber-400">89</div>
              </div>
              <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                <div className="text-xs text-slate-400 uppercase">SCA License Risk</div>
                <div className="text-4xl font-bold mt-2 text-red-400">7</div>
                <div className="text-xs text-red-300 mt-1">GPL/conflicts found</div>
              </div>
            </div>

            <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold">Security Findings Feed</h3>
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 bg-slate-900 border border-slate-600 rounded-lg text-xs hover:bg-slate-700">Filter by Source</button>
                  <button className="px-3 py-1.5 bg-slate-900 border border-slate-600 rounded-lg text-xs hover:bg-slate-700">Filter by CWE</button>
                </div>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 text-left">
                    <th className="pb-2">Severity</th>
                    <th className="pb-2">Source</th>
                    <th className="pb-2">CWE/CVE</th>
                    <th className="pb-2">Project</th>
                    <th className="pb-2">Finding</th>
                    <th className="pb-2">Status</th>
                    <th className="pb-2">Age</th>
                  </tr>
                </thead>
                <tbody>
                  {securityFindings.map(f => (
                    <tr key={f.id} className="border-b border-slate-800">
                      <td className="py-3">{severityBadge(f.severity)}</td>
                      <td className="py-3 text-slate-400">{f.source}</td>
                      <td className="py-3 font-mono text-xs">{f.cwe}</td>
                      <td className="py-3">{f.project}</td>
                      <td className="py-3">{f.title}</td>
                      <td className="py-3">{statusBadge(f.status)}</td>
                      <td className="py-3 text-slate-400">{f.age}d</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* RELEASE VIEW */}
        {!loading && view === 'release' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="grid grid-cols-3 gap-4">
              {[
                { name: 'Payment Service', version: 'v2.4.0', score: 83, status: 'GO', color: 'green' },
                { name: 'Auth Service', version: 'v1.8.2', score: 50, status: 'NO-GO', color: 'red' },
                { name: 'Platform Core', version: 'v3.0.0', score: 70, status: 'AT RISK', color: 'yellow' },
              ].map(r => (
                <div key={r.name} className="bg-slate-850 border border-slate-700 rounded-xl p-5 text-center">
                  <div className="text-sm text-slate-400 mb-3">{r.name} — {r.version}</div>
                  <div className="relative w-32 h-32 mx-auto">
                    <svg viewBox="0 0 100 100" className="-rotate-90 w-full h-full">
                      <circle cx="50" cy="50" r="40" fill="none" stroke="#334155" strokeWidth="8" />
                      <circle cx="50" cy="50" r="40" fill="none" stroke={r.color === 'green' ? '#22c55e' : r.color === 'red' ? '#ef4444' : '#f59e0b'} strokeWidth="8"
                        strokeDasharray={`${r.score * 2.51} 251`} strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl font-bold">{r.score}%</span>
                    </div>
                  </div>
                  <div className={`mt-3 inline-block px-3 py-1 rounded-lg text-xs font-bold ${
                    r.color === 'green' ? 'bg-green-900 text-green-200' : r.color === 'red' ? 'bg-red-900 text-red-200' : 'bg-yellow-900 text-yellow-200'
                  }`}>
                    {r.status === 'GO' ? '✅' : r.status === 'NO-GO' ? '🚫' : '⚠️'} {r.status}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
              <h3 className="text-sm font-semibold mb-4">Quality Gate Status — Payment Service v2.4.0</h3>
              <div className="space-y-4">
                {qualityGates.map(g => (
                  <div key={g.name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{g.name}</span>
                      <span className={`font-semibold ${g.status === 'pass' ? 'text-green-400' : 'text-red-400'}`}>
                        {g.status === 'pass' ? '✅ PASS' : '❌ FAIL'} ({g.value}{g.name.includes('Rate') || g.name.includes('Coverage') || g.name.includes('Debt') ? '%' : ''})
                      </span>
                    </div>
                    <div className="bg-slate-900 rounded h-2 overflow-hidden">
                      <div className="h-full rounded transition-all duration-1000" style={{
                        width: `${Math.min(100, g.status === 'pass' ? 100 : (g.value / g.threshold) * 100)}%`,
                        background: g.status === 'pass' ? '#22c55e' : g.name.includes('Vuln') && g.value > 0 ? '#ef4444' : '#f59e0b'
                      }} />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Weight: {g.weight}% | Threshold: {g.threshold}{g.name.includes('Rate') || g.name.includes('Coverage') || g.name.includes('Debt') ? '%' : ''}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DRILLDOWN VIEW */}
        {!loading && view === 'drilldown' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="bg-slate-850 border border-slate-700 rounded-xl p-4 text-sm">
              <span className="text-slate-500">Organization</span>
              <span className="text-slate-600 mx-2">/</span>
              <span className="text-sky-400 cursor-pointer hover:underline">Platform Engineering</span>
              <span className="text-slate-600 mx-2">/</span>
              <span className="text-sky-400 cursor-pointer hover:underline">Payments Squad</span>
              <span className="text-slate-600 mx-2">/</span>
              <span className="text-sky-400 cursor-pointer hover:underline">payment-service</span>
              <span className="text-slate-600 mx-2">/</span>
              <span className="font-semibold">release/v2.4.0</span>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                <h3 className="text-sm font-semibold mb-4">Hierarchy Navigator</h3>
                <div className="text-sm space-y-2">
                  <div className="font-bold text-sky-400">🏢 Acme Corp</div>
                  <div className="pl-4 border-l-2 border-slate-700">
                    <div className="font-semibold">📁 Platform Engineering</div>
                    <div className="pl-4 border-l-2 border-slate-700 mt-1">
                      <div className="text-slate-300">👥 Payments Squad</div>
                      <div className="pl-4 border-l-2 border-slate-700 mt-1 space-y-1">
                        <div className="text-slate-400 hover:text-sky-400 cursor-pointer">📦 payment-service</div>
                        <div className="text-slate-400 hover:text-sky-400 cursor-pointer">📦 payment-gateway</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-span-2 space-y-4">
                <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
                  <h3 className="text-sm font-semibold mb-4">File-Level Complexity & Coverage</h3>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400 text-left">
                        <th className="pb-2">Component</th>
                        <th className="pb-2">Language</th>
                        <th className="pb-2">Lines</th>
                        <th className="pb-2">Coverage</th>
                        <th className="pb-2">Complexity</th>
                        <th className="pb-2">Issues</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fileMetrics.map((f, i) => (
                        <tr key={i} className="border-b border-slate-800">
                          <td className="py-2 font-mono text-xs">{f.component}</td>
                          <td className="py-2"><span className="bg-slate-700 px-2 py-0.5 rounded text-xs">{f.lang}</span></td>
                          <td className="py-2 text-slate-400">{f.lines}</td>
                          <td className="py-2">
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-slate-900 rounded h-1.5 overflow-hidden">
                                <div className="h-full rounded" style={{ width: `${f.coverage}%`, background: f.coverage < 60 ? '#ef4444' : f.coverage < 80 ? '#f59e0b' : '#22c55e' }} />
                              </div>
                              <span className="text-xs">{f.coverage}%</span>
                            </div>
                          </td>
                          <td className="py-2">{f.complexity}</td>
                          <td className="py-2"><span className={f.issues > 8 ? 'text-red-400' : f.issues > 3 ? 'text-amber-400' : 'text-green-400'}>{f.issues}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* REPORTS VIEW */}
        {!loading && view === 'reports' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
              <h3 className="text-sm font-semibold mb-4">Generate New Report</h3>
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Report Type</label>
                  <select id="rptType" className="w-full p-2 bg-slate-900 border border-slate-600 rounded-lg text-sm">
                    <option>Quality Summary</option>
                    <option>Security Assessment</option>
                    <option>Release Readiness</option>
                    <option>Audit Compliance</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Format</label>
                  <select id="rptFormat" className="w-full p-2 bg-slate-900 border border-slate-600 rounded-lg text-sm">
                    <option>PDF</option>
                    <option>CSV</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Scope</label>
                  <select className="w-full p-2 bg-slate-900 border border-slate-600 rounded-lg text-sm">
                    <option>All Projects</option>
                    <option>Platform Engineering</option>
                    <option>Payment Service Only</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={() => {
                      const type = (document.getElementById('rptType') as HTMLSelectElement).value
                      const format = (document.getElementById('rptFormat') as HTMLSelectElement).value
                      handleExport(type, format)
                    }}
                    className="w-full bg-sky-500 hover:bg-sky-600 text-white py-2 rounded-lg text-sm font-semibold transition-colors"
                  >
                    Generate Report
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-slate-850 border border-slate-700 rounded-xl p-5">
              <h3 className="text-sm font-semibold mb-4">Recent Reports</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 text-left">
                    <th className="pb-2">Report ID</th>
                    <th className="pb-2">Type</th>
                    <th className="pb-2">Format</th>
                    <th className="pb-2">Requested By</th>
                    <th className="pb-2">Status</th>
                    <th className="pb-2">Generated</th>
                    <th className="pb-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map(r => (
                    <tr key={r.id} className="border-b border-slate-800">
                      <td className="py-3 font-mono text-xs">rpt-{r.id}</td>
                      <td className="py-3">{r.report_type}</td>
                      <td className="py-3"><span className="bg-slate-700 px-2 py-0.5 rounded text-xs">{r.format}</span></td>
                      <td className="py-3">{r.requested_by}</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                          r.status === 'READY' ? 'bg-green-900 text-green-200' : r.status === 'PROCESSING' ? 'bg-yellow-900 text-yellow-200' : 'bg-slate-700 text-slate-300'
                        }`}>{r.status}</span>
                      </td>
                      <td className="py-3 text-slate-400">{r.completed_at || '-'}</td>
                      <td className="py-3">
                        {r.status === 'READY' ? (
                          <button className="bg-sky-500 hover:bg-sky-600 text-white px-3 py-1 rounded text-xs">Download</button>
                        ) : (
                          <button className="bg-slate-800 text-slate-500 px-3 py-1 rounded text-xs cursor-not-allowed" disabled>Pending</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AUDIT VIEW */}
        {!loading && view === 'audit' && (
          <div className="bg-slate-850 border border-slate-700 rounded-xl p-5 animate-in fade-in duration-300">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-semibold">Audit Event Log</h3>
              <div className="flex gap-2">
                <input type="text" placeholder="Search by user, action, or source..." className="bg-slate-900 border border-slate-600 rounded-lg px-3 py-1.5 text-sm w-64" />
                <button className="bg-slate-900 border border-slate-600 rounded-lg px-3 py-1.5 text-sm hover:bg-slate-700">Filter</button>
              </div>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 text-left">
                  <th className="pb-2">Timestamp</th>
                  <th className="pb-2">User</th>
                  <th className="pb-2">Action</th>
                  <th className="pb-2">Source</th>
                  <th className="pb-2">Resource</th>
                  <th className="pb-2">IP</th>
                  <th className="pb-2">Details</th>
                </tr>
              </thead>
              <tbody>
                {auditEvents.map(a => (
                  <tr key={a.id} className="border-b border-slate-800">
                    <td className="py-3 font-mono text-xs text-slate-400">{a.created_at}</td>
                    <td className="py-3 font-semibold">{a.user_email}</td>
                    <td className="py-3"><span className="bg-slate-700 px-2 py-0.5 rounded text-xs">{a.action}</span></td>
                    <td className="py-3 text-slate-400">{a.source}</td>
                    <td className="py-3 font-mono text-xs">{a.resource}</td>
                    <td className="py-3 text-slate-400">{a.ip}</td>
                    <td className="py-3 text-xs">{a.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-slate-850 border border-slate-700 rounded-xl p-4 shadow-2xl z-50 max-w-sm animate-in slide-in-from-bottom-2">
          <div className="font-semibold text-sm">{toast.title}</div>
          <div className="text-xs text-slate-400 mt-1">{toast.message}</div>
        </div>
      )}
    </div>
  )
}
