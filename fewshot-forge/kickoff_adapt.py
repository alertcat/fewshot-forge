"""Upload raw corpus, kick off Adaption run, save dataset_id for the app to poll later."""
import json
import os
import sys
import time
from pathlib import Path

from adaption import Adaption

API_KEY = os.environ.get("ADAPTION_API_KEY", "REDACTED_ADAPTION_KEY")
DATA_DIR = Path(__file__).parent / "data"
RAW_PATH = DATA_DIR / "raw_corpus.jsonl"
STATE_PATH = DATA_DIR / "adapt_state.json"


def main() -> None:
    client = Adaption(api_key=API_KEY)

    print(f"Uploading {RAW_PATH} ...")
    upload = client.datasets.upload_file(path=str(RAW_PATH), name="fewshot-forge-raw-v1")
    print("UPLOAD RESPONSE:", upload)
    dataset_id = upload.dataset_id if hasattr(upload, "dataset_id") else upload.id
    print(f"dataset_id = {dataset_id}")

    print("\nEstimating run cost first...")
    estimate = client.datasets.run(
        dataset_id,
        column_mapping={"prompt": "prompt", "completion": "completion"},
        recipe_specification={
            "recipes": {
                "reasoning_traces": True,
                "prompt_rephrase": False,
                "deduplication": False,
            }
        },
        brand_controls={
            "hallucination_mitigation": True,
            "length": "detailed",
        },
        estimate=True,
    )
    print("ESTIMATE:", estimate)

    print("\nStarting ACTUAL run...")
    run = client.datasets.run(
        dataset_id,
        column_mapping={"prompt": "prompt", "completion": "completion"},
        recipe_specification={
            "recipes": {
                "reasoning_traces": True,
                "prompt_rephrase": False,
                "deduplication": False,
            }
        },
        brand_controls={
            "hallucination_mitigation": True,
            "length": "detailed",
        },
    )
    print("RUN RESPONSE:", run)

    state = {
        "dataset_id": dataset_id,
        "run_started_at": time.time(),
        "estimate": str(estimate),
        "run_response": str(run),
    }
    STATE_PATH.write_text(json.dumps(state, indent=2))
    print(f"\nSaved state to {STATE_PATH}")
    print("\nNow poll status separately. Run: python check_adapt.py")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"ERROR: {type(e).__name__}: {e}")
        sys.exit(1)
