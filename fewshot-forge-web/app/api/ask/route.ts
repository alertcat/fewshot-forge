import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OPENAI_KEY =
  "REDACTED_OPENAI_KEY";
const CORPUS_URL =
  "https://jsonblob.com/api/jsonBlob/019e0b88-11fe-7ab9-9084-2b447e530237";

const SYSTEM_PROMPT =
  "You are an AI engineering support assistant. Answer the user's question using the same style and depth as the EXAMPLES below. " +
  "Match the reasoning pattern shown in the examples — if the examples explain WHY, you also explain WHY. " +
  "If you cannot ground a claim in either the examples or well-known fact, say so.";

let corpusCache: any = null;

async function loadCorpus() {
  if (corpusCache) return corpusCache;
  const r = await fetch(CORPUS_URL, { cache: "no-store" });
  corpusCache = await r.json();
  return corpusCache;
}

export async function POST(req: NextRequest) {
  const { question, mode } = (await req.json()) as {
    question: string;
    mode: "raw" | "adapted";
  };
  const corpus = await loadCorpus();
  const examples = (corpus[mode] ?? []).slice(0, 5);

  const messages: any[] = [{ role: "system", content: SYSTEM_PROMPT }];
  for (const ex of examples) {
    messages.push({ role: "user", content: ex.prompt });
    messages.push({ role: "assistant", content: ex.completion });
  }
  messages.push({ role: "user", content: question });

  const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENAI_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-5.5",
      messages,
      max_completion_tokens: 6000,
      reasoning_effort: "low",
      stream: true,
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const t = await upstream.text().catch(() => "?");
    return new Response(`OpenAI error ${upstream.status}: ${t.slice(0, 500)}`, {
      status: 502,
    });
  }

  // Re-emit only the content deltas as a plain text stream.
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body!.getReader();
      let buf = "";
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const json = trimmed.slice(5).trim();
            if (json === "[DONE]") {
              controller.close();
              return;
            }
            try {
              const obj = JSON.parse(json);
              const delta = obj?.choices?.[0]?.delta?.content;
              if (delta) controller.enqueue(encoder.encode(delta));
            } catch {}
          }
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
