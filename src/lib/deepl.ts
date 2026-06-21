"use client";

// Client-side wrapper that batches text and posts to our /api/translate proxy.
// The DeepL key sits in localStorage and is sent in each request body — the
// server never persists it, only forwards to DeepL.

const MAX_BATCH = 40;       // texts per request (DeepL hard cap is 50)
const MAX_BATCH_BYTES = 120_000; // stay well under DeepL's 128 KiB request limit

export type DeepLPlan = "free" | "pro";

export type DeepLConfig = {
  apiKey: string;
  plan: DeepLPlan;
  targetLang: string;        // e.g. "RU", "EN-US", "DE"
  sourceLang?: string;       // optional, DeepL auto-detects if absent
};

export async function translateBatch(
  texts: string[],
  cfg: DeepLConfig,
): Promise<string[]> {
  const out: string[] = new Array(texts.length).fill("");
  let i = 0;
  while (i < texts.length) {
    const chunk: string[] = [];
    const chunkIndices: number[] = [];
    let chunkBytes = 0;
    while (
      i < texts.length &&
      chunk.length < MAX_BATCH &&
      chunkBytes + byteLength(texts[i]) < MAX_BATCH_BYTES
    ) {
      chunk.push(texts[i]);
      chunkIndices.push(i);
      chunkBytes += byteLength(texts[i]);
      i++;
    }
    if (chunk.length === 0) {
      // Single string larger than the batch budget — send it alone.
      chunk.push(texts[i]);
      chunkIndices.push(i);
      i++;
    }

    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        provider: "deepl",
        plan: cfg.plan,
        api_key: cfg.apiKey,
        target_lang: cfg.targetLang,
        source_lang: cfg.sourceLang,
        texts: chunk,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`DeepL proxy ${res.status}: ${body || res.statusText}`);
    }
    const data = (await res.json()) as { translations: string[] };
    for (let k = 0; k < chunkIndices.length; k++) {
      out[chunkIndices[k]] = data.translations[k] ?? chunk[k];
    }
  }
  return out;
}

function byteLength(s: string): number {
  return new TextEncoder().encode(s).length;
}
