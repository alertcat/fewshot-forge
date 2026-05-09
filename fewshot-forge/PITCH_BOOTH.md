# FewShot Forge — Booth pitch (30-60 sec, prelim judging)

## The hook (first 8 seconds)

> "FewShot Forge isn't comparing two LLM outputs. It's comparing **two workflows for producing reasoning-rich training data**."

[Point at the workflow banner at the top of the page.]

> "On the left — what your team writes in 5 minutes when shipping a support bot. On the right — what one Python call to Adaption Labs produces from that same FAQ in 11 minutes for $0.01."

## The reveal (next 15-20 seconds)

[Scroll down to the corpus inspector — **show this BEFORE running any inference**.]

> "Same 15 questions. Left answers: ~150 chars each, no reasoning, what you'd actually ship. Right answers: ~9000 chars each, with explicit chain-of-thought and unsupported claims stripped. Adaption Labs also produces a separate `reasoning_trace` field per row — that's the model's own thinking, not just a longer paraphrase."

[Expand one row, point at the `reasoning_trace`.]

> "13 thousand characters of reasoning per row. Senior engineer would take 4 hours per 15 rows. Adaption did it in 11 minutes."

## The downstream effect (next 15-20 seconds)

[Scroll to the side-by-side. Click the first demo button.]

> "Now — what does GPT-5.5 do with each corpus? Same model, same prompt, same question. Watch."

[Wait for cached streaming. Point at length contrast.]

> "Left mimics the terse style. Right generalizes the reasoning pattern."

[If time, type a free-text question.]

> "And it generalizes to **questions not in the corpus** — this is a real GPT-5.5 call, no cache."

## The close (final 5-10 seconds)

> "This is 'adapt the data, not the model' as a workflow. Model-portable. Survives the next OpenAI release. Compounds with prompt caching. **One Python call.**"

---

## If asked: "Isn't this just longer few-shot?"

> "Length is downstream of reasoning. Adaption injects explicit reasoning chains and runs hallucination mitigation as separate recipes — `length=detailed` is just a brand control. The corpus inspector shows the actual chain-of-thought work; the model just reflects what it sees."

## If asked: "Couldn't I write better few-shot manually?"

> "Yes — for 15 rows. Try 1500. Try keeping that quality consistent across a team. That's why frontier labs spend millions on data optimization internally. Adaption productizes that work."

## If asked: "Why not fine-tune?"

> "Fine-tuning locks the value into one model snapshot — useless when GPT-5.6 ships next month. Adapted data is portable: same JSONL works as few-shot today, fine-tuning data tomorrow, RAG examples after that."

## If asked: "How do I know it's not RAG?"

> "RAG retrieves at query time, query-driven. Adaption rewrites the corpus offline, query-agnostic. The two are orthogonal — top-k retrieval over the adapted corpus is the natural extension."

## If asked: "Why GPT-5.5 specifically?"

> "GPT-5.5 is itself a reasoning model. When its few-shot examples demonstrate reasoning, it generalizes the pattern aggressively. Same approach with GPT-4o gets ~60% of the lift. With Claude or Gemini Pro, the effect transfers."

## If asked: "How long would 1000 rows take?"

> "Linear in row count — Adaption charges per row. Our 15 rows = 1 credit / 11 min. 1000 rows would be ~70 credits / ~12 hours. No GPUs, no engineering time."
