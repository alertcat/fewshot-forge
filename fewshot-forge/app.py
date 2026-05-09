"""FewShot Forge — Streamlit demo.

Side-by-side: same GPT-5.5, same system prompt, same question.
The ONLY thing that changes between the two columns is the few-shot corpus —
left uses the raw hand-written corpus, right uses the corpus after Adaption Labs
injected reasoning traces and applied hallucination mitigation.

Both calls stream concurrently; raw finishes in ~3s, adapted streams over ~45s.
"""
from __future__ import annotations

import json
import queue
import threading
import time
from pathlib import Path

import streamlit as st

from agent import Example, ask_streaming, load_corpus

DATA_DIR = Path(__file__).parent / "data"
RAW_PATH = DATA_DIR / "raw_corpus.jsonl"
ADAPTED_PATH = DATA_DIR / "adapted_corpus.jsonl"
EVAL_PATH = DATA_DIR / "evaluation.json"
STATE_PATH = DATA_DIR / "adapt_state.json"

DEMO_QUESTIONS = [
    "How do I evaluate whether GPT-5.5 is actually better than GPT-4o for my specific task?",
    "My agent occasionally returns invalid JSON despite using response_format. How do I make it 100% reliable?",
    "How should I architect a low-latency RAG system for customer support?",
    "What's the difference between using prompt caching vs. fine-tuning for repeated context?",
]

st.set_page_config(page_title="FewShot Forge", layout="wide", page_icon="🔧")

st.markdown(
    """
    <style>
    .block-container { padding-top: 2rem; padding-bottom: 2rem; max-width: 1400px; }
    .pillar-label { font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; font-size: 0.78rem; padding: 4px 10px; border-radius: 6px; display: inline-block; margin-bottom: 8px; }
    .label-raw { background: #f3f4f6; color: #525252; }
    .label-adapted { background: #dcfce7; color: #166534; }
    .meta { color: #6b7280; font-size: 0.78rem; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; padding-top: 6px; border-top: 1px dashed #e5e7eb; margin-top: 12px; }
    .stMarkdown p, .stMarkdown li { line-height: 1.55; }
    code { font-size: 0.85em; }
    .hero { font-size: 1.05rem; line-height: 1.5; color: #374151; }
    </style>
    """,
    unsafe_allow_html=True,
)

st.title("FewShot Forge")
st.markdown(
    "<div class='hero'>"
    "Same model. Same system prompt. Same question. "
    "Only the few-shot corpus differs &mdash; and that corpus was rewritten by "
    "<b>Adaption Labs</b> (recipes: <code>reasoning_traces</code>, "
    "<code>hallucination_mitigation</code>, <code>length=detailed</code>). "
    "Inference model: <b>GPT-5.5</b>."
    "</div>",
    unsafe_allow_html=True,
)


def adaption_status() -> str:
    if not STATE_PATH.exists():
        return "no-state"
    if not ADAPTED_PATH.exists():
        return "running"
    return "ready"


with st.sidebar:
    st.subheader("Adaption Labs run")
    status = adaption_status()
    if status == "no-state":
        st.error("No run kicked off. Run `python kickoff_adapt.py`.")
    elif status == "running":
        state = json.loads(STATE_PATH.read_text())
        elapsed = int(time.time() - state["run_started_at"])
        st.warning(f"Adaptation in progress... ({elapsed}s elapsed)")
        st.caption("Estimated 11 minutes per the API.")
        if st.button("Refresh"):
            st.rerun()
    else:
        st.success("Adapted corpus loaded.")
        state = json.loads(STATE_PATH.read_text())
        st.caption(f"dataset_id: `{state['dataset_id'][:8]}...`")
        if EVAL_PATH.exists():
            try:
                ev = json.loads(EVAL_PATH.read_text())
                with st.expander("Evaluation metrics", expanded=False):
                    st.json(ev)
            except Exception:
                pass

    st.divider()
    st.subheader("Recipes used")
    st.markdown(
        "- `reasoning_traces=True`\n"
        "- `hallucination_mitigation=True`\n"
        "- `length='detailed'`"
    )
    st.divider()
    st.subheader("Tracks targeted")
    st.markdown(
        "**Adaption Labs** (primary)\n\n"
        "**OpenAI Best use of GPT-5.5**"
    )

if "question" not in st.session_state:
    st.session_state["question"] = DEMO_QUESTIONS[0]


def _pick_demo_q(q: str) -> None:
    st.session_state["question"] = q


col_q1, col_q2 = st.columns([3, 1])
with col_q1:
    st.text_area("Ask an AI engineering question", height=80, key="question")
