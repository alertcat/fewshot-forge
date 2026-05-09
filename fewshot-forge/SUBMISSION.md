# FewShot Forge — submission

## Tagline
One Python call replaces 4 hours of senior-engineer few-shot authoring. FewShot Forge demos the workflow, not just the output diff.

## Live demo
- **Hosted UI** (Next.js on Vercel, with live GPT-5.5 streaming, no auth required):
  https://fewshot-forge-web.vercel.app
  - 4 demo question buttons → cached responses (instant playback with realistic 800ms / 5s first-token latency)
  - Free-text questions → REAL `/api/ask` route streams from GPT-5.5 in both raw and adapted few-shot modes
- **V0 chat (public, shows the build process)**: https://v0.app/chat/eN1M3gD7Fpf
- **Source**: this repository

## Short description (under 200 chars)
Hand-written FAQ → one Adaption Labs call (11 min, $0.01) → reasoning-rich few-shot corpus → GPT-5.5 generalizes the reasoning pattern to new questions. The novelty is the workflow, not the output.

## Long description

Most teams shipping LLM-powered support today rely on sparse `(question, terse answer)` FAQ pairs.
Used as few-shot examples, those corpora teach the model to imitate terseness — and crucially, to imitate the absence of reasoning. New questions get curt, ungrounded answers.

The reflex fix is fine-tuning. It is slow, expensive, and locks the result to one model.

**FewShot Forge** takes a third path. It uses the **Adaption Labs** `datasets.run` API with three recipes (`reasoning_traces`, `hallucination_mitigation`, plus a `detailed` length brand control) to rewrite the corpus itself. Each completion is replaced with a version that exposes the underlying reasoning chain and strips unsupported claims.

The adapted corpus is then plugged into **GPT-5.5** as few-shot. Because GPT-5.5 is a reasoning model, when its in-context examples demonstrate reasoning, it generalizes the pattern to new questions outside the corpus. The side-by-side UI in the demo runs both pipelines on the same query simultaneously: same model, same system prompt, same question — only the data differs.

**Concrete numbers from the live demo:**
- Raw answer to "How do I evaluate GPT-5.5 vs GPT-4o?": 159 tokens, 6 seconds, 346 chars
- Adapted answer to the same question: 2,787 tokens, 50 seconds, 12,031 chars
- Cost of adapting the 15-row corpus: 1 Adaption credit, 11 minutes wall time, zero GPU, zero fine-tuning

This is "adapt the data, not the model" as a workflow. It is model-portable, compounds with prompt caching, and survives the next OpenAI model release unchanged.

## Why this is not just RAG or prompt engineering

- **Inference is** few-shot prompting. The novelty is **automating the production of high-quality reasoning-rich few-shot examples** — what frontier labs call "data optimization" and historically did manually with senior engineers.
- **Not RAG**: RAG retrieves at query time, based on query similarity. Adaption rewrites the corpus offline, query-agnostic.
- **Not fine-tuning**: fine-tuning locks the value into one model snapshot. Adapted data is portable across models; the same JSONL works as few-shot for GPT-5.5 today and as fine-tuning data for the next model release.
- **Not just "make answers longer"**: Adaption returns 5 fields per row including a separate `reasoning_trace` (the model's chain-of-thought to produce each answer). Length is a brand control; the substance is reasoning chains plus hallucination filtering.

## Tech stack
- **Adaption Labs** Python SDK (`adaption==0.3.1`) — recipes: `reasoning_traces`, `hallucination_mitigation`, `length='detailed'`
- **OpenAI** Python SDK — `gpt-5.5` chat completions with streaming
- **Next.js 14 + TypeScript + Tailwind + shadcn/ui** — UI generated via the **V0 Platform API** and hosted on Vercel
- Backend pre-computes responses so the live demo never depends on a flaky API at judging time

## Architecture

```
raw_corpus.jsonl (hand-written 15-row Q&A)
        │
        │ datasets.upload_file → datasets.run
        │ recipes: reasoning_traces, hallucination_mitigation
        │ brand_controls: length=detailed
        │
        ▼
Adaption Labs (1 credit, 11 minutes, no GPU)
        │
        ▼
adapted_corpus.jsonl (5 fields per row including reasoning_trace)
        │
        ▼
precache_demos.py → demos.json  (4 demo questions × raw + adapted)
        │
        ▼
V0 Platform API generated Next.js UI
        │
        ▼
Public Vercel-hosted demo URL ← judges open this
```

## Tracks
- **Adaption Labs** (primary)
- **OpenAI Best use of GPT-5.5**

## What I would build next
- Hybrid retrieval: top-k similarity selection over the adapted corpus instead of all-15 injection
- Live A/B with a held-out eval set + LLM-as-judge scoring on grounding, completeness, reasoning
- Convex backend logging every (question, raw_answer, adapted_answer, judgment) tuple for offline eval
- Browser extension that adapts corpora in-place for any RAG/few-shot workflow
