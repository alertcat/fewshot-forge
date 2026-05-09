"""Pull latest V0 files into local Next.js project + redeploy to Vercel."""
import json
import os
import subprocess
import sys

import requests

V0_KEY = "REDACTED_V0_KEY"
VERCEL_TOKEN = "REDACTED_VERCEL_TOKEN"
CHAT_ID = "eN1M3gD7Fpf"
WEB_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "fewshot-forge-web"))


def main() -> None:
    r = requests.get(
        f"https://api.v0.dev/v1/chats/{CHAT_ID}",
        headers={"Authorization": f"Bearer {V0_KEY}"},
        timeout=30,
    )
    chat = r.json()
    v_id = chat["latestVersion"]["id"]
    print(f"Latest V0 version: {v_id}")

    r = requests.get(
        f"https://api.v0.dev/v1/chats/{CHAT_ID}/versions/{v_id}",
        headers={"Authorization": f"Bearer {V0_KEY}"},
        timeout=30,
    )
    v = r.json()
    print(f"  status: {v['status']}, files: {len(v.get('files', []))}")
    if v["status"] != "completed":
        print("ERROR: latest version not completed")
        sys.exit(1)

    print(f"\nWriting files into {WEB_DIR} ...")
    for f in v["files"]:
        out = os.path.join(WEB_DIR, f["name"])
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, "w", encoding="utf-8") as fh:
            fh.write(f["content"])
        print(f"  {f['name']:30s}  {len(f['content'])} chars")

    print("\nDeploying to Vercel ...")
    cmd = [
        "vercel",
        "deploy",
        "--prod",
        "--token", VERCEL_TOKEN,
        "--yes",
        "--scope", "alertcat3-proj",
    ]
    proc = subprocess.run(cmd, cwd=WEB_DIR, capture_output=True, text=True, timeout=300)
    print("STDOUT (tail):")
    print("\n".join(proc.stdout.splitlines()[-20:]))
    print("STDERR (tail):")
    print("\n".join(proc.stderr.splitlines()[-15:]))
    print(f"\nexit code: {proc.returncode}")


if __name__ == "__main__":
    main()
