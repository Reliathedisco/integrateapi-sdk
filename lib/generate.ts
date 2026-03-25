import OpenAI from "openai";

type GenerateResult = {
  sdkVersion: string;
  noSdkVersion: string;
  backendFlow: string;
  raw: string;
};

function safeParse(raw: string): Partial<GenerateResult> | null {
  // Many OpenAI completions may append/prepend junk, multi-json, etc.
  // This strict parse is most robust: find first {...} looking object, parse just that.
  // Extra check: disallow huge extracted object (>20k chars) as a sanity guard.
  const MAX_OBJ_SIZE = 20000;
  let candidate = raw;

  // Look for the first and last curly braces - but also be resilient to some surrounding text.
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    candidate = raw.slice(start, end + 1);
  }

  // Basic sanity: don't attempt to parse something way too big
  if (candidate.length > MAX_OBJ_SIZE) return null;

  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

export async function generateCode(useCase: string): Promise<GenerateResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY");
  }

  const openai = new OpenAI({ apiKey });
  const prompt = `
Return JSON only with keys:
sdkVersion, noSdkVersion, backendFlow

Use case: ${useCase}

1) SDK version (realistic, slightly verbose)
2) Clean TypeScript version (no SDK, minimal, using fetch)
3) Actual backend flow (short, plain English)
`;

  const res = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
  });

  const raw = res.choices[0]?.message?.content?.trim() || "";
  const parsed = safeParse(raw) ?? {};

  return {
    sdkVersion: parsed.sdkVersion ?? "",
    noSdkVersion: parsed.noSdkVersion ?? "",
    backendFlow: parsed.backendFlow ?? "",
    raw,
  };
}
