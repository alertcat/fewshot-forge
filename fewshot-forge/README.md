# FewShot Forge

**Adaption Labs** rewrites your few-shot corpus with reasoning traces and hallucination mitigation.
**GPT-5.5** then uses that adapted corpus for in-context learning.
Same model, same prompt, same question — only the data changes, and quality jumps.

Built solo at the AI Engineer Hackathon Singapore (2026-05-09).

## Why this matters

Most teams shipping LLM-powered support bots maintain a sparse FAQ of `question → terse answer` pairs.
Models trained on that style mimic it, producing curt and ungrounded outputs at inference time.

The conventional fix is to fine-tune. That is expensive, slow, and tied to a specific model.

Adaption Labs offers a third path: **adapt the data, not the model**. Their `reasoning_traces` recipe
rewrites each completion to expose the underlying reasoning, and `hallucination_mitigation` drops
unsupported claims. The resulting dataset works as drop-in few-shot examples for any frontier model.

We use GPT-5.5 because it is itself a reasoning model — when its few-shot examples demonstrate
reasoning, GPT-5.5 generalizes the pattern aggressively to novel questions.

## Architecture

```
raw_corpus.jsonl ── upload ──► Adaption Labs (recipes: reasoning_traces, hallucination_mitigation)
                                       │
                                       ▼
                              adapted_corpus.jsonl
                                       │
                                       ▼
   user question ──► GPT-5.5 + few-shot (raw OR adapted) ──► answer
                              │
                              └── side-by-side comparison in the UI
```

## Run it

```bash
pip install -r requirements.txt
export ADAPTION_API_KEY=pt_live_...
export OPENAI_API_KEY=sk-proj-...

# 1. Upload corpus + start the adaptation (~11 min for 15 rows)
python kickoff_adapt.py

# 2. Background poller — downloads adapted_corpus.jsonl when ready
python fetch_when_ready.py &

# 3. Launch the demo UI
streamlit run app.py
```

## Files

- `data/raw_corpus.jsonl` — 15 hand-written AI-engineer support Q&A pairs (terse answers)
- `data/adapted_corpus.jsonl` — same 15 questions with Adaption-injected reasoning traces
- `data/evaluation.json` — Adaption's quality metrics on the adapted dataset
- `agent.py` — GPT-5.5 chat client with corpus-as-few-shot
- `app.py` — Streamlit side-by-side demo
- `kickoff_adapt.py` — one-shot script: upload → estimate → run
- `fetch_when_ready.py` — poll until done, download results

## Tracks targeted

- **Adaption Labs** — three of their recipes in core loop (reasoning_traces, hallucination_mitigation, brand controls)
- **OpenAI Best use of GPT-5.5** — inference uses GPT-5.5 explicitly to leverage its reasoning over adapted few-shot
