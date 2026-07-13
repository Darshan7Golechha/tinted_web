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

    switch (answers.budget) {
      case "Under ₹500":
        min_price = 0;
        max_price = 500;
        break;
      case "₹500–₹2000":
        min_price = 500;
        max_price = 2000;
        break;
      case "₹2000–₹5000":
        min_price = 2000;
        max_price = 5000;
        break;
      case "Above ₹5000":
        min_price = 5000;
        max_price = 100000;
        break;
    }

    const tags: string[] = [];
    if (answers.preference !== "Surprise Me") {
      tags.push(answers.preference.toLowerCase());
    }

    const occasion_tags = [answers.occasion.toLowerCase(), answers.recipient.toLowerCase()];

    const query: QuizSearchQuery = {
      occasion_tags,
      category: null,
      min_price,
      max_price,
      tags,
      sort_by: "newest",
    };

    return {
      search_query: query,
      explanation: `We're showing you ${answers.preference.toLowerCase()} gifts for ${answers.recipient.toLowerCase()} for the occasion of ${answers.occasion.toLowerCase()} matching your budget of ${answers.budget}`,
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
  "occasion_tags": string[], // lowercase tags describing occasion (e.g. birthday, wedding) or recipient type
  "category": string | null, // Must be exactly one of: "Apparel", "Jewelry", "Home Decor", "Bath & Beauty", "Toys & Games", "Art & Craft", or null if any category applies
  "min_price": number,       // minimum price limit matching user budget (e.g., 0, 500, 2000, 5000)
  "max_price": number,       // maximum price limit matching user budget (e.g., 500, 2000, 5000, 100000)
  "tags": string[],          // additional quality tags (e.g. "personalised", "eco-friendly", "handmade", "luxury")
  "sort_by": string,         // sort order matching one of: "trending", "rating", "newest"
  "explanation": string      // 1-sentence explanation shown to the user as "We're showing you [explanation]" (e.g. "handcrafted luxury jewelry under ₹5000")
}

Only return valid JSON matching the exact schema. Do not write any markdown codeblocks or wrapper formatting around the JSON payload.`;

    const userPrompt = `User Answers:
- Recipient: ${answers.recipient}
- Occasion: ${answers.occasion}
- Budget: ${answers.budget}
- Preference: ${answers.preference}`;

    try {
      // 2. Perform direct fetch with 10 seconds timeout limit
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

      // 3. Parse and validate schema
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
