"""V0 follow-up: rename labels + add workflow badge + move corpus inspector to top."""
import time

import requests

KEY = "REDACTED_V0_KEY"
CHAT_ID = "eN1M3gD7Fpf"

message = """Two small UX changes to reframe the demo. Make BOTH. Do NOT touch anything else.

DO NOT modify:
- app/api/ask/route.ts (the live OpenAI streaming endpoint — leave it exactly as is)
- the streaming animation logic (cached vs live mode detection, the realistic latency timings, fast-forward, badges)
- the OpenAI key constant
- the theme/colors/fonts

# Change 1: Rename labels + add a workflow banner

The current labels "Raw corpus" / "Adapted by Adaption Labs" suggest a vague corpus-variant comparison. Reframe so judges see this is a WORKFLOW comparison, not a corpus-quality comparison.

LEFT card header — change the small uppercase pill label from "RAW CORPUS" to "HAND-WRITTEN FAQ", and add a tiny secondary line right below it (muted small text): "5-min team output · ~150 chars/answer".

RIGHT card header — change "ADAPTED BY ADAPTION LABS" to "HAND-WRITTEN FAQ + ADAPTION LABS", with secondary line: "11 min · $0.01 · ~9000 chars/answer".

Add a prominent BANNER directly under the page subtitle (above everything else). One-line monospace code chip in a soft slate background card. Content:

  client.datasets.run(corpus, recipes={reasoning_traces: true, hallucination_mitigation: true})

Above that line, in small bold uppercase text: "ONE PYTHON CALL TURNS THE LEFT CORPUS INTO THE RIGHT CORPUS". Below the code line, in tiny muted text: "11 minutes · 1 Adaption credit · $0.01 · zero GPU · zero fine-tuning · model-portable".

# Change 2: Move Corpus Inspector to the top

Currently "Inspect the corpora" sits at the bottom in a feels-collapsed area. Move the entire Corpus Inspector section to RIGHT BELOW the workflow banner from change 1, ABOVE the question selector and the side-by-side comparison.

In the inspector, by default show ONLY the first row of each tab (collapsed accordion items), with a clear "Show all 15" button to expand.

Add a one-sentence callout heading above the inspector, prominent but not loud: "Step 1: see what Adaption produced. Step 2: see how GPT-5.5 uses it."

The reframed demo flow becomes: workflow banner → corpus comparison (the artifact = the actual value prop) → inference comparison (the downstream effect on a frontier model).

Nothing else changes."""

print(f"message: {len(message)} chars")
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
except Exception as e:
    print(f"client error after {time.time()-t0:.1f}s: {type(e).__name__}: {e}")
