import { describe, it, expect, beforeAll } from "vitest";
import { PGliteTestDb, TestUser } from "./pglite-test-db";

describe("RPC Atomic Rollback Integration Tests", () => {
  let testDb: PGliteTestDb;

  const buyer: TestUser = {
    id: "70000000-0000-4000-a000-000000000001",
    email: "rpcbuyer@tinted.in",
    fullName: "RPC Buyer",
    role: "buyer",
  };

  const seller: TestUser = {
    id: "70000000-0000-4000-a000-000000000002",
    email: "rpcseller@tinted.in",
    fullName: "RPC Seller",
    role: "seller",
  };

  beforeAll(async () => {
    testDb = await PGliteTestDb.create();
    await testDb.createUser(buyer);
    await testDb.createUser(seller);
  }, 30000);

  it("should successfully execute create_chat_room RPC and insert chat and participants atomically", async () => {
    const chatId = "71000000-0000-4000-a000-000000000001";

    await testDb.runAsUser(buyer.id, "authenticated", async (db) => {
      const res = await db.query<any>(
        `SELECT * FROM public.create_chat_room(
          '${chatId}'::uuid,
          'direct',
          NULL,
          ARRAY['${buyer.id}'::uuid, '${seller.id}'::uuid]
        );`
      );

      expect(res.rows.length).toBe(1);
      expect(res.rows[0].id).toBe(chatId);

      // Check chats table
      const chatsRes = await db.query(`SELECT * FROM public.chats WHERE id = '${chatId}'::uuid;`);
      expect(chatsRes.rows.length).toBe(1);

      // Check participants table
      const partRes = await db.query(`SELECT * FROM public.chat_participants WHERE chat_id = '${chatId}'::uuid;`);
      expect(partRes.rows.length).toBe(2);
    });
  });

  it("should cleanly rollback chats table row if create_chat_room RPC fails mid-transaction", async () => {
    const failedChatId = "71000000-0000-4000-a000-000000000002";
    const nonExistentUserId = "99999999-9999-4999-a999-999999999999";

    // Attempt calling create_chat_room with non-existent participant ID (violates chat_participants user_id foreign key)
    try {
      await testDb.runAsUser(buyer.id, "authenticated", async (db) => {
        await db.query(
          `SELECT * FROM public.create_chat_room(
            '${failedChatId}'::uuid,
            'direct',
            NULL,
            ARRAY['${buyer.id}'::uuid, '${nonExistentUserId}'::uuid]
          );`
        );
      });
      // Should not reach here
      expect.fail("Expected create_chat_room to throw exception due to foreign key violation");
    } catch (err: any) {
      expect(err.message).toMatch(/foreign key|violates/i);
    }

    // Verify rollback: chats table has NO partial row for failedChatId
    await testDb.runAsUser(buyer.id, "service_role", async (db) => {
      const chatCheck = await db.query(`SELECT * FROM public.chats WHERE id = '${failedChatId}'::uuid;`);
      expect(chatCheck.rows.length).toBe(0);

      const partCheck = await db.query(`SELECT * FROM public.chat_participants WHERE chat_id = '${failedChatId}'::uuid;`);
      expect(partCheck.rows.length).toBe(0);
    });
  });

  it("should enforce authorization check inside create_chat_room and roll back cleanly if unauthorized", async () => {
    const unauthChatId = "71000000-0000-4000-a000-000000000003";

    // Buyer attempts to create chat between Seller 1 and another user without being a participant
    try {
      await testDb.runAsUser(buyer.id, "authenticated", async (db) => {
        await db.query(
          `SELECT * FROM public.create_chat_room(
            '${unauthChatId}'::uuid,
            'direct',
            NULL,
            ARRAY['${seller.id}'::uuid]
          );`
        );
      });
      expect.fail("Expected create_chat_room to throw authorization exception");
    } catch (err: any) {
      expect(err.message).toMatch(/must be a participant/i);
    }

    // Confirm total rollback
    await testDb.runAsUser(buyer.id, "service_role", async (db) => {
      const check = await db.query(`SELECT * FROM public.chats WHERE id = '${unauthChatId}'::uuid;`);
      expect(check.rows.length).toBe(0);
    });
  });
});
