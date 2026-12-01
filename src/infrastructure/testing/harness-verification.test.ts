import { describe, it, expect, beforeAll } from "vitest";
import { PGliteTestDb } from "./pglite-test-db";

describe("PGlite Supabase Harness Verification", () => {
  let testDb: PGliteTestDb;

  const testUser = {
    id: "11111111-1111-4111-a111-111111111111",
    email: "buyer.harness@tinted.in",
    fullName: "Harness Buyer",
    role: "buyer" as const,
  };

  beforeAll(async () => {
    testDb = await PGliteTestDb.create();
    await testDb.createUser(testUser);
  }, 30000);

  it("should evaluate auth.uid() and auth.role() functions correctly inside SQL queries", async () => {
    await testDb.runAsUser(testUser.id, "authenticated", async (db) => {
      const res = await db.query<{ uid: string; role: string }>(
        "SELECT auth.uid() AS uid, auth.role() AS role;"
      );
      expect(res.rows[0].uid).toBe(testUser.id);
      expect(res.rows[0].role).toBe("authenticated");
    });
  });

  it("should enforce RLS policy filtering based on auth.uid() on public.profiles", async () => {
    const otherUser = {
      id: "22222222-2222-4222-a222-222222222222",
      email: "other.harness@tinted.in",
      fullName: "Other Buyer",
      role: "buyer" as const,
    };
    await testDb.createUser(otherUser);

    // Run as testUser updating profile
    await testDb.runAsUser(testUser.id, "authenticated", async (db) => {
      // User updating own profile succeeds
      const updateOwn = await db.query(
        `UPDATE public.profiles SET full_name = 'Updated Name' WHERE id = '${testUser.id}'::uuid RETURNING *;`
      );
      expect(updateOwn.rows.length).toBe(1);

      // User updating another user's profile affects 0 rows due to RLS USING (auth.uid() = id)
      const updateOther = await db.query(
        `UPDATE public.profiles SET full_name = 'Hacked Name' WHERE id = '${otherUser.id}'::uuid RETURNING *;`
      );
      expect(updateOther.rows.length).toBe(0);
    });
  });
});
