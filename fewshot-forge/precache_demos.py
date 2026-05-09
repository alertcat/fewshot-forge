"""Run all demo questions on raw + adapted corpora; save responses to demos.json.

This lets the deployed Next.js site replay pre-recorded answers (no backend needed),
guaranteeing the demo works even if API access flakes during judging.
"""
import json
import time
from pathlib import Path

from agent import ask_streaming, load_corpus

DATA_DIR = Path(__file__).parent / "data"
RAW_PATH = DATA_DIR / "raw_corpus.jsonl"
ADAPTED_PATH = DATA_DIR / "adapted_corpus.jsonl"
OUT_PATH = DATA_DIR / "demos.json"

DEMO_QUESTIONS = [
    "How do I evaluate whether GPT-5.5 is actually better than GPT-4o for my specific task?",
    "My agent occasionally returns invalid JSON despite using response_format. How do I make it 100% reliable?",
    "How should I architect a low-latency RAG system for customer support?",
    "What's the difference between using prompt caching vs. fine-tuning for repeated context?",
]


def collect(question: str, examples) -> dict:
    t0 = time.time()
    text = ""
    usage = None
    for chunk in ask_streaming(question, examples, max_examples=5):
        if isinstance(chunk, dict):
            if chunk.get("__usage_final__"):
                usage = chunk
            continue
        text += chunk
    return {"text": text, "elapsed_s": round(time.time() - t0, 1), "usage": usage}


def main() -> None:
    raw = load_corpus(RAW_PATH)
    adapted = load_corpus(ADAPTED_PATH, prefer_enhanced=True)
    out = {"questions": []}
    for i, q in enumerate(DEMO_QUESTIONS, 1):
        print(f"\n[{i}/{len(DEMO_QUESTIONS)}] {q}")
        print("  raw...", end=" ", flush=True)
        r_raw = collect(q, raw)
        print(f"{r_raw['elapsed_s']}s  {r_raw['usage']['completion_tokens']}t")
        print("  adapted...", end=" ", flush=True)
        r_adapted = collect(q, adapted)
        print(f"{r_adapted['elapsed_s']}s  {r_adapted['usage']['completion_tokens']}t")
        out["questions"].append({"question": q, "raw": r_raw, "adapted": r_adapted})
    OUT_PATH.write_text(json.dumps(out, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nSaved to {OUT_PATH}")


if __name__ == "__main__":
    main()
