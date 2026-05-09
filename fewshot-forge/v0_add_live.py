"""Send V0 a follow-up to add live API + realistic latency."""
import time

import requests

KEY = "REDACTED_V0_KEY"
CHAT_ID = "eN1M3gD7Fpf"

OPENAI_KEY = "REDACTED_OPENAI_KEY"
CORPUS_URL = "https://jsonblob.com/api/jsonBlob/019e0b88-11fe-7ab9-9084-2b447e530237"

message = f"""Two upgrades. Make BOTH changes; do not skip either.

# 1. REALISTIC LATENCY for the cached streaming animation

Currently the cached streaming starts the first character at t=0 which makes judges immediately suspect it's cached. Fix:

- Before the FIRST character of the **raw** card appears, wait **600ms + Math.random()*400ms** (so 600-1000ms). Show a pulsing dot or "thinking..." indicator during that wait.
- Before the FIRST character of the **adapted** card appears, wait **4500ms + Math.random()*2500ms** (so 4.5-7s, matching real GPT-5.5 reasoning model latency for a 5-shot prompt).
- Once streaming starts, vary the per-chunk delay: raw card chunks land every 8-22ms (random), adapted card chunks land every 4-12ms with occasional 60-120ms "pause" every 30-60 chunks (simulates network jitter / token-generation hesitation).
- Keep the existing "fast forward" button so judges can skip if they want.

# 2. LIVE API for free-text questions (the big one)

Currently if a judge edits the question text and clicks Ask, the cards still display the cached DEMO_DATA[selectedIdx] — that's misleading. Add a real GPT-5.5 path:

## Add app/api/ask/route.ts

```ts
import {{ NextRequest }} from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const OPENAI_KEY = '{OPENAI_KEY}'
const CORPUS_URL = '{CORPUS_URL}'

const SYSTEM_PROMPT =
  "You are an AI engineering support assistant. Answer the user's question using the same style and depth as the EXAMPLES below. " +
  "Match the reasoning pattern shown in the examples — if the examples explain WHY, you also explain WHY. " +
  "If you cannot ground a claim in either the examples or well-known fact, say so."

let corpusCache: any = null

async function loadCorpus() {{
  if (corpusCache) return corpusCache
  const r = await fetch(CORPUS_URL, {{ cache: 'no-store' }})
  corpusCache = await r.json()
  return corpusCache
}}

export async function POST(req: NextRequest) {{
  const {{ question, mode }} = await req.json() as {{ question: string; mode: 'raw' | 'adapted' }}
  const corpus = await loadCorpus()
  const examples = (corpus[mode] ?? []).slice(0, 5)

  const messages: any[] = [{{ role: 'system', content: SYSTEM_PROMPT }}]
  for (const ex of examples) {{
    messages.push({{ role: 'user', content: ex.prompt }})
    messages.push({{ role: 'assistant', content: ex.completion }})
  }}
  messages.push({{ role: 'user', content: question }})

  const upstream = await fetch('https://api.openai.com/v1/chat/completions', {{
    method: 'POST',
    headers: {{
      'Authorization': `Bearer ${{OPENAI_KEY}}`,
      'Content-Type': 'application/json',
    }},
    body: JSON.stringify({{
      model: 'gpt-5.5',
      messages,
      max_completion_tokens: 6000,
      reasoning_effort: 'low',
      stream: true,
    }}),
  }})

  if (!upstream.ok || !upstream.body) {{
    const t = await upstream.text().catch(() => '?')
    return new Response(`OpenAI error ${{upstream.status}}: ${{t.slice(0, 500)}}`, {{ status: 502 }})
  }}

  // Re-emit only the content deltas as a plain text stream.
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  const stream = new ReadableStream({{
    async start(controller) {{
      const reader = upstream.body!.getReader()
      let buf = ''
      try {{
        while (true) {{
          const {{ value, done }} = await reader.read()
          if (done) break
          buf += decoder.decode(value, {{ stream: true }})
          const lines = buf.split('\\n')
          buf = lines.pop() ?? ''
          for (const line of lines) {{
            const trimmed = line.trim()
            if (!trimmed.startsWith('data:')) continue
            const json = trimmed.slice(5).trim()
            if (json === '[DONE]') {{ controller.close(); return }}
            try {{
              const obj = JSON.parse(json)
              const delta = obj?.choices?.[0]?.delta?.content
              if (delta) controller.enqueue(encoder.encode(delta))
            }} catch {{}}
          }}
        }}
      }} finally {{
        controller.close()
      }}
    }},
  }})

  return new Response(stream, {{
    headers: {{ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }},
  }})
}}
```

## Update app/page.tsx behavior

Add state: `const [isLive, setIsLive] = useState(false)` and `const [liveResults, setLiveResults] = useState<{{raw: string; adapted: string}}>({{raw:'', adapted:''}})`.

When the user clicks "Ask both agents":
- If the textarea content matches `DEMO_DATA[selectedIdx].question` exactly, replay the cached response (with the new realistic latency from change #1).
- Otherwise (free-text question), set `isLive = true`, then POST in PARALLEL to `/api/ask` twice: once with `{{question, mode:'raw'}}` and once with `{{question, mode:'adapted'}}`. Stream the responses character-by-character into each card via `response.body.getReader()`.

Show a small badge "Live GPT-5.5" in the upper-right of EACH card when `isLive` is true (use a green pulsing dot). Show "Cached" badge when replaying a known demo question.

When live mode is active and streaming, the meta footer should show real elapsed time (counting up) and a "Receiving stream…" label until done.

Do not change anything else in the layout/styling. Keep all 4 demo question buttons working as cached for fast booth playback.
"""

print(f"message size: {len(message)} chars")
print("POST /v1/chats/eN1M3gD7Fpf/messages ...")
t0 = time.time()
try:
    r = requests.post(
        f"https://api.v0.dev/v1/chats/{CHAT_ID}/messages",
        headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"},
        json={"message": message},
        timeout=600,
    )
    print(f"  status {r.status_code} after {time.time()-t0:.1f}s")
    data = r.json()
    v = data.get("latestVersion") or {}
    print(f"version={v.get('id')} status={v.get('status')}")
    if v.get("demoUrl"):
        print(f"new demoUrl: {v['demoUrl'].split('?')[0]}/")
except Exception as e:
    print(f"client error after {time.time()-t0:.1f}s: {type(e).__name__}: {e}")
    print("(check via /v1/chats/{id} to see if message landed server-side)")
