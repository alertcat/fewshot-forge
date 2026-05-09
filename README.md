# FewShot Forge

> One Python call replaces 4 hours of senior-engineer few-shot authoring.

Built solo at the [AI Engineer Hackathon Singapore](https://aie-hackathon.vercel.app/) (2026-05-09).

- **Live demo**: https://fewshot-forge-web.vercel.app
- **Demo video**: _to add_

## What it does

Most teams shipping LLM-powered support today maintain a sparse `(question, terse answer)` FAQ. Used as few-shot examples, that corpus teaches the model to imitate terseness — and crucially, the absence of reasoning. New questions get curt, ungrounded answers.

The reflex fix is fine-tuning. It is slow, expensive, and locks the result to one model.

FewShot Forge takes a third path. It uses the [Adaption Labs](https://adaptionlabs.ai) `datasets.run` API with three recipes (`reasoning_traces`, `hallucination_mitigation`, `length='detailed'`) to rewrite the corpus itself. Each completion is replaced with a version that exposes the underlying reasoning chain and strips unsupported claims.

The adapted corpus is then plugged into **GPT-5.5** as few-shot. Because GPT-5.5 is a reasoning model, when its in-context examples demonstrate reasoning, it generalizes the pattern aggressively to questions outside the corpus.

Cost of adapting a 15-row corpus: **1 Adaption credit, 11 minutes wall time, $0.01, no GPU, no fine-tuning.**

## Why this is not just RAG or prompt engineering

- Inference IS few-shot prompting. The novelty is **automating the production of high-quality reasoning-rich few-shot examples** — work that frontier labs do internally with senior engineers and don't release.
- **Not RAG**: RAG retrieves at query time, query-driven. Adaption rewrites the corpus offline, query-agnostic. The two are orthogonal — top-k retrieval over the adapted corpus is the natural extension.
- **Not fine-tuning**: fine-tuning locks the value into one model snapshot. Adapted data is portable across models — same JSONL works as few-shot for GPT-5.5 today and as fine-tuning data for the next release.
- **Not just "make answers longer"**: Adaption returns 5 fields per row including a separate `reasoning_trace` (the model's chain-of-thought to produce each answer). `length=detailed` is a brand control; the substance is reasoning chains plus hallucination filtering.

## Repo layout

```
fewshot-forge/        Python pipeline + corpus + scripts
fewshot-forge-web/    Next.js + shadcn/ui demo (deployed to Vercel)
```

### `fewshot-forge/` highlights
- `data/raw_corpus.jsonl` — 15 hand-written terse Q&A pairs (the input)
- `data/adapted_corpus.jsonl` — Adaption Labs output (5 fields per row: `prompt`, `completion`, `enhanced_prompt`, `enhanced_completion`, `reasoning_trace`)
- `data/demos.json` — 4 pre-cached demo questions × raw + adapted GPT-5.5 responses
- `kickoff_adapt.py` — uploads raw corpus, estimates cost, kicks off the adaptation run
- `fetch_when_ready.py` — polls and downloads the adapted corpus
- `agent.py` — single GPT-5.5 chat client; only the corpus changes between calls
- `precache_demos.py` — pre-runs the 4 demo questions to populate `demos.json`
- `app.py` — earlier Streamlit prototype (superseded by `fewshot-forge-web`)
- `SUBMISSION.md`, `PITCH_BOOTH.md`, `PITCH.md` — hackathon docs

### `fewshot-forge-web/` highlights
- `app/page.tsx` — single-page demo UI (V0-generated, real DEMO_DATA inlined via `JSON.parse`)
- `app/api/ask/route.ts` — Next.js API route that streams real GPT-5.5 answers for free-text questions (server-side fetch from OpenAI, no CORS pain)
- 4 demo question buttons → cached responses with realistic 800ms / 5s first-token latency
- Free-text textarea → live `/api/ask` call with parallel raw + adapted streams
- Corpus inspector at the top: see what Adaption produced *before* seeing how GPT-5.5 uses it

## Reproduce locally

```bash
# 1. Run the Adaption Labs pipeline
cd fewshot-forge
pip install -r requirements.txt
export ADAPTION_API_KEY=pt_live_...
export OPENAI_API_KEY=sk-proj-...
python kickoff_adapt.py        # ~$0.01, ~11 minutes for 15 rows
python fetch_when_ready.py     # polls, downloads adapted corpus
python precache_demos.py       # runs 4 demo questions on both corpora

# 2. Run the web demo
cd ../fewshot-forge-web
# Replace REDACTED_OPENAI_KEY in app/api/ask/route.ts with your key,
# OR refactor to read from process.env.OPENAI_API_KEY.
npm install
npm run dev   # localhost:3000
```

## Stack

- [Adaption Labs](https://adaptionlabs.ai) Python SDK (`adaption==0.3.1`)
- [OpenAI](https://platform.openai.com) chat completions, `gpt-5.5` with `reasoning_effort='low'`, streaming
- Next.js 16 + TypeScript + Tailwind + shadcn/ui (UI scaffolded via the [V0 Platform API](https://v0.app/docs/api/platform))
- Hosted on Vercel

## Tracks targeted

- **Adaption Labs** (primary) — three recipes used in the live `datasets.run` call; the project demonstrates their thesis ("adapt the data, not the model") with a measurable downstream effect
- **OpenAI Best use of GPT-5.5** — GPT-5.5 is the inference model and the demo specifically shows GPT-5.5 generalizing the reasoning pattern from adapted few-shot

## Status of API keys in this repo

All keys in source files are replaced with `REDACTED_*` placeholders before push. Provide your own via env vars to reproduce.

## Credits

- Adaption Labs (Sara Hooker, Sudip Roy) for the data-adaptation thesis and a working SDK
- OpenAI for GPT-5.5 reasoning model
- V0 for generating the Next.js + shadcn UI from one prompt
- Sherry Jiang and the AI Engineer Hackathon Singapore organizing team
