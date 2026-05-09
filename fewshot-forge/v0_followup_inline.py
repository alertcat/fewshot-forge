"""Retry V0 follow-up with real data inline. Pass replacement page.tsx directly."""
import json
import time
from pathlib import Path

import requests

KEY = "REDACTED_V0_KEY"
CHAT_ID = "eN1M3gD7Fpf"  # the original V0 chat with placeholder data
ROOT = Path(__file__).parent

page_real = (ROOT / "app_page_real.tsx").read_text(encoding="utf-8")
print(f"Replacement page.tsx is {len(page_real)} chars")

message = (
    "Replace app/page.tsx with EXACTLY this code (keep app/layout.tsx, "
    "app/globals.css, package.json untouched). The new file inlines real "
    "production DEMO_DATA via JSON.parse(String.raw`...`) so no escaping or layout changes needed.\n\n"
    "```tsx\n" + page_real + "\n```"
)
print(f"Total message: {len(message)} chars")

print(f"\nPOST /v1/chats/{CHAT_ID}/messages ...", flush=True)
t0 = time.time()
session = requests.Session()
session.headers.update({"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})

for attempt in range(3):
    try:
        r = session.post(
            f"https://api.v0.dev/v1/chats/{CHAT_ID}/messages",
            json={"message": message},
            timeout=600,
        )
        print(f"  attempt {attempt+1}: status={r.status_code} after {time.time()-t0:.1f}s")
        data = r.json()
        if r.status_code != 200:
            print("response:", json.dumps(data, indent=2)[:1000])
            continue
        break
    except Exception as e:
        print(f"  attempt {attempt+1} failed after {time.time()-t0:.1f}s: {type(e).__name__}: {e}")
        if attempt < 2:
            print("  retrying in 5s...")
            time.sleep(5)
            t0 = time.time()
        else:
            raise

# Extract demoUrl
v = data.get("latestVersion") or {}
print("\nNEW VERSION:", v.get("id"), "status:", v.get("status"))
print("NEW demoUrl:", v.get("demoUrl"))
(ROOT / "v0_response_v3.json").write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
print("Saved to v0_response_v3.json")
