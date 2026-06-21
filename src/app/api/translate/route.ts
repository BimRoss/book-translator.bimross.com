// Pass-through proxy to DeepL. The user's API key arrives in the request
// body (never persisted server-side) and is forwarded verbatim. Reason for a
// proxy at all: DeepL's API does not send CORS headers, so browser-direct
// fetch fails. We bridge it.

type Body = {
  provider: "deepl";
  plan: "free" | "pro";
  api_key: string;
  target_lang: string;
  source_lang?: string;
  texts: string[];
};

const ENDPOINTS = {
  free: "https://api-free.deepl.com/v2/translate",
  pro: "https://api.deepl.com/v2/translate",
};

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }

  if (body.provider !== "deepl") {
    return Response.json({ error: "only deepl provider supported in v0" }, { status: 400 });
  }
  if (!body.api_key || typeof body.api_key !== "string") {
    return Response.json({ error: "api_key required" }, { status: 400 });
  }
  if (!body.target_lang || typeof body.target_lang !== "string") {
    return Response.json({ error: "target_lang required" }, { status: 400 });
  }
  if (!Array.isArray(body.texts) || body.texts.length === 0) {
    return Response.json({ error: "texts required" }, { status: 400 });
  }

  const endpoint = ENDPOINTS[body.plan === "pro" ? "pro" : "free"];

  // DeepL accepts JSON since v2; preserve_formatting keeps whitespace/punctuation.
  const deeplRes = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `DeepL-Auth-Key ${body.api_key}`,
    },
    body: JSON.stringify({
      text: body.texts,
      target_lang: body.target_lang,
      source_lang: body.source_lang || undefined,
      preserve_formatting: true,
      tag_handling: "xml",
    }),
  });

  const raw = await deeplRes.text();
  if (!deeplRes.ok) {
    return Response.json(
      { error: `deepl ${deeplRes.status}`, body: raw },
      { status: deeplRes.status },
    );
  }
  let parsed: { translations?: { text: string }[] };
  try {
    parsed = JSON.parse(raw);
  } catch {
    return Response.json({ error: "deepl returned non-json", body: raw }, { status: 502 });
  }
  const translations = (parsed.translations ?? []).map((t) => t.text);
  return Response.json({ translations });
}