with col_q2:
    st.markdown("**Demo questions**")
    for i, q in enumerate(DEMO_QUESTIONS):
        st.button(
            q[:48] + ("..." if len(q) > 48 else ""),
            key=f"demo_{i}",
            on_click=_pick_demo_q,
            args=(q,),
        )

go = st.button("Ask both agents (GPT-5.5 streaming)", type="primary", use_container_width=True)

raw_examples = load_corpus(RAW_PATH)
adapted_examples = load_corpus(ADAPTED_PATH, prefer_enhanced=True)


def stream_into_queue(q: queue.Queue, label: str, examples: list[Example], question: str) -> None:
    try:
        for chunk in ask_streaming(question, examples, max_examples=5):
            q.put((label, chunk))
    except Exception as e:
        q.put((label, {"__error__": str(e)}))
    finally:
        q.put((label, {"__done__": True}))


if go and st.session_state["question"].strip():
    question = st.session_state["question"].strip()
    left, right = st.columns(2)

    with left:
        st.markdown("<div class='pillar-label label-raw'>Raw corpus</div>", unsafe_allow_html=True)
        raw_text = st.empty()
        raw_meta = st.empty()
    with right:
        st.markdown("<div class='pillar-label label-adapted'>Adapted by Adaption Labs</div>", unsafe_allow_html=True)
        adapted_text = st.empty()
        adapted_meta = st.empty()

    out_q: queue.Queue = queue.Queue()
    threads = []
    if raw_examples:
        t = threading.Thread(target=stream_into_queue, args=(out_q, "raw", raw_examples, question), daemon=True)
        t.start()
        threads.append(t)
    else:
        raw_text.warning("No raw corpus loaded.")
    if adapted_examples:
        t = threading.Thread(target=stream_into_queue, args=(out_q, "adapted", adapted_examples, question), daemon=True)
        t.start()
        threads.append(t)
    else:
        adapted_text.warning("Adapted corpus not ready yet — Adaption Labs is still rewriting it. Check sidebar.")

    accumulators = {"raw": "", "adapted": ""}
    started = {"raw": time.time(), "adapted": time.time()}
    finished = {"raw": False, "adapted": False}
    final_usage = {"raw": None, "adapted": None}

    pending = sum(1 for ex in (raw_examples, adapted_examples) if ex)
    while pending > 0:
        try:
            label, chunk = out_q.get(timeout=120)
        except queue.Empty:
            break
        if isinstance(chunk, dict):
            if chunk.get("__done__"):
                finished[label] = True
                pending -= 1
                continue
            if chunk.get("__error__"):
                (raw_text if label == "raw" else adapted_text).error(chunk["__error__"])
                finished[label] = True
                pending -= 1
                continue
            if chunk.get("__usage_final__"):
                final_usage[label] = chunk
                continue
        else:
            accumulators[label] += chunk
            target_text = raw_text if label == "raw" else adapted_text
            target_text.markdown(accumulators[label] + "▌")

    # Replace blinking cursor with final text + meta
    for label, accum in accumulators.items():
        target_text = raw_text if label == "raw" else adapted_text
        target_meta = raw_meta if label == "raw" else adapted_meta
        if accum:
            target_text.markdown(accum)
            elapsed = time.time() - started[label]
            usage = final_usage[label] or {}
            target_meta.markdown(
                f"<span class='meta'>"
                f"{elapsed:.1f}s &middot; "
                f"prompt {usage.get('prompt_tokens','?')}t &middot; "
                f"output {usage.get('completion_tokens','?')}t &middot; "
                f"reasoning {usage.get('reasoning_tokens','?')}t &middot; "
                f"few-shot 5/{len(raw_examples if label=='raw' else adapted_examples)}"
                f"</span>",
                unsafe_allow_html=True,
            )

st.divider()
st.subheader("Inspect the corpora")
tab_raw, tab_adapted = st.tabs([f"Raw ({len(raw_examples)})", f"Adapted ({len(adapted_examples)})"])
with tab_raw:
    for i, ex in enumerate(raw_examples, 1):
        st.markdown(f"**{i}. Q:** {ex.prompt}")
        st.markdown(f"**A:** {ex.completion}")
        st.divider()
with tab_adapted:
    if not adapted_examples:
        st.info("Not ready yet.")
    else:
        for i, ex in enumerate(adapted_examples, 1):
            with st.expander(f"{i}. {ex.prompt[:100]}"):
                st.markdown("**Enhanced completion (used as few-shot answer)**")
                st.markdown(ex.completion)
                if ex.reasoning_trace:
                    st.markdown("---")
                    st.markdown("**Adaption's reasoning trace** (how it produced the enhanced answer)")
                    st.markdown(ex.reasoning_trace[:3000] + ("..." if len(ex.reasoning_trace) > 3000 else ""))
