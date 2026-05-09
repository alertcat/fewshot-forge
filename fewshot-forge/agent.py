"""GPT-5.5 chat agent. Same model, same system prompt — only the few-shot corpus changes."""
import json
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

from openai import OpenAI

OPENAI_KEY = os.environ.get(
    "OPENAI_API_KEY",
    "REDACTED_OPENAI_KEY",
)
MODEL = "gpt-5.5"

SYSTEM_PROMPT = (
    "You are an AI engineering support assistant. "
    "Answer the user's question using the same style and depth as the EXAMPLES below. "
    "Match the reasoning pattern shown in the examples — if the examples explain WHY, you also explain WHY. "
    "If you cannot ground a claim in either the examples or well-known fact, say so."
)


@dataclass
class Example:
    prompt: str
    completion: str
    reasoning_trace: str | None = None  # only populated for adapted corpus


def load_corpus(path: str | Path, *, prefer_enhanced: bool = True) -> list[Example]:
    """Load JSONL corpus.

    If `prefer_enhanced=True` and the row contains `enhanced_completion`
    (which Adaption Labs produces), use that as the answer text. Otherwise
    fall back to `completion`.
    """
    items: list[Example] = []
    p = Path(path)
    if not p.exists():
        return items
    for line in p.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            row = json.loads(line)
        except json.JSONDecodeError:
            continue
        prompt = row.get("prompt") or row.get("input")
        if prefer_enhanced and row.get("enhanced_completion"):
            completion = row["enhanced_completion"]
        else:
            completion = row.get("completion") or row.get("output") or row.get("response")
        if prompt and completion:
            items.append(Example(
                prompt=str(prompt),
                completion=str(completion),
                reasoning_trace=row.get("reasoning_trace"),
            ))
    return items


def build_messages(question: str, examples: Iterable[Example]) -> list[dict]:
    messages: list[dict] = [{"role": "system", "content": SYSTEM_PROMPT}]
    for ex in examples:
        messages.append({"role": "user", "content": ex.prompt})
        messages.append({"role": "assistant", "content": ex.completion})
    messages.append({"role": "user", "content": question})
    return messages


def _client() -> OpenAI:
    return OpenAI(api_key=OPENAI_KEY)


def ask(
    question: str,
    examples: list[Example],
    *,
    max_examples: int | None = 5,
    max_tokens: int = 6000,
    reasoning_effort: str = "low",
) -> dict:
    used = examples[:max_examples] if max_examples else examples
    messages = build_messages(question, used)
    client = _client()
    resp = client.chat.completions.create(
        model=MODEL,
        messages=messages,
        max_completion_tokens=max_tokens,
        reasoning_effort=reasoning_effort,
    )
    choice = resp.choices[0]
    usage = resp.usage
    return {
        "answer": choice.message.content or "",
        "model": resp.model,
        "prompt_tokens": getattr(usage, "prompt_tokens", None),
        "completion_tokens": getattr(usage, "completion_tokens", None),
        "reasoning_tokens": getattr(getattr(usage, "completion_tokens_details", None), "reasoning_tokens", None),
        "n_examples": len(used),
    }


def ask_streaming(
    question: str,
    examples: list[Example],
    *,
    max_examples: int | None = 5,
    max_tokens: int = 6000,
    reasoning_effort: str = "low",
):
    """Yield text chunks as they arrive.

    The final yielded item is a dict with usage stats (keys: __usage_final__).
    """
    used = examples[:max_examples] if max_examples else examples
    messages = build_messages(question, used)
    client = _client()
    stream = client.chat.completions.create(
        model=MODEL,
        messages=messages,
        max_completion_tokens=max_tokens,
        reasoning_effort=reasoning_effort,
        stream=True,
        stream_options={"include_usage": True},
    )
    for chunk in stream:
        if not chunk.choices and chunk.usage is not None:
            u = chunk.usage
            yield {
                "__usage_final__": True,
                "prompt_tokens": getattr(u, "prompt_tokens", None),
                "completion_tokens": getattr(u, "completion_tokens", None),
                "reasoning_tokens": getattr(
                    getattr(u, "completion_tokens_details", None), "reasoning_tokens", None
                ),
                "n_examples": len(used),
            }
            continue
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta
        if delta and delta.content:
            yield delta.content


if __name__ == "__main__":
    import sys
    from pathlib import Path
    here = Path(__file__).parent / "data"
    raw = load_corpus(here / "raw_corpus.jsonl")
    print(f"Loaded {len(raw)} raw examples")
    q = sys.argv[1] if len(sys.argv) > 1 else "Why is my GPT-5.5 latency so high on short prompts?"
    print(f"\nQ: {q}")
    out = ask(q, raw)
    print("\n--- RAW CORPUS ANSWER ---")
    print(out["answer"])
    print(f"\n[tokens: prompt={out['prompt_tokens']} completion={out['completion_tokens']} reasoning={out['reasoning_tokens']}]")
