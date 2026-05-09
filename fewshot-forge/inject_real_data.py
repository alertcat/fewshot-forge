"""Inject real DEMO_DATA into V0-generated page.tsx."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
v0 = json.loads((ROOT / "v0_response.json").read_text(encoding="utf-8"))
files = {f["name"]: f["content"] for f in v0["latestVersion"]["files"]}
page = files["app/page.tsx"]
real_data = json.loads((ROOT / "data" / "demo_data_for_v0.json").read_text(encoding="utf-8"))

json_str = json.dumps(real_data, ensure_ascii=False)
# Embed JSON string as a regular JS string literal via double-encoding.
# json.dumps a JS-string is itself a valid JS string literal — no template-literal
# escape ambiguities (backticks, ${}, etc.).
js_string_literal = json.dumps(json_str, ensure_ascii=False)
new_decl = f"const DEMO_DATA: DemoEntry[] = JSON.parse({js_string_literal}) as DemoEntry[];"
print(f"New DEMO_DATA literal: {len(new_decl)} chars")

m = re.search(r"const DEMO_DATA: DemoEntry\[\] = \[", page)
if not m:
    raise SystemExit("DEMO_DATA declaration not found")
start = m.start()
i = m.end() - 1
depth = 0
end = None
in_str = None
while i < len(page):
    c = page[i]
    if in_str is not None:
        if c == "\\":
            i += 2
            continue
        if c == in_str:
            in_str = None
    elif c in ('"', "'", "`"):
        in_str = c
    elif c == "[":
        depth += 1
    elif c == "]":
        depth -= 1
        if depth == 0:
            end = i + 1
            break
    i += 1
if end is None:
    raise SystemExit("Could not find end of DEMO_DATA array")
if page[end] == ";":
    end += 1

new_page = page[:start] + new_decl + page[end:]
print(f"page.tsx: {len(page)} -> {len(new_page)} chars")
(ROOT / "app_page_real.tsx").write_text(new_page, encoding="utf-8")
print("Wrote app_page_real.tsx")
