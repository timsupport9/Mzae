import fs from 'node:fs';
import path from 'node:path';

/**
 * ExpertHub 2.0 — Database Abstraction & Migration Layer
 *
 * Designed so the codebase ships with complete, parameterized SQL support
 * (PostgreSQL 15+ and SQLite 3) ready to bind to any SQL pool (`pg.Pool`,
 * `better-sqlite3`, or `@libsql/client`) without hardcoding secrets.
 */

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface SqlDriver {
  readonly dialect: 'postgres' | 'sqlite';
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  exec(sqlScript: string): Promise<void>;
  withTransaction<T>(fn: (tx: SqlDriver) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export class DatabaseService {
  constructor(private readonly driver: SqlDriver) {}

  get dialect() {
    return this.driver.dialect;
  }

  /**
   * Executes schema & idempotent seed scripts from `/database/`.
   */
  async migrateAndSeed(databaseDir = path.resolve(process.cwd(), 'database')): Promise<void> {
    const schemaFile = this.driver.dialect === 'postgres' ? 'schema.sql' : 'sqlite_schema.sql';
    const schemaPath = path.join(databaseDir, schemaFile);
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Missing schema file at ${schemaPath}`);
    }
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await this.driver.exec(schemaSql);

    if (this.driver.dialect === 'postgres') {
      const seedPath = path.join(databaseDir, 'seed.sql');
      if (fs.existsSync(seedPath)) {
        await this.driver.exec(fs.readFileSync(seedPath, 'utf8'));
      }
    }
  }

  async findUserByEmail(email: string) {
    const ph = this.driver.dialect === 'postgres' ? '$1' : '?';
    const res = await this.driver.query(
      `SELECT id, name, email, role, status, domain_category, specialization, hourly_rate, accommodations
       FROM users WHERE LOWER(email) = LOWER(${ph}) LIMIT 1`,
      [email]
    );
    return res.rows[0] || null;
  }

  async listExpertsByDomain(domain?: string, maxRate?: number) {
    const clauses = [`role = 'expert'`, `status = 'active'`];
    const params: unknown[] = [];

    if (domain && domain !== 'all') {
      params.push(domain);
      clauses.push(`LOWER(domain_category) = LOWER(${this.p(params.length)})`);
    }
    if (maxRate && maxRate > 0) {
      params.push(maxRate);
      clauses.push(`hourly_rate <= ${this.p(params.length)}`);
    }

    const res = await this.driver.query(
      `SELECT id, name, email, domain_category, specialization, hourly_rate, average_rating,
              instant_available, response_time_minutes, subfields, languages, decision_frameworks, credentials
       FROM users
       WHERE ${clauses.join(' AND ')}
       ORDER BY average_rating DESC, id ASC`,
      params
    );
    return res.rows;
  }

  async getStudyPlan(userId: number) {
    const res = await this.driver.query(
      `SELECT * FROM study_plans WHERE user_id = ${this.p(1)}`,
      [userId]
    );
    return res.rows[0] || null;
  }

  async logFocusMinutes(userId: number, minutes: number) {
    return this.driver.withTransaction(async (tx) => {
      await tx.query(
        `UPDATE study_plans SET focus_minutes_logged = focus_minutes_logged + ${this.p(1)} WHERE user_id = ${this.p(2)}`,
        [minutes, userId]
      );
      const xpGain = Math.max(10, Math.round(minutes / 2));
      await tx.query(
        `UPDATE user_xp SET xp = xp + ${this.p(1)}, last_active = CURRENT_TIMESTAMP WHERE user_id = ${this.p(2)}`,
        [xpGain, userId]
      );
      return { minutes, xpGain };
    });
  }

  async saveDecisionMatrix(
    consultationId: number,
    decisionQuestion: string,
    criteria: Array<{ name: string; weight: number }>,
    options: Array<{ name: string; scores: number[] }>
  ) {
    const cJson = JSON.stringify(criteria);
    const oJson = JSON.stringify(options);

    if (this.driver.dialect === 'postgres') {
      await this.driver.query(
        `INSERT INTO consultation_matrices (consultation_id, decision_question, criteria, options, updated_at)
         VALUES ($1, $2, $3::jsonb, $4::jsonb, NOW())
         ON CONFLICT (consultation_id)
         DO UPDATE SET decision_question = EXCLUDED.decision_question,
                       criteria = EXCLUDED.criteria,
                       options = EXCLUDED.options,
                       updated_at = NOW()`,
        [consultationId, decisionQuestion, cJson, oJson]
      );
    } else {
      await this.driver.query(
        `INSERT INTO consultation_matrices (consultation_id, decision_question, criteria, options, updated_at)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(consultation_id) DO UPDATE SET
           decision_question = excluded.decision_question,
           criteria = excluded.criteria,
           options = excluded.options,
           updated_at = datetime('now')`,
        [consultationId, decisionQuestion, cJson, oJson]
      );
    }
  }

  async listTrainingActivities(filters?: { institutionId?: number; sector?: string; trainingField?: string }) {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filters?.institutionId) {
      params.push(filters.institutionId);
      clauses.push(`institution_id = ${this.p(params.length)}`);
    }
    if (filters?.sector) {
      params.push(filters.sector);
      clauses.push(`sector = ${this.p(params.length)}`);
    }
    if (filters?.trainingField) {
      params.push(filters.trainingField);
      clauses.push(`training_field = ${this.p(params.length)}`);
    }
    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const res = await this.driver.query(
      `SELECT * FROM training_activities ${whereSql} ORDER BY scheduled_at DESC, id DESC`,
      params
    );
    return res.rows;
  }

  async logQualityAudit(input: {
    institutionId: number;
    standard: string;
    scope: string;
    inspector: string;
    score: number;
    defectsFound: number;
    severity: string;
    rootCause: string;
  }) {
    const capaStatus = input.defectsFound > 0 ? 'open' : 'verified';
    const res = await this.driver.query(
      `INSERT INTO quality_audits (institution_id, standard, scope, inspector, score, defects_found, severity, capa_status, root_cause)
       VALUES (${this.p(1)}, ${this.p(2)}, ${this.p(3)}, ${this.p(4)}, ${this.p(5)}, ${this.p(6)}, ${this.p(7)}, ${this.p(8)}, ${this.p(9)})`,
      [input.institutionId, input.standard, input.scope, input.inspector, input.score, input.defectsFound, input.severity, capaStatus, input.rootCause]
    );
    return res.rowCount;
  }

  async updateProductionGate(gateId: number, gateStatus: 'cleared' | 'hold_capa', signedOffBy: string) {
    const res = await this.driver.query(
      `UPDATE production_gates
       SET gate_status = ${this.p(1)},
           signed_off_by = ${this.p(2)},
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ${this.p(3)}`,
      [gateStatus, signedOffBy, gateId]
    );
    return res.rowCount;
  }

  private p(index: number): string {
    return this.driver.dialect === 'postgres' ? `$${index}` : '?';
  }
}

/**
 * Helper adapter wrapping any `pg.Pool`-compatible client (`{ query, connect, end }`)
 * using `process.env.DATABASE_URL`.
 */
export function createPgDriverAdapter(pool: {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: any[]; rowCount: number | null }>;
  connect: () => Promise<{ query: (sql: string, params?: unknown[]) => Promise<any>; release: () => void }>;
  end: () => Promise<void>;
}): SqlDriver {
  const driver: SqlDriver = {
    dialect: 'postgres',
    async query<T>(sql: string, params: unknown[] = []) {
      const res = await pool.query(sql, params);
      return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
    },
    async exec(sqlScript: string) {
      await pool.query(sqlScript);
    },
    async withTransaction<T>(fn: (tx: SqlDriver) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      const txDriver: SqlDriver = {
        dialect: 'postgres',
        async query<R>(sql: string, params: unknown[] = []) {
          const res = await client.query(sql, params);
          return { rows: res.rows as R[], rowCount: res.rowCount ?? res.rows.length };
        },
        async exec(sqlScript: string) {
          await client.query(sqlScript);
        },
        withTransaction: (inner) => inner(txDriver),
        close: async () => undefined,
      };
      try {
        await client.query('BEGIN');
        const out = await fn(txDriver);
        await client.query('COMMIT');
        return out;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
  return driver;
}
