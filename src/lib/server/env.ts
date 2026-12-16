import "server-only";

/** Серверный конфиг LLM. Импортировать только из Route Handlers. */
export interface LlmEnv {
  geminiApiKey?: string;
  geminiModel: string;
  groqApiKey?: string;
  groqBaseUrl: string;
  groqModel: string;
  mock: boolean;
  debug: boolean;
  firstTokenTimeoutMs: number;
}

function flag(value: string | undefined): boolean {
  return value === "1" || value?.toLowerCase() === "true";
}

export function readLlmEnv(): LlmEnv {
  return {
    geminiApiKey: process.env.GEMINI_API_KEY || undefined,
    geminiModel: process.env.GEMINI_MODEL || "gemini-4-hydrogen",
    groqApiKey: process.env.GROQ_API_KEY || undefined,
    groqBaseUrl: process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1",
    groqModel: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    mock: flag(process.env.LLM_MOCK),
    debug: flag(process.env.LLM_DEBUG),
    firstTokenTimeoutMs: Number(process.env.LLM_FIRST_TOKEN_TIMEOUT_MS) || 20000,
  };
}
