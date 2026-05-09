"""Quick status check on V0 chat with proper JSON handling."""
import json
import sys

import requests

KEY = "REDACTED_V0_KEY"
CHAT = "eN1M3gD7Fpf"

r = requests.get(
    f"https://api.v0.dev/v1/chats/{CHAT}",
    headers={"Authorization": f"Bearer {KEY}"},
    timeout=30,
)
d = r.json()
v = d.get("latestVersion") or {}
print(f"version: {v.get('id')}")
print(f"status:  {v.get('status')}")
demo = v.get("demoUrl", "")
if demo:
    host = demo.split("?")[0]
    print(f"clean URL: {host}")
files = v.get("files", [])
print(f"files attached to version: {len(files)}")
for f in files:
    print(f"  {f.get('name')}  ({len(f.get('content',''))} chars)")
print(f"\nshareable: {d.get('shareable')}, privacy: {d.get('privacy')}")
print(f"webUrl (chat editor): {d.get('webUrl')}")
print(f"messages so far: {len(d.get('messages',[]))}")
