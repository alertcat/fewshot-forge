# FewShot Forge — Pitch reference

## 30-second booth pitch (for prelim judging)

> Hi. AI engineers ship support bots backed by sparse Q-and-terse-A FAQs.
> Their bots inherit that style — curt, ungrounded, easy to hallucinate when the FAQ
> doesn't exactly match the question.
>
> The conventional fix is fine-tuning. Slow, expensive, model-locked.
>
> I let **Adaption Labs** rewrite the FAQ instead — `reasoning_traces=True` and
> `hallucination_mitigation=True`. They returned a corpus where every completion has
> a full chain-of-thought.
>
> Then I plug it into **GPT-5.5** as few-shot. Same model, same prompt, same question —
> only the data changed.
>
> [Type one of the demo questions. Show side-by-side. Raw answer ~50 tokens, adapted
> answer 600+ tokens with explicit reasoning, no unsupported claims.]
>
> Adapt the **data**, not the model.

## Speak-aloud talking points (in order)

1. "Same GPT-5.5 model, same system prompt, same question — only the few-shot corpus differs."
2. "I uploaded 15 hand-written terse FAQ pairs. Adaption Labs ran 3 recipes on them: reasoning_traces, hallucination_mitigation, and detailed length brand control."
3. "Cost: 1 credit. Time: ~11 minutes. No fine-tuning, no model retraining."
4. "Watch GPT-5.5 generalize the reasoning style to a NEW question that isn't in the corpus."

## 3-minute final pitch (if finalists)

### Slide 1 — The problem (30s)
Every team shipping LLM-powered customer support today maintains a FAQ as `(question, terse answer)` pairs. When you use those as few-shot examples in your bot, the model imitates the terse style — and worse, it imitates the lack of reasoning. So when a new question comes in that the FAQ doesn't cover exactly, the bot hallucinates a similarly terse, ungrounded answer.

### Slide 2 — Conventional fix and why it's wrong (20s)
The reflex answer is "fine-tune the model on better data." But fine-tuning costs hundreds to thousands of dollars per run, takes hours to days, and the result is locked to one model. The moment GPT-5.5 ships, your fine-tuned GPT-4o is obsolete.

### Slide 3 — The third path: adapt the data, not the model (40s)
Adaption Labs ships a `datasets.run` API with a recipe spec. I gave it three recipes:
- `reasoning_traces=True` — rewrite each answer to expose its underlying reasoning chain
- `hallucination_mitigation=True` — strip unsupported claims
- `length='detailed'` brand control — target a generous output budget

Cost: 1 credit. Time: 11 minutes. No GPU, no model training.

### Slide 4 — Live result (60s)
[Demo three questions side-by-side, including one that's NOT in the corpus.]
The raw corpus produces a 50-token shrug. The adapted corpus produces an 800-token grounded explanation — even though the model has *never seen this exact question*. GPT-5.5 picks up the reasoning style from the adapted few-shot and generalizes it.

### Slide 5 — Why this matters (30s)
Sara Hooker (Adaption co-founder, ex-Cohere head of research) has argued publicly that the next 10x in AI quality won't come from bigger models — it'll come from better data optimization done at inference time, not training time. This demo is the smallest possible existence proof of that claim. Same model, no retraining, dataset adapted in 11 minutes, quality jumps measurably.

This works with any frontier model. It compounds with prompt caching. It stays valid when GPT-5.6 ships next month.

## Tracks targeted

- **Adaption Labs** (primary) — three core recipes used in the live loop
- **OpenAI Best use of GPT-5.5** — GPT-5.5 is the inference model and the demo specifically shows GPT-5.5 generalizing the reasoning pattern from adapted few-shot
- **Main prize** (stretch) — the "adapt the data, not the model" framing is broader than either sponsor and shows judges a coherent technical thesis

## What to mention if asked about choices

- "Why GPT-5.5 specifically?" — GPT-5.5 is itself a reasoning model; when its few-shot examples demonstrate reasoning, it generalizes the pattern aggressively. With GPT-4o the effect is real but smaller.
- "Why only 15 rows?" — 15 was enough to demonstrate the recipe works. The same pipeline scales to thousands of rows; Adaption charges by row.
- "Why not just prompt 'think step by step'?" — That works for a single query, but the few-shot corpus is what teaches the model your domain's reasoning pattern. Adaption refines the corpus once and the benefit applies to every query forever.
- "Why didn't you fine-tune?" — Fine-tuning would lock the result to one model and cost more. Data-side adaptation is model-portable.

## Honest limitations (mention if directly asked)

- Token cost per query is higher because adapted few-shot is ~3x longer than raw. Mitigation: prompt caching, or pick best-3 adapted examples instead of all 15.
- Adaption run takes minutes, not seconds — this is a one-time pipeline step, not a real-time call. The demo shows the result of a pre-run adaptation.
