import { QuizAnswers } from "../entities/QuizAnswers";
import { QuizResult, QuizSearchQuery } from "../entities/QuizResult";

export class QuizInterpretationService {
  /**
   * Sanitizes input strings to strip HTML/scripts
   */
  private sanitizeInput(input: string): string {
    if (!input) return "";
    return input.replace(/<[^>]*>?/gm, "").trim();
  }

  /**
   * Maps answers statically when the Gemini API is down, fails, or times out.
   */
  private getFallbackMapping(answers: QuizAnswers): QuizResult {
    let min_price = 0;
    let max_price = 100000;

    const b = answers.budget || "";
    if (b.includes("500") && !b.includes("2000")) {
      min_price = 0;
      max_price = 500;
    } else if (b.includes("500") && b.includes("2000")) {
      min_price = 500;
      max_price = 2000;
    } else if (b.includes("2000") && b.includes("5000")) {
      min_price = 2000;
      max_price = 5000;
    } else if (b.includes("5000")) {
      min_price = 5000;
      max_price = 100000;
    }

    let category: string | null = null;
    const tags: string[] = [];

    const pref = (answers.preference || "").toLowerCase();
    if (pref.includes("personal")) {
      category = "Personalized Gifts";
      tags.push("Personalized Gifts");
    } else if (pref.includes("eco")) {
      category = "Eco-Friendly";
      tags.push("Eco-Friendly");
    } else if (pref.includes("hamper") || pref.includes("crate")) {
      category = "Hampers & Gift Boxes";
    } else if (pref.includes("decor") || pref.includes("living")) {
      category = "Home Decor";
    } else if (pref.includes("luxury")) {
      tags.push("Luxury / Premium");
    }

    const occasion_tags: string[] = [];
    const occ = (answers.occasion || "").toLowerCase();
    if (occ.includes("birth")) occasion_tags.push("Birthday Gifts");
    if (occ.includes("anniv")) occasion_tags.push("Anniversary Gifts");
    if (occ.includes("house")) occasion_tags.push("Housewarming");
    if (occ.includes("wed")) occasion_tags.push("Wedding & Bridal");
    if (occ.includes("fest") || occ.includes("diwali") || occ.includes("rakhi")) occasion_tags.push("Festive / Rakhi");
    if (occ.includes("corp")) occasion_tags.push("Corporate Gifting");

    const query: QuizSearchQuery = {
      occasion_tags,
      category,
      min_price,
      max_price,
      tags,
      sort_by: "newest",
    };

    return {
      search_query: query,
      explanation: `${category ? category.toLowerCase() : "handcrafted"} gifts for your ${answers.recipient || "loved one"} for ${answers.occasion || "this special occasion"} within ${answers.budget || "your budget"}`,
    };
  }

  /**
   * Interprets quiz answers using Google Gemini API or falls back to static mappings
   */
  async interpretAnswers(rawAnswers: QuizAnswers): Promise<QuizResult> {
    // 1. Input Sanitization
    const answers: QuizAnswers = {
      recipient: this.sanitizeInput(rawAnswers.recipient),
      occasion: this.sanitizeInput(rawAnswers.occasion),
      budget: this.sanitizeInput(rawAnswers.budget),
      preference: this.sanitizeInput(rawAnswers.preference),
    };

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.warn("[GiftQuiz] GEMINI_API_KEY is not defined, using fallback mapping.");
      return this.getFallbackMapping(answers);
    }

    const systemPrompt = `You are Tinted's gift recommendation engine. Given a user's answers to 4 quiz questions, return a JSON search query object with these fields:
{
  "occasion_tags": string[], // tags from: "Birthday Gifts", "Anniversary Gifts", "Housewarming", "Wedding & Bridal", "Festive / Rakhi", "Corporate Gifting", "Under ₹500", "Eco-Friendly", "Personalized Gifts", "Luxury / Premium"
  "category": string | null, // Must be exactly one of: "Hampers & Gift Boxes", "Personalized Gifts", "Home Decor", "Ceramics & Pottery", "Textiles & Fabric", "Handmade Jewelry", "Eco-Friendly", "Candles & Fragrance", "Corporate Gifting", "Stationery & Paper", or null if any category applies
  "min_price": number,       // minimum price limit matching user budget (e.g., 0, 500, 2000, 5000)
  "max_price": number,       // maximum price limit matching user budget (e.g., 500, 2000, 5000, 100000)
  "tags": string[],          // quality tags
  "sort_by": string,         // sort order: "newest" or "relevance"
  "explanation": string      // short explanation of curated selection
}

Only return valid JSON matching the exact schema. Do not write markdown blocks.`;

    const userPrompt = `User Answers:
- Recipient: ${answers.recipient}
- Occasion: ${answers.occasion}
- Budget: ${answers.budget}
- Preference: ${answers.preference}`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.0,
            },
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Gemini API returned status ${response.status}`);
      }

      const data = await response.json();
      const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!responseText) {
        throw new Error("Empty response received from Gemini API");
      }

      const cleaned = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      const parsed = JSON.parse(cleaned);

      if (
        parsed &&
        Array.isArray(parsed.occasion_tags) &&
        (typeof parsed.category === "string" || parsed.category === null) &&
        typeof parsed.min_price === "number" &&
        typeof parsed.max_price === "number" &&
        Array.isArray(parsed.tags) &&
        typeof parsed.sort_by === "string" &&
        typeof parsed.explanation === "string"
      ) {
        return {
          search_query: {
            occasion_tags: parsed.occasion_tags,
            category: parsed.category,
            min_price: parsed.min_price,
            max_price: parsed.max_price,
            tags: parsed.tags,
            sort_by: parsed.sort_by,
          },
          explanation: parsed.explanation,
        };
      }

      throw new Error("Invalid output JSON schema returned from Gemini");
    } catch (error) {
      console.error("[GiftQuiz] Gemini API call failed or timed out, running fallback:", error);
      return this.getFallbackMapping(answers);
    }
  }
}
