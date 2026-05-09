"""Background poller: wait for the in-flight adaptation, then download the adapted corpus."""
import json
import os
import time
from pathlib import Path

from adaption import Adaption

API_KEY = os.environ.get("ADAPTION_API_KEY", "REDACTED_ADAPTION_KEY")
DATA_DIR = Path(__file__).parent / "data"
STATE_PATH = DATA_DIR / "adapt_state.json"
ADAPTED_JSONL = DATA_DIR / "adapted_corpus.jsonl"
EVAL_JSON = DATA_DIR / "evaluation.json"


def main() -> None:
    state = json.loads(STATE_PATH.read_text())
    dataset_id = state["dataset_id"]
    client = Adaption(api_key=API_KEY)

    print(f"Polling dataset {dataset_id} ...")
    final = client.datasets.wait_for_completion(
        dataset_id,
        initial_interval=10.0,
        max_interval=30.0,
        timeout=1800.0,
    )
    print("FINAL STATUS:", final)

    print("\nDownloading adapted JSONL...")
    payload = client.datasets.download(dataset_id, file_format="jsonl")
    ADAPTED_JSONL.write_text(payload, encoding="utf-8")
    print(f"Wrote {ADAPTED_JSONL} ({len(payload)} bytes)")

    print("\nFetching evaluation metrics...")
    try:
        ev = client.datasets.get_evaluation(dataset_id)
        EVAL_JSON.write_text(ev.model_dump_json(indent=2) if hasattr(ev, "model_dump_json") else json.dumps(str(ev)))
        print(f"Wrote {EVAL_JSON}")
    except Exception as e:
        print(f"(evaluation fetch failed: {e})")

    elapsed = time.time() - state["run_started_at"]
    print(f"\n[done in {elapsed:.0f}s wall time]")


if __name__ == "__main__":
    main()
