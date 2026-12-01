import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseCustomRequestRepository } from "@/infrastructure/orders/supabase-custom-request-repository";
import { RespondToCustomRequest } from "@/application/orders/use-cases/RespondToCustomRequest";
import { ValidationError, ForbiddenError } from "@/domain/shared/errors";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: requestId } = await params;
  const correlationId = request.headers.get("X-Request-ID") || crypto.randomUUID();

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Please sign in to respond to custom requests." } },
        { status: 401, headers: { "X-Request-ID": correlationId } }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "seller") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Only sellers can respond to custom requests." } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    const { data: sellerProfile } = await supabase
      .from("seller_profiles")
      .select("is_verified, store_name")
      .eq("id", user.id)
      .single();

    const isVerified = sellerProfile?.is_verified || false;
    if (!isVerified) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Get verified to respond to custom requests." } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    // 1. Fetch custom request details to get buyer_id and title
    const { data: customReq, error: reqError } = await supabase
      .from("custom_order_requests")
      .select("id, buyer_id, title, responded_seller_ids")
      .eq("id", requestId)
      .single();

    if (reqError || !customReq) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Custom request not found." } },
        { status: 404, headers: { "X-Request-ID": correlationId } }
      );
    }

    const sellerId = user.id;
    const buyerId = customReq.buyer_id;
    const respondedSellers = customReq.responded_seller_ids || [];
    const alreadyResponded = respondedSellers.includes(sellerId);

    // 2. Mark response in database if first time
    if (!alreadyResponded) {
      const repository = new SupabaseCustomRequestRepository(supabase);
      const useCase = new RespondToCustomRequest(repository);
      await useCase.execute({
        requestId,
        sellerId,
        isSellerVerified: isVerified,
      });
    }

    // 3. Find or Create chat room between seller and buyer for this custom request
    const { data: sellerParticipants } = await supabase
      .from("chat_participants")
      .select("chat_id")
      .eq("user_id", sellerId);

    let existingChatId: string | null = null;

    if (sellerParticipants && sellerParticipants.length > 0) {
      const sellerChatIds = sellerParticipants.map((p) => p.chat_id);

      const { data: matchingChat } = await supabase
        .from("chats")
        .select("id")
        .in("id", sellerChatIds)
        .or(`context_id.eq.${requestId},custom_request_id.eq.${requestId}`)
        .maybeSingle();

      if (matchingChat) {
        existingChatId = matchingChat.id;
      }
    }

    let chatId = existingChatId;

    if (!chatId) {
      const newChatId = crypto.randomUUID();
      const { data: chatData, error: createError } = await supabase.rpc("create_chat_room", {
        p_chat_id: newChatId,
        p_chat_type: "contextual",
        p_context_id: requestId,
        p_participant_ids: [sellerId, buyerId],
      });

      if (createError) {
        console.error("[API Respond Custom Request] create_chat_room RPC Error:", createError.message);
        throw new Error(`Failed to initialize chat thread: ${createError.message}`);
      }

      chatId = newChatId;

      // Link custom_request_id column on chats table
      await supabase
        .from("chats")
        .update({ custom_request_id: requestId })
        .eq("id", chatId);

      // Post initial message into chat from seller to buyer
      const storeName = sellerProfile?.store_name || "Seller";
      const initialMessageContent = `Hi! I saw your request "${customReq.title}" and would love to work on this for you. Let's discuss details!`;

      await supabase.from("chat_messages").insert({
        chat_id: chatId,
        sender_id: sellerId,
        message_type: "text",
        content: initialMessageContent,
      });

      await supabase
        .from("chats")
        .update({
          last_message: initialMessageContent,
          last_message_at: new Date().toISOString(),
        })
        .eq("id", chatId);
    }

    return NextResponse.json(
      { success: true, chatId, alreadyResponded },
      { status: 200, headers: { "X-Request-ID": correlationId } }
    );
  } catch (error: any) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: error.message } },
        { status: 400, headers: { "X-Request-ID": correlationId } }
      );
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: error.message } },
        { status: 403, headers: { "X-Request-ID": correlationId } }
      );
    }

    console.error("[API Respond Custom Request POST] Error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message || "Failed to respond to custom request." } },
      { status: 500, headers: { "X-Request-ID": correlationId } }
    );
  }
}
