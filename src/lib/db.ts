import Database from 'better-sqlite3'
import { join } from 'path'

const DB_PATH = process.env.DATABASE_URL || join(process.cwd(), 'qualitydb.sqlite')

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH)
    db.pragma('journal_mode = WAL')
    initSchema(db)
  }
  return db
}

function initSchema(db: Database.Database) {
  db.exec(`
    -- Hierarchy
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS business_units (
      id INTEGER PRIMARY KEY,
      org_id INTEGER REFERENCES organizations(id),
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY,
      bu_id INTEGER REFERENCES business_units(id),
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY,
      team_id INTEGER REFERENCES teams(id),
      name TEXT NOT NULL,
      language TEXT,
      lines_of_code INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS releases (
      id INTEGER PRIMARY KEY,
      project_id INTEGER REFERENCES projects(id),
      version TEXT NOT NULL,
      status TEXT DEFAULT 'active'
    );

    -- Metrics
    CREATE TABLE IF NOT EXISTS quality_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id),
      metric_name TEXT NOT NULL,
      value REAL,
      unit TEXT,
      source TEXT,
      ingested_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS security_findings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id),
      source TEXT NOT NULL,
      severity TEXT NOT NULL,
      cwe TEXT,
      title TEXT NOT NULL,
      status TEXT DEFAULT 'Open',
      discovered_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS defect_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id),
      severity TEXT,
      status TEXT,
      age_days INTEGER DEFAULT 0,
      reported_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS productivity_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER REFERENCES teams(id),
      metric_name TEXT NOT NULL,
      value REAL,
      period TEXT,
      recorded_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- RBAC & Config
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT,
      role TEXT NOT NULL DEFAULT 'dev'
    );
    CREATE TABLE IF NOT EXISTS quality_gate_thresholds (
      id INTEGER PRIMARY KEY,
      project_id INTEGER REFERENCES projects(id),
      metric_name TEXT NOT NULL,
      threshold_value REAL,
      weight INTEGER DEFAULT 10
    );
    CREATE TABLE IF NOT EXISTS report_metadata (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_type TEXT,
      format TEXT,
      status TEXT DEFAULT 'QUEUED',
      requested_by TEXT,
      s3_key TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS audit_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_email TEXT,
      action TEXT,
      source TEXT,
      resource TEXT,
      ip TEXT,
      detail TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `)
}
