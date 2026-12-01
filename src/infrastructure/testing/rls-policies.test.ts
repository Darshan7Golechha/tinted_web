import { describe, it, expect, beforeAll } from "vitest";
import { PGliteTestDb, TestUser } from "./pglite-test-db";

describe("Database RLS Policy Integration Tests", () => {
  let testDb: PGliteTestDb;

  const buyer1: TestUser = {
    id: "10000000-0000-4000-a000-000000000001",
    email: "buyer1@tinted.in",
    fullName: "Buyer One",
    role: "buyer",
  };

  const buyer2: TestUser = {
    id: "10000000-0000-4000-a000-000000000002",
    email: "buyer2@tinted.in",
    fullName: "Buyer Two",
    role: "buyer",
  };

  const seller1: TestUser = {
    id: "20000000-0000-4000-a000-000000000001",
    email: "seller1@tinted.in",
    fullName: "Seller One",
    role: "seller",
  };

  const seller2: TestUser = {
    id: "20000000-0000-4000-a000-000000000002",
    email: "seller2@tinted.in",
    fullName: "Seller Two",
    role: "seller",
  };

  const corporate1: TestUser = {
    id: "30000000-0000-4000-a000-000000000001",
    email: "corp1@tinted.in",
    fullName: "Corporate Buyer One",
    role: "corporate",
  };

  const corporate2: TestUser = {
    id: "30000000-0000-4000-a000-000000000002",
    email: "corp2@tinted.in",
    fullName: "Corporate Buyer Two",
    role: "corporate",
  };

  const admin1: TestUser = {
    id: "90000000-0000-4000-a000-000000000001",
    email: "admin1@tinted.in",
    fullName: "Admin One",
    role: "admin",
  };

  const order1Id = "40000000-0000-4000-a000-000000000001";
  const payment1Id = "50000000-0000-4000-a000-000000000001";
  const ledger1Id = "60000000-0000-4000-a000-000000000001";

  beforeAll(async () => {
    testDb = await PGliteTestDb.create();

    // Create users
    await testDb.createUser(buyer1);
    await testDb.createUser(buyer2);
    await testDb.createUser(seller1);
    await testDb.createUser(seller2);
    await testDb.createUser(corporate1);
    await testDb.createUser(corporate2);
    await testDb.createUser(admin1);

    // Seed test data via service_role with autoRollback: false (persisted for the test suite)
    await testDb.runAsUser(
      admin1.id,
      "service_role",
      async (db) => {
        // Seed Order 1 (Buyer 1 & Seller 1)
        await db.query(`
          INSERT INTO public.orders (id, buyer_id, seller_id, status, total_price, shipping_cost, gift_wrap_cost, platform_fee)
          VALUES ('${order1Id}'::uuid, '${buyer1.id}'::uuid, '${seller1.id}'::uuid, 'paid', 1000.00, 50.00, 0.00, 10.00);
        `);

        // Seed Payment 1 (Buyer 1)
        await db.query(`
          INSERT INTO public.payments (id, order_id, checkout_session_id, buyer_id, razorpay_order_id, amount_paise, status)
          VALUES ('${payment1Id}'::uuid, '${order1Id}'::uuid, gen_random_uuid(), '${buyer1.id}'::uuid, 'rzp_test_123', 105000, 'captured');
        `);

        // Seed Ledger Entry 1 (Seller 1)
        await db.query(`
          INSERT INTO public.ledger_entries (id, entry_type, order_id, payment_id, seller_id, buyer_id, amount_paise, description)
          VALUES ('${ledger1Id}'::uuid, 'seller_earning', '${order1Id}'::uuid, '${payment1Id}'::uuid, '${seller1.id}'::uuid, '${buyer1.id}'::uuid, 99000, 'Seller net earning');
        `);
      },
      { autoRollback: false }
    );
  }, 30000);

  describe("Table 1: ORDERS (Policy: auth.uid() = buyer_id OR auth.uid() = seller_id)", () => {
    it("should allow buyer to select their own order", async () => {
      await testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.orders WHERE id = '${order1Id}'::uuid;`);
        expect(res.rows.length).toBe(1);
      });
    });

    it("should allow seller to select order placed with them", async () => {
      await testDb.runAsUser(seller1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.orders WHERE id = '${order1Id}'::uuid;`);
        expect(res.rows.length).toBe(1);
      });
    });

    it("should block non-participant buyer from reading another buyer's order", async () => {
      await testDb.runAsUser(buyer2.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.orders WHERE id = '${order1Id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });

    it("should block non-participant seller from reading another seller's order", async () => {
      await testDb.runAsUser(seller2.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.orders WHERE id = '${order1Id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });

    it("should block corporate buyer from reading unrelated order", async () => {
      await testDb.runAsUser(corporate1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.orders WHERE id = '${order1Id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });

    it("INSERT TEST: should allow buyer to INSERT order with own buyer_id", async () => {
      const newOrderId = "40000000-0000-4000-a000-000000000002";
      await testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
        const res = await db.query(`
          INSERT INTO public.orders (id, buyer_id, seller_id, status, total_price)
          VALUES ('${newOrderId}'::uuid, '${buyer1.id}'::uuid, '${seller1.id}'::uuid, 'paid', 499.00)
          RETURNING *;
        `);
        expect(res.rows.length).toBe(1);
      });
    });

    it("INSERT TEST: should REJECT buyer INSERT when attempting to specify another user as buyer_id (WITH CHECK auth.uid() = buyer_id)", async () => {
      const forgedOrderId = "40000000-0000-4000-a000-000000000003";
      await expect(
        testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
          await db.query(`
            INSERT INTO public.orders (id, buyer_id, seller_id, status, total_price)
            VALUES ('${forgedOrderId}'::uuid, '${buyer2.id}'::uuid, '${seller1.id}'::uuid, 'paid', 499.00);
          `);
        })
      ).rejects.toThrow(/new row violates row-level security policy/i);
    });

    it("INSERT TEST: should REJECT buyer INSERT when specifying non-existent fabricated seller_id (Foreign Key Constraint)", async () => {
      const invalidSellerOrderId = "40000000-0000-4000-a000-000000000004";
      const fakeSellerId = "99999999-9999-4999-a999-999999999999";
      await expect(
        testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
          await db.query(`
            INSERT INTO public.orders (id, buyer_id, seller_id, status, total_price)
            VALUES ('${invalidSellerOrderId}'::uuid, '${buyer1.id}'::uuid, '${fakeSellerId}'::uuid, 'paid', 499.00);
          `);
        })
      ).rejects.toThrow(/foreign key constraint/i);
    });
  });

  describe("Table 2: PAYMENTS (Policy: buyer_id = auth.uid())", () => {
    it("should allow buyer to view their own payment", async () => {
      await testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.payments WHERE id = '${payment1Id}'::uuid;`);
        expect(res.rows.length).toBe(1);
      });
    });

    it("should block another buyer from viewing payment", async () => {
      await testDb.runAsUser(buyer2.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.payments WHERE id = '${payment1Id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });

    it("should block seller from viewing raw buyer payment table directly", async () => {
      await testDb.runAsUser(seller1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.payments WHERE id = '${payment1Id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });

    it("INSERT TEST: should allow buyer to INSERT payment record with own buyer_id", async () => {
      const newPaymentId = "50000000-0000-4000-a000-000000000002";
      await testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
        const res = await db.query(`
          INSERT INTO public.payments (id, checkout_session_id, buyer_id, razorpay_order_id, amount_paise, status)
          VALUES ('${newPaymentId}'::uuid, gen_random_uuid(), '${buyer1.id}'::uuid, 'rzp_test_456', 50000, 'created')
          RETURNING *;
        `);
        expect(res.rows.length).toBe(1);
      });
    });

    it("INSERT TEST: should REJECT buyer INSERT when specifying another user as buyer_id (WITH CHECK buyer_id = auth.uid())", async () => {
      const forgedPaymentId = "50000000-0000-4000-a000-000000000003";
      await expect(
        testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
          await db.query(`
            INSERT INTO public.payments (id, checkout_session_id, buyer_id, razorpay_order_id, amount_paise, status)
            VALUES ('${forgedPaymentId}'::uuid, gen_random_uuid(), '${buyer2.id}'::uuid, 'rzp_test_789', 50000, 'created');
          `);
        })
      ).rejects.toThrow(/new row violates row-level security policy/i);
    });
  });

  describe("Table 3: LEDGER_ENTRIES (Policy: Role Subquery EXISTS role = 'admin')", () => {
    it("POSITIVE TEST: should allow ADMIN user to read all ledger entries", async () => {
      await testDb.runAsUser(admin1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.ledger_entries WHERE id = '${ledger1Id}'::uuid;`);
        expect(res.rows.length).toBe(1);
      });
    });

    it("should block seller from reading payout ledger entries directly", async () => {
      await testDb.runAsUser(seller1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.ledger_entries WHERE id = '${ledger1Id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });

    it("should block buyer from reading ledger entries", async () => {
      await testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.ledger_entries WHERE id = '${ledger1Id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });

    it("should block corporate buyer from reading ledger entries", async () => {
      await testDb.runAsUser(corporate1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.ledger_entries WHERE id = '${ledger1Id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });
  });

  describe("Table 4: SELLER_PROFILES (Policy: Public SELECT, UPDATE USING auth.uid() = id)", () => {
    it("should allow seller to update their own seller profile", async () => {
      await testDb.runAsUser(seller1.id, "authenticated", async (db) => {
        const res = await db.query<any>(`
          UPDATE public.seller_profiles
          SET bio = 'New Artisan Bio'
          WHERE id = '${seller1.id}'::uuid
          RETURNING *;
        `);
        expect(res.rows.length).toBe(1);
        expect(res.rows[0].bio).toBe("New Artisan Bio");
      });
    });

    it("should block another seller from updating seller profile", async () => {
      await testDb.runAsUser(seller2.id, "authenticated", async (db) => {
        const res = await db.query<any>(`
          UPDATE public.seller_profiles
          SET bio = 'Hacked Bio'
          WHERE id = '${seller1.id}'::uuid
          RETURNING *;
        `);
        expect(res.rows.length).toBe(0);
      });
    });

    it("should block normal buyer from updating seller profile", async () => {
      await testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
        const res = await db.query<any>(`
          UPDATE public.seller_profiles
          SET bio = 'Hacked Bio'
          WHERE id = '${seller1.id}'::uuid
          RETURNING *;
        `);
        expect(res.rows.length).toBe(0);
      });
    });
  });

  describe("Table 5: CORPORATE_PROFILES (Policy: auth.uid() = id)", () => {
    it("should allow corporate buyer to view and update their own corporate profile", async () => {
      await testDb.runAsUser(corporate1.id, "authenticated", async (db) => {
        const selectRes = await db.query<any>(`SELECT * FROM public.corporate_profiles WHERE id = '${corporate1.id}'::uuid;`);
        expect(selectRes.rows.length).toBe(1);

        const updateRes = await db.query<any>(`
          UPDATE public.corporate_profiles
          SET company_name = 'Acme Corp Updated'
          WHERE id = '${corporate1.id}'::uuid
          RETURNING *;
        `);
        expect(updateRes.rows.length).toBe(1);
        expect(updateRes.rows[0].company_name).toBe("Acme Corp Updated");
      });
    });

    it("should block another corporate buyer from reading profile", async () => {
      await testDb.runAsUser(corporate2.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.corporate_profiles WHERE id = '${corporate1.id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });

    it("should block normal buyer from reading corporate profile", async () => {
      await testDb.runAsUser(buyer1.id, "authenticated", async (db) => {
        const res = await db.query(`SELECT * FROM public.corporate_profiles WHERE id = '${corporate1.id}'::uuid;`);
        expect(res.rows.length).toBe(0);
      });
    });
  });
});
