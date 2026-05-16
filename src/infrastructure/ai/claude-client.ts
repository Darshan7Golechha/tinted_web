import Anthropic from "@anthropic-ai/sdk";

/**
 * Singleton Claude API client wrapper.
 * All AI features go through this client.
 *
 * Rules (from .cursorrules section 11):
 * - Max 50 AI calls/min platform-wide
 * - 10 second timeout per call
 * - Every AI feature MUST have a non-AI fallback
 * - All calls logged with input, output, tokens, latency
 * - Input is always sanitized before sending
 * - Output JSON is always validated against expected schema
 */

let clientInstance: Anthropic | null = null;

function getClient(): Anthropic {
  if (!clientInstance) {
    clientInstance = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
      timeout: 10_000, // 10 second timeout
    });
  }
  return clientInstance;
}

export interface ClaudeCallOptions {
  systemPrompt: string;
  userMessage: string;
  maxTokens?: number;
  temperature?: number;
}

export interface ClaudeCallResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}

/**
 * Call Claude API with logging and error handling.
 * Returns null on failure — caller MUST implement fallback.
 */
export async function callClaude(options: ClaudeCallOptions): Promise<ClaudeCallResult | null> {
  const startTime = Date.now();

  try {
    const client = getClient();
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: options.maxTokens ?? 1024,
      temperature: options.temperature ?? 0,
      system: options.systemPrompt,
      messages: [{ role: "user", content: options.userMessage }],
    });

    const latencyMs = Date.now() - startTime;
    const content =
      response.content[0].type === "text" ? response.content[0].text : "";

    // Log AI call (production: use structured logger)
    console.info("[AI] Claude call", {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      latencyMs,
      model: "claude-sonnet-4-20250514",
    });

    return {
      content,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      latencyMs,
    };
  } catch (error) {
    const latencyMs = Date.now() - startTime;
    console.error("[AI] Claude call failed", { error, latencyMs });
    return null; // Caller must use fallback
  }
}

/**
 * Parse and validate JSON from Claude response.
 * Returns null if parsing fails — caller MUST use fallback.
 */
export function parseClaudeJSON<T>(content: string): T | null {
  try {
    // Strip any markdown code fences Claude might wrap around JSON
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleaned) as T;
  } catch {
    console.warn("[AI] Failed to parse Claude JSON response:", content.slice(0, 200));
    return null;
  }
}
