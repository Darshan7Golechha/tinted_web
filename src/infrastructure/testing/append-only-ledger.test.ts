import { describe, it, expect, beforeAll } from "vitest";
import { PGliteTestDb, TestUser } from "./pglite-test-db";

describe("Append-Only Ledger Database Integration Tests", () => {
  let testDb: PGliteTestDb;

  const seller: TestUser = {
    id: "80000000-0000-4000-a000-000000000001",
    email: "ledgerseller@tinted.in",
    fullName: "Ledger Seller",
    role: "seller",
  };

  const buyer: TestUser = {
    id: "80000000-0000-4000-a000-000000000002",
    email: "ledgerbuyer@tinted.in",
    fullName: "Ledger Buyer",
    role: "buyer",
  };

  const admin: TestUser = {
    id: "80000000-0000-4000-a000-000000000003",
    email: "ledgeradmin@tinted.in",
    fullName: "Ledger Admin",
    role: "admin",
  };

  const ledgerEntryId = "81000000-0000-4000-a000-000000000001";

  beforeAll(async () => {
    testDb = await PGliteTestDb.create();

    await testDb.createUser(seller);
    await testDb.createUser(buyer);
    await testDb.createUser(admin);

    // Seed ledger entry via service_role with autoRollback: false (persisted for the test suite)
    await testDb.runAsUser(
      admin.id,
      "service_role",
      async (db) => {
        await db.query(`
          INSERT INTO public.ledger_entries (id, entry_type, seller_id, buyer_id, amount_paise, description)
          VALUES ('${ledgerEntryId}'::uuid, 'seller_earning', '${seller.id}'::uuid, '${buyer.id}'::uuid, 50000, 'Original Earning');
        `);
      },
      { autoRollback: false }
    );
  }, 30000);

  it("should REJECT UPDATE on ledger_entries when executed as a seller with SQL permission denied error", async () => {
    await expect(
      testDb.runAsUser(seller.id, "authenticated", async (db) => {
        await db.query(`
          UPDATE public.ledger_entries
          SET amount_paise = 999999
          WHERE id = '${ledgerEntryId}'::uuid;
        `);
      })
    ).rejects.toThrow(/permission denied for table ledger_entries/i);
  });

  it("should REJECT DELETE on ledger_entries when executed as a seller with SQL permission denied error", async () => {
    await expect(
      testDb.runAsUser(seller.id, "authenticated", async (db) => {
        await db.query(`
          DELETE FROM public.ledger_entries
          WHERE id = '${ledgerEntryId}'::uuid;
        `);
      })
    ).rejects.toThrow(/permission denied for table ledger_entries/i);
  });

  it("should REJECT UPDATE on ledger_entries when executed as a buyer with SQL permission denied error", async () => {
    await expect(
      testDb.runAsUser(buyer.id, "authenticated", async (db) => {
        await db.query(`
          UPDATE public.ledger_entries
          SET description = 'Tampered'
          WHERE id = '${ledgerEntryId}'::uuid;
        `);
      })
    ).rejects.toThrow(/permission denied for table ledger_entries/i);
  });

  it("should REJECT DELETE on ledger_entries when executed as a buyer with SQL permission denied error", async () => {
    await expect(
      testDb.runAsUser(buyer.id, "authenticated", async (db) => {
        await db.query(`
          DELETE FROM public.ledger_entries
          WHERE id = '${ledgerEntryId}'::uuid;
        `);
      })
    ).rejects.toThrow(/permission denied for table ledger_entries/i);
  });

  it("EXPLICIT CHECK: should REJECT UPDATE on ledger_entries EVEN WHEN executed as an ADMIN with SQL permission denied error", async () => {
    await expect(
      testDb.runAsUser(admin.id, "authenticated", async (db) => {
        await db.query(`
          UPDATE public.ledger_entries
          SET amount_paise = 0
          WHERE id = '${ledgerEntryId}'::uuid;
        `);
      })
    ).rejects.toThrow(/permission denied for table ledger_entries/i);
  });

  it("EXPLICIT CHECK: should REJECT DELETE on ledger_entries EVEN WHEN executed as an ADMIN with SQL permission denied error", async () => {
    await expect(
      testDb.runAsUser(admin.id, "authenticated", async (db) => {
        await db.query(`
          DELETE FROM public.ledger_entries
          WHERE id = '${ledgerEntryId}'::uuid;
        `);
      })
    ).rejects.toThrow(/permission denied for table ledger_entries/i);
  });

  it("should confirm ledger entry original content remains unmodified", async () => {
    await testDb.runAsUser(admin.id, "authenticated", async (db) => {
      const res = await db.query<any>(`SELECT * FROM public.ledger_entries WHERE id = '${ledgerEntryId}'::uuid;`);
      expect(res.rows.length).toBe(1);
      expect(res.rows[0].amount_paise).toBe(50000);
      expect(res.rows[0].description).toBe("Original Earning");
    });
  });
});
