"""Init a NEW V0 chat with our edited files (page.tsx already has real DEMO_DATA inlined)."""
import json
import time
from pathlib import Path

import requests

KEY = "REDACTED_V0_KEY"
ROOT = Path(__file__).parent
v0 = json.loads((ROOT / "v0_response.json").read_text(encoding="utf-8"))
files_in = {f["name"]: f["content"] for f in v0["latestVersion"]["files"]}
page = (ROOT / "app_page_real.tsx").read_text(encoding="utf-8")

files = [
    {"name": "app/page.tsx", "content": page},
    {"name": "app/layout.tsx", "content": files_in["app/layout.tsx"]},
    {"name": "app/globals.css", "content": files_in["app/globals.css"]},
    {"name": "package.json", "content": files_in["package.json"]},
]
total = sum(len(f["content"]) for f in files)
print(f"Total files payload: {total} chars across {len(files)} files")

print("POST /v1/chats with type=files ...")
t0 = time.time()
r = requests.post(
    "https://api.v0.dev/v1/chats",
    headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"},
    json={
        "type": "files",
        "files": files,
        "message": "Use these files as the starting point. The DEMO_DATA constant in app/page.tsx already contains real production data from a hackathon project — do not modify it. Just build and host the project.",
    },
    timeout=400,
)
print(f"  done in {time.time()-t0:.1f}s, status={r.status_code}")
data = r.json()
print("chat id:", data.get("id"))
print("webUrl:", data.get("webUrl"))
v = data.get("latestVersion", {})
print("VERSION:", v.get("id"), "status:", v.get("status"))
demo_url = v.get("demoUrl")
print("demoUrl:", demo_url)
(ROOT / "v0_response_v2.json").write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
print("\nSaved to v0_response_v2.json")
