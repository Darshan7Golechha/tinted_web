import { PGlite } from "@electric-sql/pglite";
import fs from "fs";
import path from "path";

export interface TestUser {
  id: string;
  email: string;
  fullName: string;
  role: "buyer" | "seller" | "corporate" | "admin";
}

export class PGliteTestDb {
  private constructor(private readonly db: PGlite) {}

  /**
   * Create an isolated PGlite instance and run all 40 Supabase migration scripts.
   */
  static async create(): Promise<PGliteTestDb> {
    const db = new PGlite();

    // 1. Setup Supabase preamble environment
    await db.exec(`
      CREATE ROLE anon NOLOGIN;
      CREATE ROLE authenticated NOLOGIN;
      CREATE ROLE service_role NOLOGIN BYPASSRLS;
      CREATE ROLE dashboard_user NOLOGIN;

      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE SCHEMA IF NOT EXISTS storage;
      CREATE PUBLICATION supabase_realtime;

      CREATE TABLE IF NOT EXISTS auth.users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email TEXT UNIQUE,
        raw_app_meta_data JSONB DEFAULT '{}'::jsonb,
        raw_user_meta_data JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$ LANGUAGE sql STABLE;

      CREATE OR REPLACE FUNCTION auth.role() RETURNS text AS $$
        SELECT COALESCE(current_setting('request.jwt.claim.role', true), 'anon');
      $$ LANGUAGE sql STABLE;

      GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
      GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth TO anon, authenticated, service_role;

      CREATE TABLE IF NOT EXISTS storage.buckets (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        owner UUID,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        public BOOLEAN DEFAULT FALSE
      );

      CREATE TABLE IF NOT EXISTS storage.objects (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        bucket_id TEXT REFERENCES storage.buckets(id),
        name TEXT,
        owner UUID,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        metadata JSONB DEFAULT '{}'::jsonb
      );

      CREATE OR REPLACE FUNCTION uuid_generate_v4() RETURNS UUID AS $$
        SELECT gen_random_uuid();
      $$ LANGUAGE sql VOLATILE;
    `);

    // 2. Execute all 40 SQL migrations in order
    const dir = path.join(process.cwd(), "supabase", "migrations");
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

    for (const file of files) {
      let sql = fs.readFileSync(path.join(dir, file), "utf8");
      sql = sql.replace(/CREATE EXTENSION.*/gi, "-- skipped extension");
      await db.exec(sql);
    }

    return new PGliteTestDb(db);
  }

  /**
   * Seed a user into auth.users and public.profiles using service_role credentials.
   */
  async createUser(user: TestUser): Promise<TestUser> {
    await this.db.exec(`
      INSERT INTO auth.users (id, email, raw_user_meta_data)
      VALUES (
        '${user.id}'::uuid,
        '${user.email}',
        jsonb_build_object('full_name', '${user.fullName}', 'role', '${user.role}')
      )
      ON CONFLICT (id) DO NOTHING;
    `);

    await this.db.exec(`
      INSERT INTO public.profiles (id, email, full_name, role)
      VALUES ('${user.id}'::uuid, '${user.email}', '${user.fullName}', '${user.role}')
      ON CONFLICT (id) DO UPDATE SET role = '${user.role}', full_name = '${user.fullName}';
    `);

    return user;
  }

  /**
   * Execute a query or callback as a specific authenticated user.
   * If autoRollback is true (default for test execution), the transaction automatically rolls back
   * after callback completes, guaranteeing 100% test isolation with zero state leakage.
   */
  async runAsUser<T>(
    userId: string,
    dbRole: "authenticated" | "anon" | "service_role",
    callback: (db: PGlite) => Promise<T>,
    options: { autoRollback?: boolean } = { autoRollback: true }
  ): Promise<T> {
    await this.db.exec("BEGIN;");
    try {
      await this.db.exec(`SET LOCAL ROLE ${dbRole};`);
      await this.db.exec(`SELECT set_config('request.jwt.claim.sub', '${userId}', true);`);
      await this.db.exec(`SELECT set_config('request.jwt.claim.role', '${dbRole}', true);`);

      const result = await callback(this.db);
      if (options.autoRollback) {
        await this.db.exec("ROLLBACK;");
      } else {
        await this.db.exec("COMMIT;");
      }
      return result;
    } catch (err) {
      await this.db.exec("ROLLBACK;");
      throw err;
    }
  }

  get rawDb(): PGlite {
    return this.db;
  }
}
