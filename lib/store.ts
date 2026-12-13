import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import postgres from "postgres";
import type { AnalysisRecord } from "./market";
import type { SalaryRecord } from "./salary";
import type { RoleFamily } from "./taxonomy.ts";

/**
 * Where anonymous contributions live.
 * - DATABASE_URL set (Neon, Supabase, any Postgres): production.
 * - otherwise a JSON file (UYUM_DATA_FILE, default .data/uyum.json): local development.
 * If neither works, contributions are switched off and the rest of the app keeps running.
 */
export interface Store {
  addAnalysis(r: AnalysisRecord): Promise<void>;
  analyses(role: RoleFamily): Promise<AnalysisRecord[]>;
  addSalary(r: SalaryRecord): Promise<void>;
  salaries(role: RoleFamily): Promise<SalaryRecord[]>;
}

class PgStore implements Store {
  private sql: postgres.Sql;
  private ready: Promise<unknown>;
  constructor(url: string) {
    this.sql = postgres(url, { max: 3, idle_timeout: 20 });
    this.ready = this.sql`
      CREATE TABLE IF NOT EXISTS analyses (
        id bigserial PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(),
        role_family text NOT NULL, level text NOT NULL, score int NOT NULL, reqs jsonb NOT NULL);
      CREATE TABLE IF NOT EXISTS salaries (
        id bigserial PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(),
        kind text NOT NULL, role_family text NOT NULL, years int NOT NULL, city text NOT NULL,
        net int NOT NULL, verified boolean NOT NULL, month text NOT NULL);
      CREATE INDEX IF NOT EXISTS analyses_role ON analyses(role_family);
      CREATE INDEX IF NOT EXISTS salaries_role ON salaries(role_family);`.simple();
  }
  async addAnalysis(r: AnalysisRecord) {
    await this.ready;
    await this.sql`INSERT INTO analyses (role_family, level, score, reqs) VALUES (${r.role_family}, ${r.level}, ${r.score}, ${this.sql.json(r.reqs)})`;
  }
  async analyses(role: RoleFamily) {
    await this.ready;
    return (await this.sql`SELECT role_family, level, score, reqs FROM analyses WHERE role_family = ${role} ORDER BY id DESC LIMIT 5000`) as unknown as AnalysisRecord[];
  }
  async addSalary(r: SalaryRecord) {
    await this.ready;
    await this.sql`INSERT INTO salaries (kind, role_family, years, city, net, verified, month)
      VALUES (${r.kind}, ${r.role_family}, ${r.years}, ${r.city}, ${r.net}, ${r.verified}, ${r.month})`;
  }
  async salaries(role: RoleFamily) {
    await this.ready;
    return (await this.sql`SELECT kind, role_family, years, city, net, verified, month FROM salaries WHERE role_family = ${role}`) as unknown as SalaryRecord[];
  }
}

type FileData = { analyses: AnalysisRecord[]; salaries: SalaryRecord[] };

class FileStore implements Store {
  constructor(private path: string) {}
  private read(): FileData {
    try {
      return JSON.parse(readFileSync(this.path, "utf8"));
    } catch {
      return { analyses: [], salaries: [] };
    }
  }
  private write(d: FileData) {
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, JSON.stringify(d));
  }
  async addAnalysis(r: AnalysisRecord) {
    const d = this.read();
    d.analyses.push(r);
    this.write(d);
  }
  async analyses(role: RoleFamily) {
    return this.read().analyses.filter((a) => a.role_family === role);
  }
  async addSalary(r: SalaryRecord) {
    const d = this.read();
    d.salaries.push(r);
    this.write(d);
  }
  async salaries(role: RoleFamily) {
    return this.read().salaries.filter((s) => s.role_family === role);
  }
}

let store: Store | null | undefined;

export function getStore(): Store | null {
  if (store !== undefined) return store;
  if (process.env.DATABASE_URL) store = new PgStore(process.env.DATABASE_URL);
  else if (process.env.NODE_ENV !== "production" || process.env.UYUM_DATA_FILE)
    store = new FileStore(process.env.UYUM_DATA_FILE || ".data/uyum.json");
  else store = null; // serverless without a database: nothing is kept
  return store;
}
