import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../supabase/database.types";
import { ChatRepository } from "@/domain/chat/repositories/chat-repository";
import { Chat, Message, ChatPreview, ChatContext } from "@/domain/chat/entities/chat";

export class SupabaseChatRepository implements ChatRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async createChat(
    id: string,
    chatType: "direct" | "contextual",
    contextId: string | null,
    participantIds: string[]
  ): Promise<Chat> {
    const { data, error } = await this.supabase
      .rpc("create_chat_room", {
        p_chat_id: id,
        p_chat_type: chatType,
        p_context_id: contextId,
        p_participant_ids: participantIds,
      })
      .single();

    if (error || !data) {
      throw new Error(`Failed to create chat: ${error?.message || "Unknown error"}`);
    }

    const chatData = data as Record<string, any>;

    return {
      id: chatData.id,
      chatType: chatData.chat_type as "direct" | "contextual",
      contextId: chatData.context_id,
      lastMessage: chatData.last_message,
      lastMessageAt: new Date(chatData.last_message_at),
      createdAt: new Date(chatData.created_at),
      updatedAt: new Date(chatData.updated_at),
    };
  }

  async getChatById(chatId: string): Promise<Chat | null> {
    const { data, error } = await this.supabase
      .from("chats")
      .select("*")
      .eq("id", chatId)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      chatType: data.chat_type,
      contextId: data.context_id,
      lastMessage: data.last_message,
      lastMessageAt: new Date(data.last_message_at),
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }

  async getInbox(
    userId: string,
    limit: number,
    cursor?: string
  ): Promise<{
    chats: ChatPreview[];
    hasMore: boolean;
    nextCursor?: string;
    totalUnread: number;
  }> {
    // 1. Get all chat IDs this user participates in
    const { data: partData, error: partErr } = await this.supabase
      .from("chat_participants")
      .select("chat_id, unread_count")
      .eq("user_id", userId);

    if (partErr || !partData) {
      return { chats: [], hasMore: false, totalUnread: 0 };
    }

    const chatIds = partData.map((row) => row.chat_id);
    if (chatIds.length === 0) {
      return { chats: [], hasMore: false, totalUnread: 0 };
    }

    // 2. Fetch the chats matching these IDs with cursor pagination
    let chatQuery = this.supabase
      .from("chats")
      .select("*")
      .in("id", chatIds);

    if (cursor) {
      chatQuery = chatQuery.lt("last_message_at", cursor);
    }

    const { data: chatsData, error: chatsErr } = await chatQuery
      .order("last_message_at", { ascending: false })
      .limit(limit + 1);

    if (chatsErr || !chatsData) {
      return { chats: [], hasMore: false, totalUnread: 0 };
    }

    const hasMore = chatsData.length > limit;
    const paginatedChats = chatsData.slice(0, limit);
    const nextCursor = hasMore ? paginatedChats[paginatedChats.length - 1].last_message_at : undefined;

    // 3. Resolve partners profile and construct chat previews
    const resultPreviews: ChatPreview[] = [];
    for (const chat of paginatedChats) {
      const userPart = partData.find((p) => p.chat_id === chat.id);
      const unreadCount = userPart ? userPart.unread_count : 0;

      // Find other participant user_id
      const { data: otherPart, error: opErr } = await this.supabase
        .from("chat_participants")
        .select("user_id")
        .eq("chat_id", chat.id)
        .neq("user_id", userId)
        .maybeSingle();

      if (opErr || !otherPart) continue;

      // Fetch other participant profile details
      const { data: profile, error: profErr } = await this.supabase
        .from("profiles")
        .select("id, full_name, avatar_url, role")
        .eq("id", otherPart.user_id)
        .maybeSingle();

      if (profErr || !profile) continue;

      let displayName = profile.full_name;
      if (profile.role === "seller") {
        const { data: sellerProfile } = await this.supabase
          .from("seller_profiles")
          .select("store_name")
          .eq("id", profile.id)
          .maybeSingle();
        if (sellerProfile?.store_name) {
          displayName = sellerProfile.store_name;
        }
      }

      resultPreviews.push({
        id: chat.id,
        chatType: chat.chat_type,
        contextId: chat.context_id,
        lastMessage: chat.last_message,
        lastMessageAt: new Date(chat.last_message_at),
        unreadCount,
        partner: {
          id: profile.id,
          fullName: displayName,
          avatarUrl: profile.avatar_url,
          role: profile.role,
        },
      });
    }

    // Calculate total unread aggregate count
    const totalUnread = partData.reduce((acc, row) => acc + (row.unread_count || 0), 0);

    return {
      chats: resultPreviews,
      hasMore,
      nextCursor,
      totalUnread,
    };
  }

  async sendMessage(
    chatId: string,
    senderId: string,
    messageType: Message["messageType"],
    content: string,
    fileUrl: string | null
  ): Promise<Message> {
    // 1. Insert message
    const { data: msgData, error: msgErr } = await this.supabase
      .from("chat_messages")
      .insert({
        chat_id: chatId,
        sender_id: senderId,
        message_type: messageType,
        content,
        file_url: fileUrl,
      })
      .select()
      .single();

    if (msgErr) {
      throw new Error(`Failed to insert chat message: ${msgErr.message}`);
    }

    // 2. Update chat last message indicators
    const { error: chatErr } = await this.supabase
      .from("chats")
      .update({
        last_message: content,
        last_message_at: new Date().toISOString(),
      })
      .eq("id", chatId);

    if (chatErr) {
      console.error(`Failed to update chats last message details: ${chatErr.message}`);
    }

    // 3. Atomically increment unread counts using RPC
    const { error: rpcErr } = await this.supabase.rpc("increment_chat_unread_count", {
      p_chat_id: chatId,
      p_sender_id: senderId,
    });

    if (rpcErr) {
      console.error(`Failed to increment unread counts via RPC: ${rpcErr.message}`);
    }

    return {
      id: msgData.id,
      chatId: msgData.chat_id,
      senderId: msgData.sender_id,
      messageType: msgData.message_type,
      content: msgData.content,
      fileUrl: msgData.file_url,
      isReadByRecipient: msgData.is_read_by_recipient,
      createdAt: new Date(msgData.created_at),
    };
  }

  async getChatHistory(
    chatId: string,
    limit: number,
    cursor?: string
  ): Promise<{
    messages: Message[];
    hasMore: boolean;
    nextCursor?: string;
  }> {
    let msgQuery = this.supabase
      .from("chat_messages")
      .select("*")
      .eq("chat_id", chatId);

    if (cursor) {
      msgQuery = msgQuery.lt("created_at", cursor);
    }

    const { data, error } = await msgQuery
      .order("created_at", { ascending: false })
      .limit(limit + 1);

    if (error || !data) {
      return { messages: [], hasMore: false };
    }

    const hasMore = data.length > limit;
    const paginatedMsgs = data.slice(0, limit);
    const nextCursor = hasMore ? paginatedMsgs[paginatedMsgs.length - 1].created_at : undefined;

    const messagesMapped = paginatedMsgs.map((row) => ({
      id: row.id,
      chatId: row.chat_id,
      senderId: row.sender_id,
      messageType: row.message_type,
      content: row.content,
      fileUrl: row.file_url,
      isReadByRecipient: row.is_read_by_recipient,
      createdAt: new Date(row.created_at),
    }));

    return {
      messages: messagesMapped,
      hasMore,
      nextCursor,
    };
  }

  async markAsRead(chatId: string, userId: string): Promise<void> {
    // 1. Reset current participant unread_count to 0
    await this.supabase
      .from("chat_participants")
      .update({ unread_count: 0 })
      .eq("chat_id", chatId)
      .eq("user_id", userId);

    // 2. Mark incoming messages as read
    await this.supabase
      .from("chat_messages")
      .update({ is_read_by_recipient: true })
      .eq("chat_id", chatId)
      .neq("sender_id", userId);
  }

  async isParticipant(chatId: string, userId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("chat_participants")
      .select("user_id")
      .eq("chat_id", chatId)
      .eq("user_id", userId)
      .maybeSingle();

    if (error || !data) return false;
    return true;
  }

  async resolveChatContext(contextId: string): Promise<ChatContext | null> {
    // Try custom_order_requests
    const { data: reqData } = await this.supabase
      .from("custom_order_requests")
      .select("*")
      .eq("id", contextId)
      .maybeSingle();

    if (reqData) {
      return {
        id: reqData.id,
        type: "custom_request",
        title: reqData.title,
        description: reqData.description,
        category: reqData.category,
        budgetMin: reqData.budget_min ? parseFloat(reqData.budget_min) : null,
        budgetMax: reqData.budget_max ? parseFloat(reqData.budget_max) : null,
        deadline: reqData.deadline ? new Date(reqData.deadline) : null,
        status: reqData.status || "open",
        createdAt: new Date(reqData.created_at),
      };
    }

    // Try bulk_requests
    const { data: bulkData } = await this.supabase
      .from("bulk_requests")
      .select("*, products(id, title, thumbnail_url)")
      .eq("id", contextId)
      .maybeSingle();

    if (bulkData) {
      return {
        id: bulkData.id,
        type: "bulk_request",
        title: bulkData.products?.title ? `Bulk Order Request: ${bulkData.products.title}` : "Bulk Order Request",
        quantity: bulkData.quantity,
        budgetPerUnit: bulkData.target_budget ? parseFloat(bulkData.target_budget) : null,
        status: bulkData.status,
        deadline: bulkData.required_delivery_date ? new Date(bulkData.required_delivery_date) : null,
        createdAt: new Date(bulkData.created_at),
        productId: bulkData.product_id,
        productTitle: bulkData.products?.title || "Product",
        productThumbnailUrl: bulkData.products?.thumbnail_url || null,
        customizationDetails: bulkData.customization_details,
        targetBudget: bulkData.target_budget ? parseFloat(bulkData.target_budget) : null,
        deliveryLocation: bulkData.delivery_location,
        additionalRequirements: bulkData.additional_requirements || null,
        requiredDeliveryDate: bulkData.required_delivery_date ? new Date(bulkData.required_delivery_date) : undefined,
      };
    }

    // Try orders
    const { data: orderData } = await this.supabase
      .from("orders")
      .select("*")
      .eq("id", contextId)
      .maybeSingle();

    if (orderData) {
      return {
        id: orderData.id,
        type: "order",
        totalPrice: parseFloat(orderData.total_price),
        status: orderData.status,
        createdAt: new Date(orderData.created_at),
      };
    }

    return null;
  }

  async findExistingChat(user1Id: string, user2Id: string): Promise<Chat | null> {
    const { data: user1Chats } = await this.supabase
      .from("chat_participants")
      .select("chat_id")
      .eq("user_id", user1Id);

    if (!user1Chats || user1Chats.length === 0) return null;

    const chatIds = user1Chats.map((c) => c.chat_id);

    const { data: commonChat } = await this.supabase
      .from("chat_participants")
      .select("chat_id")
      .eq("user_id", user2Id)
      .in("chat_id", chatIds)
      .limit(1)
      .maybeSingle();

    if (!commonChat) return null;

    return this.getChatById(commonChat.chat_id);
  }
}
