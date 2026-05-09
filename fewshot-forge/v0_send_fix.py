"""Send V0 a fix for the JSON.parse runtime error."""
import json
import time
from pathlib import Path

import requests

KEY = "REDACTED_V0_KEY"
CHAT_ID = "eN1M3gD7Fpf"
ROOT = Path(__file__).parent

page_real = (ROOT / "app_page_real.tsx").read_text(encoding="utf-8")
print(f"Fixed page.tsx: {len(page_real)} chars")

message = (
    "RUNTIME FIX. The current build throws `Bad escaped character in JSON at position 5410`. "
    "Root cause: my previous code wrapped the JSON in `String.raw\\`...\\``, but that template "
    "literal needs backticks escaped as \\\\` which JSON.parse then rejects as an invalid escape "
    "sequence. The data has 324 markdown code-fence backticks so it fires immediately.\n\n"
    "FIX: replace app/page.tsx with EXACTLY the code below. The new version embeds DEMO_DATA via "
    "`JSON.parse(\\\"...double-escaped...\\\")` (a regular JS string literal, no template literal). "
    "I've round-trip tested it locally — the JSON parses cleanly.\n\n"
    "Do NOT change ANY other code, layout, styling, component imports, or logic. Do not 'improve' "
    "the file. Just write the file as given.\n\n"
    "```tsx\n" + page_real + "\n```"
)
print(f"Message: {len(message)} chars")

print(f"\nPOST /v1/chats/{CHAT_ID}/messages ...", flush=True)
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
        clean = v["demoUrl"].split("?")[0]
        print(f"new demoUrl (clean): {clean}")
except Exception as e:
    print(f"client error after {time.time()-t0:.1f}s: {type(e).__name__}: {e}")
    print("(check via /v1/chats/{id} — the message likely landed server-side)")
