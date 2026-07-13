import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/products/supabase-product-repository";
import { RunGiftQuiz } from "@/application/gift-quiz/use-cases/RunGiftQuiz";
import { QuizAnswers } from "@/domain/gift-quiz/entities/QuizAnswers";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Validate inputs
    const { recipient, occasion, budget, preference } = body as QuizAnswers;
    if (!recipient || !occasion || !budget || !preference) {
      return NextResponse.json(
        { error: "Missing required quiz answers. All 4 fields must be provided." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const repository = new SupabaseProductRepository(supabase);
    const useCase = new RunGiftQuiz(repository);

    const result = await useCase.execute({
      recipient,
      occasion,
      budget,
      preference,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("[API Quiz Run] Error running gift quiz:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process gift quiz" },
      { status: 500 }
    );
  }
}
