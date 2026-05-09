"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Zap,
  FlaskConical,
  Layers,
  FastForward,
  RotateCcw,
  ChevronDown,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type CorpusItem = {
  prompt: string;
  completion: string;
  reasoning?: string;
};

type Meta = {
  promptTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  elapsedS: number;
};

type DemoEntry = {
  question: string;
  raw: { text: string; meta: Meta };
  adapted: { text: string; meta: Meta };
};

// ---------------------------------------------------------------------------
// Demo data (placeholder — wire real API calls here)
// ---------------------------------------------------------------------------

const DEMO_DATA: DemoEntry[] = JSON.parse("[{\"question\": \"How do I evaluate whether GPT-5.5 is actually better than GPT-4o for my specific task?\", \"raw\": {\"text\": \"Don't use generic benchmarks. Build a task-specific eval set from real examples, run both models on the same inputs, and score outputs blind.\\n\\nTrack:\\n\\n- quality / correctness\\n- failure rate\\n- latency\\n- cost\\n- formatting/tool-call reliability\\n\\nIf GPT-5.5 only wins marginally but costs more or is slower, GPT-4o may still be better for production.\", \"meta\": {\"promptTokens\": 376, \"outputTokens\": 159, \"reasoningTokens\": 70, \"elapsedS\": 6.3}}, \"adapted\": {\"text\": \"# Evaluating Whether GPT-5.5 Is Better Than GPT-4o for Your Task\\n\\nTo determine whether GPT-5.5 is actually better than GPT-4o, do not rely on general benchmark claims or a handful of impressive examples. You need a task-specific evaluation that compares both models under identical conditions, measures the outcomes you care about, and accounts for cost, latency, reliability, and statistical noise.\\n\\nThe key principle is: **evaluate models on your real workload, with your real prompts, tools, constraints, and success criteria.**\\n\\n## 1. Define \\\"Better\\\" Before Testing\\n\\nStart by making \\\"better\\\" operational. Otherwise, you risk selecting the model that feels more impressive but performs worse in production.\\n\\nCommon dimensions:\\n\\n* **Task success rate:** Did the model complete the task correctly?\\n* **Answer quality:** Was the answer accurate, complete, useful, and well-formatted?\\n* **Tool-use correctness:** Did it call the right tools with valid arguments?\\n* **Hallucination rate:** Did it invent facts, unsupported citations, IDs, API fields, or business logic?\\n* **Instruction adherence:** Did it follow formatting, safety, tone, and policy constraints?\\n* **Latency:** How long did the request or full agent run take?\\n* **Cost:** What was the cost per request or per successful task?\\n* **Robustness:** Does it handle ambiguous, adversarial, or edge-case inputs?\\n* **User preference:** Do human reviewers prefer its outputs?\\n\\nA stronger model is not necessarily better for your application. For example, GPT-5.5 may have higher reasoning quality but worse latency or cost. GPT-4o may be good enough if it passes your quality bar at lower cost.\\n\\n## 2. Build a Representative Evaluation Set\\n\\nYour eval set should reflect the actual distribution of your task.\\n\\n### Use Real Production Examples\\n\\nSample from real traffic if possible:\\n\\n* Common easy cases\\n* High-value workflows\\n* Known failure cases\\n* Long-context cases\\n* Ambiguous user requests\\n* Adversarial or malformed inputs\\n* Edge cases that previously caused incidents\\n\\nDo not evaluate only on clean examples. Models often look similar on easy cases; differences show up on hard cases.\\n\\n### Split the Dataset\\n\\nUse at least two sets:\\n\\n* **Development set:** Used while improving prompts, routing, tools, or post-processing.\\n* **Holdout set:** Used only for final comparison.\\n\\nThis matters because prompts and evaluators can overfit. If you keep iterating against the same examples, your measured gain may not generalize.\\n\\n### Size Guidance\\n\\nThere is no universal required size, but as a rough guide:\\n\\n* **20\\u201350 examples:** Useful for early qualitative debugging.\\n* **100\\u2013300 examples:** Reasonable for directional comparison.\\n* **500+ examples:** Better for statistically reliable production decisions, especially if improvements are small.\\n\\nIf the task is high variance or differences are subtle, you need more examples.\\n\\n## 3. Keep the Comparison Controlled\\n\\nRun GPT-5.5 and GPT-4o under the same conditions.\\n\\nControl these variables:\\n\\n* Same system prompt\\n* Same user input\\n* Same retrieved context\\n* Same tool schemas\\n* Same available tools\\n* Same decoding settings where applicable\\n* Same output constraints\\n* Same timeout and retry logic\\n* Same post-processing\\n* Same evaluator\\n\\nIf you change the prompt for one model but not the other, you are no longer measuring model quality alone. You are measuring model-plus-prompt quality. That can still be valid if your question is \\\"which full system is better?\\\", but be explicit.\\n\\n### Compare Two Things Separately\\n\\nYou usually want two evals:\\n\\n1. **Model-only comparison:** Same prompt and pipeline for both models.\\n2. **Best-system comparison:** Best prompt and settings for each model.\\n\\nWhy? The first tells you whether the model is inherently better under your current setup. The second tells you which production configuration you should ship.\\n\\n## 4. Choose the Right Evaluation Method\\n\\nDifferent tasks require different scoring methods.\\n\\n### Exact-Match or Unit-Test Evaluation\\n\\nUse this when there is a clearly correct output.\\n\\nExamples:\\n\\n* SQL generation\\n* Code generation\\n* Data extraction\\n* Classification\\n* JSON transformation\\n* Tool argument filling\\n* Math with known answer\\n\\nMetrics:\\n\\n* Accuracy\\n* Pass rate\\n* JSON validity\\n* Schema validity\\n* Field-level precision/recall\\n* Unit test pass rate\\n* Tool-call success rate\\n\\nFor structured tasks, do not rely only on LLM judgment. Use deterministic validators where possible.\\n\\n### Human Preference Evaluation\\n\\nUse this when quality is subjective.\\n\\nExamples:\\n\\n* Writing assistance\\n* Customer support answers\\n* Summarization\\n* Tutoring\\n* Strategic recommendations\\n\\nSet up blind pairwise comparison:\\n\\n```text\\nInput: user request + context\\nOutput A: model response\\nOutput B: model response\\n\\nReviewer question:\\nWhich output is better for the user, considering correctness, completeness, clarity, and policy compliance?\\n\\nOptions:\\n- A is much better\\n- A is slightly better\\n- Tie\\n- B is slightly better\\n- B is much better\\n```\\n\\nBlind the model identity and randomize output order. Otherwise reviewers may introduce bias.\\n\\n### LLM-as-Judge Evaluation\\n\\nUse an LLM judge for scale, but calibrate it.\\n\\nGood uses:\\n\\n* First-pass scoring\\n* Regression checks\\n* Ranking many outputs\\n* Detecting likely failures\\n\\nRisks:\\n\\n* Judge bias toward one model's style\\n* Inconsistent scores\\n* Overweighting verbosity\\n* Missing domain-specific correctness issues\\n\\nMitigations:\\n\\n* Use a strict rubric\\n* Prefer pairwise comparison over absolute 1\\u201310 scoring\\n* Include reference answers where possible\\n* Calibrate judge results against human labels\\n* Run the same judge setup for both candidate models\\n\\n## 5. Track More Than Quality\\n\\nA model that is 3% more accurate but 5x more expensive may or may not be better. Measure operational metrics too.\\n\\nFor each model, log:\\n\\n* Prompt tokens\\n* Completion tokens\\n* Total cost\\n* Latency p50, p95, p99\\n* Timeout rate\\n* Retry rate\\n* Rate-limit errors\\n* Tool-call count\\n* Invalid output rate\\n* Safety/policy violation rate\\n* Human escalation rate\\n\\nThen compare:\\n\\n```text\\nQuality gain per dollar\\nQuality gain per second\\nCost per successful task\\nLatency per successful task\\n```\\n\\nThis is often more useful than raw accuracy.\\n\\nExample:\\n\\n```text\\nGPT-4o:\\n- Success rate: 88%\\n- Cost/task: $0.01\\n- p95 latency: 2.1s\\n\\nGPT-5.5:\\n- Success rate: 91%\\n- Cost/task: $0.06\\n- p95 latency: 5.8s\\n```\\n\\nGPT-5.5 is objectively more successful, but whether it is better depends on whether the extra 3 percentage points justify the cost and latency.\\n\\n## 6. Use Statistical Significance, Not Vibes\\n\\nIf GPT-5.5 wins 53% of pairwise comparisons and GPT-4o wins 47%, that may be noise.\\n\\nUse confidence intervals or statistical tests.\\n\\nFor binary success/failure metrics:\\n\\n* Compare proportions.\\n* Report confidence intervals.\\n* Use McNemar's test if both models are evaluated on the exact same examples.\\n\\nMcNemar's test is useful because it focuses on disagreements:\\n\\n```text\\nBoth correct: ignore for model comparison\\nBoth wrong: ignore for model comparison\\nGPT-5.5 correct, GPT-4o wrong: GPT-5.5 win\\nGPT-4o correct, GPT-5.5 wrong: GPT-4o win\\n```\\n\\nFor pairwise human preferences:\\n\\n* Count win/loss/tie.\\n* Use a sign test or bootstrap confidence interval.\\n* Treat ties separately.\\n\\nDo not just compare average scores unless the scoring scale is reliable and calibrated.\\n\\n## 7. Segment the Results\\n\\nAggregate metrics can hide important differences.\\n\\nBreak results down by category:\\n\\n* Easy vs hard\\n* Short vs long context\\n* New user vs expert user\\n* Retrieval required vs no retrieval\\n* Tool use vs no tool use\\n* High-risk vs low-risk\\n* Language/locale\\n* Domain/topic\\n* Known failure type\\n\\nYou may discover that GPT-5.5 is better only for complex reasoning cases, while GPT-4o is equally good for simple cases. That often leads to a routing strategy instead of a full migration.\\n\\nExample:\\n\\n```text\\nSimple FAQ:\\n- GPT-4o: 96%\\n- GPT-5.5: 97%\\n\\nComplex multi-step analysis:\\n- GPT-4o: 71%\\n- GPT-5.5: 86%\\n\\nTool-heavy workflows:\\n- GPT-4o: 89%\\n- GPT-5.5: 83%\\n```\\n\\nIn this case, GPT-5.5 may be best only for complex analysis, not tool-heavy execution.\\n\\n## 8. Test the Full Agent, Not Just Single Responses\\n\\nIf your task involves an agent, evaluate complete trajectories.\\n\\nTrack:\\n\\n* Final task success\\n* Number of steps\\n* Tool-call correctness\\n* Invalid tool arguments\\n* Repeated calls or loops\\n* Recovery from tool errors\\n* Whether the final answer matches tool results\\n* Cost and latency for the whole run\\n\\nA model can produce better standalone answers but perform worse as an agent if it overuses tools, ignores tool outputs, or fails to stop.\\n\\nFor agentic systems, replay the same tasks against both models in a controlled sandbox. Make sure external state, API responses, database records, and retrieval results are fixed or recorded. Otherwise differences may come from environment changes, not model differences.\\n\\n## 9. Include Regression and Safety Tests\\n\\nEven if GPT-5.5 improves average quality, it may regress on critical cases.\\n\\nCreate a must-pass suite:\\n\\n* Known production failures\\n* Compliance-sensitive examples\\n* PII handling\\n* Refusal behavior\\n* Prompt-injection cases\\n* Tool permission boundaries\\n* Required formatting examples\\n* High-value customer workflows\\n\\nSome tests should be hard gates, not averaged away.\\n\\nExample:\\n\\n```text\\nRelease criteria:\\n- Overall success rate improves by at least 5%\\n- No statistically significant increase in hallucination rate\\n- JSON validity remains above 99.5%\\n- P95 latency below 4s\\n- Zero failures on critical safety suite\\n```\\n\\n## 10. Run Shadow or A/B Tests Before Full Migration\\n\\nOffline evals are necessary but not sufficient. Production behavior can differ due to real user distribution, live retrieval, latency, retries, and tool failures.\\n\\n### Shadow Mode\\n\\nSend live traffic to both models, but only GPT-4o responds to the user. Log GPT-5.5 outputs for comparison.\\n\\nUse this to detect:\\n\\n* Unexpected cost spikes\\n* Higher latency\\n* Tool-use issues\\n* Real-world edge cases missing from offline evals\\n\\n### A/B Test\\n\\nIf shadow mode looks good, route a small percentage of traffic to GPT-5.5.\\n\\nMonitor:\\n\\n* User satisfaction\\n* Manual escalation rate\\n* Conversion or completion metrics\\n* Error rates\\n* Latency\\n* Cost\\n* Safety incidents\\n\\nRamp gradually.\\n\\n## 11. Decide Between Migration, Routing, or No Change\\n\\nThe outcome does not have to be \\\"replace GPT-4o everywhere.\\\"\\n\\nCommon decisions:\\n\\n### Full Migration\\n\\nUse GPT-5.5 for all traffic if it clearly improves quality and meets cost/latency constraints.\\n\\n### Conditional Routing\\n\\nUse GPT-5.5 only where it helps.\\n\\nExamples:\\n\\n* Use GPT-4o for simple requests.\\n* Use GPT-5.5 for complex reasoning or high-value users.\\n* Escalate to GPT-5.5 after GPT-4o uncertainty or validation failure.\\n* Use GPT-5.5 only for final review or critique.\\n\\n### Keep GPT-4o\\n\\nIf GPT-5.5 is only marginally better or not better on your task, stay with GPT-4o and revisit later.\\n\\n## Practical Evaluation Template\\n\\nUse a table like this:\\n\\n| Metric | GPT-4o | GPT-5.5 | Winner | Notes |\\n|---|---:|---:|---|---|\\n| Task success rate |  |  |  |  |\\n| Hallucination rate |  |  |  |  |\\n| Tool-call validity |  |  |  |  |\\n| JSON/schema validity |  |  |  |  |\\n| Human preference win rate |  |  |  |  |\\n| Cost per task |  |  |  |  |\\n| Cost per successful task |  |  |  |  |\\n| p95 latency |  |  |  |  |\\n| Timeout/retry rate |  |  |  |  |\\n| Safety suite pass rate |  |  |  |  |\\n\\n## Minimal Recommended Process\\n\\nIf you want the shortest reliable version:\\n\\n1. Build a representative eval set from real examples.\\n2. Define success criteria before running the test.\\n3. Run both models on the same inputs with the same pipeline.\\n4. Score outputs with deterministic validators where possible.\\n5. Use blind pairwise human or calibrated LLM judging for subjective cases.\\n6. Compare quality, cost, latency, and safety.\\n7. Check statistical significance and segment-level regressions.\\n8. Run shadow mode or a small A/B test before migrating.\\n\\nThat will tell you whether GPT-5.5 is actually better for your task, not just better in general.\", \"meta\": {\"promptTokens\": 8503, \"outputTokens\": 2787, \"reasoningTokens\": 0, \"elapsedS\": 49.8}}}, {\"question\": \"My agent occasionally returns invalid JSON despite using response_format. How do I make it 100% reliable?\", \"raw\": {\"text\": \"You can't guarantee 100% from text generation alone. Use structured outputs / strict JSON schema if available, validate and retry on parse failure, and keep schema simple.\", \"meta\": {\"promptTokens\": 374, \"outputTokens\": 37, \"reasoningTokens\": 0, \"elapsedS\": 2.0}}, \"adapted\": {\"text\": \"# Making Structured JSON Output Reliable in Agent Systems\\n\\nIf your agent occasionally returns invalid JSON despite using `response_format`, the issue is usually not that the schema is wrong. It is that structured-output constraints are being applied at only one layer of a multi-step, probabilistic system. In production, you should treat model JSON generation as **constrained but not sufficient** and add validation, repair, and execution safeguards around it.\\n\\nStrictly speaking, 100% reliable is not a realistic guarantee for any external model/API path because you can still see transport failures, truncation, tool errors, provider bugs, model refusals, or context-length failures. But you can make invalid JSON effectively non-impacting by designing the system so malformed output is detected, retried, repaired only when safe, and never consumed unchecked.\\n\\n## 1. First Clarify the Failure Mode\\n\\nBefore changing the architecture, determine what invalid JSON means in your logs.\\n\\nCommon cases:\\n\\n| Symptom | Likely cause | Fix |\\n|---|---|---|\\n| Markdown fences around JSON | Prompt/output style leakage | Stronger instruction + parser stripping only if safe |\\n| Trailing commentary after JSON | Model not fully constrained | Strict schema / no extra text / retry |\\n| Truncated JSON | max_tokens too low, timeout, context too long | Raise output budget, reduce context, detect finish_reason |\\n| Valid JSON but wrong schema | Schema too loose or post-parse validation absent | JSON Schema/Pydantic validation |\\n| Tool call args invalid | Tool schema mismatch or required-field pressure | Allow null/omission, validate before execution |\\n| Refusal text instead of JSON | Safety/refusal path not represented in schema | Add explicit refusal/error variant |\\n| Multiple JSON objects | Prompt ambiguity | Require exactly one top-level object |\\n\\nThe fix depends heavily on which bucket you are in. Truncation, for example, will not be fixed by better prompt wording.\\n\\n## 2. Use the Strongest Structured Output Mode Available\\n\\nThere is an important distinction between JSON-ish mode and schema-constrained structured output.\\n\\nIf you only instruct the model to return JSON or use a generic JSON response format, the model is usually constrained to produce syntactically valid JSON, but not necessarily JSON matching your business schema.\\n\\nPrefer a strict schema-backed mode where available.\\n\\nConceptually:\\n\\n```json\\n{\\n  \\\"type\\\": \\\"json_schema\\\",\\n  \\\"json_schema\\\": {\\n    \\\"name\\\": \\\"agent_result\\\",\\n    \\\"strict\\\": true,\\n    \\\"schema\\\": {\\n      \\\"type\\\": \\\"object\\\",\\n      \\\"additionalProperties\\\": false,\\n      \\\"properties\\\": {\\n        \\\"status\\\": {\\n          \\\"type\\\": \\\"string\\\",\\n          \\\"enum\\\": [\\\"success\\\", \\\"needs_clarification\\\", \\\"failed\\\"]\\n        },\\n        \\\"answer\\\": {\\n          \\\"type\\\": [\\\"string\\\", \\\"null\\\"]\\n        },\\n        \\\"citations\\\": {\\n          \\\"type\\\": \\\"array\\\",\\n          \\\"items\\\": { \\\"type\\\": \\\"string\\\" }\\n        },\\n        \\\"error\\\": {\\n          \\\"type\\\": [\\\"string\\\", \\\"null\\\"]\\n        }\\n      },\\n      \\\"required\\\": [\\\"status\\\", \\\"answer\\\", \\\"citations\\\", \\\"error\\\"]\\n    }\\n  }\\n}\\n```\\n\\nKey schema practices:\\n\\n* Use additionalProperties: false.\\n* Use enum for bounded states.\\n* Use type: [\\\"string\\\", \\\"null\\\"] when a field may be unavailable.\\n* Avoid overly complex deeply nested schemas if possible.\\n* Represent refusal/failure/clarification states explicitly.\\n* Do not make fields required if the model may not have the information to fill them truthfully.\\n* Prefer simple arrays/objects over free-form nested polymorphism unless necessary.\\n\\nWhy this helps: required fields with no valid value create pressure for the model to invent, omit, or escape the format. A schema with explicit failure states gives the model a valid path that is still machine-readable.\\n\\n## 3. Validate Server Output Before Use\\n\\nNever trust the model response directly, even with structured output enabled.\\n\\nYour runtime should have a hard validation gate:\\n\\n```python\\nimport json\\nfrom pydantic import BaseModel, ValidationError\\nfrom typing import Literal\\n\\nclass AgentResult(BaseModel):\\n    status: Literal[\\\"success\\\", \\\"needs_clarification\\\", \\\"failed\\\"]\\n    answer: str | None\\n    citations: list[str]\\n    error: str | None\\n\\ndef parse_agent_result(raw: str) -> AgentResult:\\n    data = json.loads(raw)\\n    return AgentResult.model_validate(data)\\n```\\n\\nThen:\\n\\n```python\\ntry:\\n    result = parse_agent_result(model_text)\\nexcept (json.JSONDecodeError, ValidationError) as e:\\n    # Do not use the output.\\n    # Retry, repair, or fail closed.\\n    handle_invalid_output(e, model_text)\\n```\\n\\nThis is the most important production rule: **invalid JSON should be impossible to execute against downstream systems**, even if it is still possible for the model to emit it.\\n\\n## 4. Retry with a Targeted Correction Prompt\\n\\nFor occasional invalid JSON, a single targeted retry often eliminates most failures.\\n\\nDo not simply resend the original prompt. Tell the model exactly what failed and require only corrected JSON.\\n\\nExample retry instruction:\\n\\n```text\\nYour previous response was invalid and could not be parsed as JSON.\\n\\nParser error:\\n<error>\\nExpecting ',' delimiter at line 12 column 4\\n</error>\\n\\nInvalid response:\\n<invalid_output>\\n...\\n</invalid_output>\\n\\nReturn ONLY a valid JSON object matching the schema.\\nDo not include markdown, comments, explanations, or extra text.\\n```\\n\\nUse a retry budget, for example:\\n\\n1. Original call.\\n2. Retry with validation error.\\n3. Optional repair call.\\n4. Fail closed with a structured internal error.\\n\\nDo not loop indefinitely.\\n\\n## 5. Handle Truncation Explicitly\\n\\nA very common cause of invalid JSON is that the model was cut off mid-object.\\n\\nLog and check:\\n\\n* finish_reason\\n* output token count\\n* context length\\n* timeout/client disconnects\\n* streaming termination behavior\\n\\nIf finish_reason indicates length or the stream ends early, do not attempt to parse as normal. Treat it as incomplete generation.\\n\\nMitigations:\\n\\n* Increase max_output_tokens.\\n* Ask for a smaller object.\\n* Remove unnecessary fields.\\n* Summarize or retrieve less context.\\n* Avoid asking for long free-form strings inside JSON.\\n* Split the task into multiple smaller structured calls.\\n\\nBad pattern:\\n\\n```json\\n{\\n  \\\"analysis\\\": \\\"Very long essay...\\\",\\n  \\\"items\\\": [...]\\n}\\n```\\n\\nBetter pattern:\\n\\n```json\\n{\\n  \\\"status\\\": \\\"success\\\",\\n  \\\"item_ids\\\": [\\\"a12\\\", \\\"b33\\\"],\\n  \\\"summary\\\": \\\"Short bounded summary.\\\"\\n}\\n```\\n\\nIf you need long prose, consider returning JSON metadata first, then generating prose separately.\\n\\n## 6. Be Careful with Streaming\\n\\nStreaming structured JSON is convenient but risky if your consumer tries to parse partial content.\\n\\nRules for streaming JSON:\\n\\n* Buffer the entire response before parsing.\\n* Do not parse partial chunks as complete JSON.\\n* Detect interrupted streams.\\n* Validate after the final chunk only.\\n* If the stream is interrupted, retry the whole request.\\n\\nIf you need incremental structured data, use a line-delimited/event format intentionally designed for streaming, not one giant JSON object that must be valid before it is complete.\\n\\n## 7. Separate Agent Reasoning from Final JSON\\n\\nAgents are especially prone to invalid JSON because they may interleave:\\n\\n* internal reasoning,\\n* tool observations,\\n* final answers,\\n* debug logs,\\n* natural-language explanations,\\n* tool call traces.\\n\\nDo not ask the same generation step to both think freely and produce strict JSON unless the API has a dedicated separation for hidden reasoning/final output.\\n\\nA reliable pattern:\\n\\n1. Agent performs reasoning/tool use internally.\\n2. Orchestrator collects final state.\\n3. Final formatter call converts known state into strict JSON.\\n4. Validate formatter output.\\n\\nThe formatter prompt should be boring:\\n\\n```text\\nConvert the provided final agent state into JSON matching the schema.\\nDo not solve the task again.\\nDo not add facts.\\nIf a value is missing, use null.\\nReturn only JSON.\\n```\\n\\nWhy this helps: the final step is no longer an open-ended agent loop. It is a constrained serialization task.\\n\\n## 8. Make the Schema Match Reality\\n\\nInvalid JSON often appears when the schema does not provide a valid representation for real outcomes.\\n\\nFor example, this schema is brittle:\\n\\n```json\\n{\\n  \\\"answer\\\": { \\\"type\\\": \\\"string\\\" },\\n  \\\"sources\\\": {\\n    \\\"type\\\": \\\"array\\\",\\n    \\\"items\\\": { \\\"type\\\": \\\"string\\\" }\\n  }\\n}\\n```\\n\\nWhat if the answer is unknown? What if there are no sources? What if the user asks something disallowed?\\n\\nBetter:\\n\\n```json\\n{\\n  \\\"type\\\": \\\"object\\\",\\n  \\\"additionalProperties\\\": false,\\n  \\\"properties\\\": {\\n    \\\"status\\\": {\\n      \\\"type\\\": \\\"string\\\",\\n      \\\"enum\\\": [\\\"answered\\\", \\\"unknown\\\", \\\"refused\\\", \\\"needs_clarification\\\"]\\n    },\\n    \\\"answer\\\": {\\n      \\\"type\\\": [\\\"string\\\", \\\"null\\\"]\\n    },\\n    \\\"sources\\\": {\\n      \\\"type\\\": \\\"array\\\",\\n      \\\"items\\\": { \\\"type\\\": \\\"string\\\" }\\n    },\\n    \\\"message_to_user\\\": {\\n      \\\"type\\\": \\\"string\\\"\\n    }\\n  },\\n  \\\"required\\\": [\\\"status\\\", \\\"answer\\\", \\\"sources\\\", \\\"message_to_user\\\"]\\n}\\n```\\n\\nThis gives the model legal outputs for edge cases instead of forcing it outside the structure.\\n\\n## 9. Avoid Prompt Patterns That Break JSON\\n\\nThese instructions increase invalid-output risk:\\n\\n```text\\nExplain your reasoning, then output JSON.\\nUse the following JSON format:\\n{ ... comments ... }\\nReturn a JSON object and include any caveats after it.\\n```\\n\\nPrefer:\\n\\n```text\\nReturn exactly one JSON object.\\nDo not wrap it in markdown.\\nDo not include comments.\\nDo not include text before or after the JSON.\\nAll strings must be valid JSON strings with escaped quotes/newlines.\\n```\\n\\nAlso avoid showing invalid JSON as an example. This includes:\\n\\n```text\\n{\\n  name: string, // bad: comments and unquoted keys\\n}\\n```\\n\\nUse valid examples only:\\n\\n```json\\n{\\n  \\\"name\\\": \\\"Alice\\\",\\n  \\\"status\\\": \\\"success\\\"\\n}\\n```\\n\\n## 10. Use Tool Calls for Actions, JSON for Data\\n\\nIf the JSON is used to trigger side effects, prefer tool/function calling with schema validation rather than parsing assistant text.\\n\\nFor example, instead of:\\n\\n```json\\n{\\n  \\\"action\\\": \\\"refund_user\\\",\\n  \\\"amount\\\": 100\\n}\\n```\\n\\nuse a tool:\\n\\n```json\\n{\\n  \\\"name\\\": \\\"refund_user\\\",\\n  \\\"parameters\\\": {\\n    \\\"type\\\": \\\"object\\\",\\n    \\\"additionalProperties\\\": false,\\n    \\\"properties\\\": {\\n      \\\"user_id\\\": { \\\"type\\\": \\\"string\\\" },\\n      \\\"amount_cents\\\": { \\\"type\\\": \\\"integer\\\" }\\n    },\\n    \\\"required\\\": [\\\"user_id\\\", \\\"amount_cents\\\"]\\n  }\\n}\\n```\\n\\nStill validate tool arguments before execution. Function calling reduces formatting risk, but it does not remove semantic risk.\\n\\n## 11. Add a Repair Layer, But Keep It Safe\\n\\nA JSON repair library can fix minor issues like trailing commas or markdown fences. However, be careful: automatic repair can silently change meaning.\\n\\nSafe repair policy:\\n\\n* Use repair only for syntactic issues.\\n* Validate against schema after repair.\\n* Log both original and repaired output.\\n* Never repair missing business-critical fields by guessing.\\n* Do not execute side effects from repaired JSON unless it passes strict validation.\\n\\nRecommended order:\\n\\n```text\\nraw output\\n-> parse\\n-> if parse fails, safe syntactic repair\\n-> parse repaired\\n-> schema validation\\n-> business validation\\n-> use\\n```\\n\\nBusiness validation means things like:\\n\\n* IDs exist.\\n* amounts are non-negative.\\n* cited source IDs are present in retrieved context.\\n* tool names are allowed.\\n* dates are within allowed range.\\n\\n## 12. Production Reliability Pattern\\n\\nA robust structured-output pipeline looks like this:\\n\\n```text\\nLLM call with strict schema\\n        |\\nCheck finish_reason / refusal / truncation\\n        |\\nParse JSON\\n        |\\nSchema validation\\n        |\\nBusiness-rule validation\\n        |\\nIf fail: targeted retry\\n        |\\nIf still fail: safe fallback object\\n        |\\nOnly then pass to downstream code\\n```\\n\\nFallback object example:\\n\\n```json\\n{\\n  \\\"status\\\": \\\"failed\\\",\\n  \\\"answer\\\": null,\\n  \\\"citations\\\": [],\\n  \\\"error\\\": \\\"The model response could not be parsed or validated.\\\"\\n}\\n```\\n\\nThis is how you approach 100% from the application's perspective: not by assuming the model never fails, but by making failures explicit, contained, and non-destructive.\\n\\n## 13. Checklist\\n\\nBefore deploying, verify:\\n\\n1. You are using schema-backed structured outputs, not only please return JSON.\\n2. additionalProperties: false is set where appropriate.\\n3. Optional/unknown/refusal states are represented in the schema.\\n4. You validate with json.loads plus JSON Schema/Pydantic.\\n5. You check finish_reason and handle truncation.\\n6. You buffer full streaming responses before parsing.\\n7. You retry with parser errors, but with a finite retry budget.\\n8. You fail closed with a structured fallback.\\n9. You separate agent reasoning/tool use from final JSON formatting.\\n10. You log invalid raw outputs for regression tests.\\n\\nYou probably cannot make the model itself 100% reliable, but you can make your system 100% reliable in the important sense: invalid JSON never reaches production logic unchecked.\", \"meta\": {\"promptTokens\": 8501, \"outputTokens\": 2816, \"reasoningTokens\": 0, \"elapsedS\": 53.2}}}, {\"question\": \"How should I architect a low-latency RAG system for customer support?\", \"raw\": {\"text\": \"Use embeddings for retrieval, cache common queries, precompute chunks, keep top_k small (3-5), use streaming, and choose a smaller model for generation.\", \"meta\": {\"promptTokens\": 369, \"outputTokens\": 36, \"reasoningTokens\": 0, \"elapsedS\": 5.0}}, \"adapted\": {\"text\": \"A low-latency RAG system for customer support should be architected around one principle: **do less work on the critical path**. Most latency problems come from doing too much retrieval, reranking, context construction, and generation after the user sends the message. The system should push as much work as possible offline, keep online retrieval narrow and predictable, and use a fast answer-generation path with graceful fallbacks.\\n\\nBelow is a practical architecture and the reasoning behind each layer.\\n\\n---\\n\\n# 1. Target Architecture\\n\\nA typical low-latency customer-support RAG stack should look like this:\\n\\n```text\\n                +------------------------+\\n                |  Docs / KB / Tickets   |\\n                |  Product data / CRM    |\\n                +-----------+------------+\\n                            |\\n                     Offline ingestion\\n                            |\\n                            v\\n        +------------------------------------+\\n        | Chunking, cleaning, metadata, ACLs |\\n        +-----------+------------------------+\\n                    |\\n                    v\\n        +------------------------------------+\\n        | Embeddings + sparse index + cache  |\\n        +-----------+------------------------+\\n                    |\\n                    v\\nUser --> Router --> Retrieval --> Rerank --> Context builder --> LLM --> Answer\\n```\\n\\nThe critical path should be:\\n\\n1. classify or route the query,\\n2. retrieve a small candidate set,\\n3. optionally rerank under a strict time budget,\\n4. build compact context,\\n5. generate with a fast model,\\n6. return a grounded answer or escalate.\\n\\n---\\n\\n# 2. Latency Budget\\n\\nStart by defining a latency budget instead of only optimizing after the fact.\\n\\nFor customer support, a reasonable target might be:\\n\\n| Stage | Target latency |\\n|---|---:|\\n| Request routing / auth / tenant lookup | 10\\u201330 ms |\\n| Query rewrite or intent classification | 0\\u2013150 ms |\\n| Retrieval | 30\\u2013150 ms |\\n| Reranking | 0\\u2013250 ms |\\n| Context assembly | 5\\u201330 ms |\\n| LLM time to first token | 300\\u2013900 ms |\\n| Full response generation | 1\\u20133 s |\\n| Total p50 | < 2 s |\\n| Total p95 | < 5 s |\\n\\nThe exact numbers depend on model choice and infrastructure, but the important point is that each stage needs a budget. Without explicit budgets, reranking, multi-query retrieval, or overly large context windows can silently dominate latency.\\n\\nTrack both:\\n\\n- **p50 latency**, because it represents the typical user experience.\\n- **p95/p99 latency**, because customer support systems are judged heavily by tail behavior.\\n\\n---\\n\\n# 3. Offline Ingestion Pipeline\\n\\nThe ingestion pipeline is where you buy back online latency.\\n\\n## A. Normalize and clean content\\n\\nCustomer-support documents usually contain:\\n\\n- duplicate articles,\\n- stale policy pages,\\n- region-specific variants,\\n- product-version-specific docs,\\n- internal-only notes,\\n- troubleshooting trees,\\n- support macros,\\n- historical tickets.\\n\\nClean these before indexing. Otherwise retrieval returns redundant or conflicting context, forcing the LLM to spend tokens resolving ambiguity.\\n\\n## B. Chunk intentionally\\n\\nChunking should match support-answer granularity. Avoid blindly splitting every 500 tokens.\\n\\nUse structure-aware chunking:\\n\\n- FAQ question + answer as one chunk,\\n- troubleshooting step group as one chunk,\\n- policy section as one chunk,\\n- API error code page by error code,\\n- product version or platform as metadata.\\n\\nA good support chunk should answer one narrow user question. If chunks are too large, retrieval becomes noisy. If chunks are too small, the LLM lacks enough local context and needs more chunks, increasing latency and token cost.\\n\\n## C. Attach metadata\\n\\nMetadata is critical for both relevance and latency.\\n\\nCommon fields:\\n\\n```json\\n{\\n  \\\"tenant_id\\\": \\\"acme\\\",\\n  \\\"product\\\": \\\"billing\\\",\\n  \\\"plan\\\": \\\"enterprise\\\",\\n  \\\"locale\\\": \\\"en-US\\\",\\n  \\\"region\\\": \\\"US\\\",\\n  \\\"doc_type\\\": \\\"faq\\\",\\n  \\\"version\\\": \\\"2025-01\\\",\\n  \\\"visibility\\\": \\\"public\\\",\\n  \\\"last_updated\\\": \\\"2025-02-14\\\",\\n  \\\"priority\\\": \\\"official\\\"\\n}\\n```\\n\\nThis lets you filter before vector search, which is faster and more accurate than retrieving globally and filtering later.\\n\\n## D. Precompute embeddings and summaries\\n\\nDo not embed documents at request time.\\n\\nPrecompute:\\n\\n- dense embeddings,\\n- sparse index terms,\\n- short chunk summaries,\\n- canonical questions for each chunk,\\n- trust/priority scores,\\n- freshness scores.\\n\\nFor common queries, precompute answer candidates or cache final responses where policy allows.\\n\\n---\\n\\n# 4. Retrieval Layer\\n\\nFor customer support, pure vector search is often insufficient. Users mention exact error codes, SKUs, invoice IDs, product names, and feature flags. Dense retrieval may miss those.\\n\\nUse **hybrid retrieval**:\\n\\n```text\\nDense vector search + sparse lexical search + metadata filtering\\n```\\n\\n## A. Dense retrieval\\n\\nDense embeddings are strong for semantic matches.\\n\\nUser asks: Why was I charged after cancelling?\\n\\nRelevant doc: Subscription renewals may occur if cancellation happens after the billing cutoff.\\n\\nDense retrieval helps bridge wording differences.\\n\\n## B. Sparse retrieval\\n\\nSparse search, such as BM25 or keyword indexing, is important for:\\n\\n- error codes,\\n- product names,\\n- exact policy terms,\\n- feature names,\\n- account states,\\n- API endpoint names.\\n\\nThis should hit exact matches. Dense retrieval alone may not reliably preserve identifiers like ERR_BILLING_4027.\\n\\n## C. Metadata prefiltering\\n\\nApply filters before retrieval when possible:\\n\\n```text\\ntenant_id = current tenant\\nlocale = user locale\\nvisibility in [public, customer_visible]\\nproduct = detected product\\nregion = user region\\n```\\n\\nThis reduces candidate volume and avoids leaking irrelevant or unauthorized content.\\n\\n## D. Keep top-k small\\n\\nA common latency failure is retrieving too much.\\n\\nExample online retrieval plan:\\n\\n```text\\ndense top_k = 20\\nsparse top_k = 20\\nmerge/deduplicate = 30 candidates\\nrerank to top 4-8 chunks\\n```\\n\\nDo not pass 30 chunks to the LLM unless absolutely necessary. It increases latency and often lowers answer quality by introducing conflicting evidence.\\n\\n---\\n\\n# 5. Query Router\\n\\nNot every customer-support question needs RAG.\\n\\nAdd a lightweight router before retrieval:\\n\\n```text\\nInput user message\\n  - account-specific?       -> tool/API lookup + RAG\\n  - policy/doc question?    -> RAG\\n  - simple greeting?        -> no RAG\\n  - unsafe/security issue?  -> policy path/escalation\\n  - angry/high-risk?        -> human handoff or careful mode\\n  - known FAQ?              -> cached answer\\n```\\n\\nThis improves latency because many messages do not require full retrieval.\\n\\n## Routing decisions to include\\n\\n- Is this a knowledge-base question?\\n- Does it require account data?\\n- Which product area?\\n- Which locale?\\n- Is this a high-risk topic, such as billing, legal, medical, or security?\\n- Should the system escalate?\\n\\nUse a fast model, rules, or a small classifier. The router should be cheap and bounded.\\n\\n---\\n\\n# 6. Reranking Strategy\\n\\nReranking can improve quality but often hurts latency. Use it selectively.\\n\\n## Recommended pattern\\n\\n1. Retrieve candidates using hybrid search.\\n2. If confidence is high, skip reranking.\\n3. If confidence is medium or candidates conflict, rerank.\\n4. Apply a strict time budget.\\n\\n```text\\nif top_score > threshold and lexical_exact_match:\\n    skip rerank\\nelse:\\n    rerank top 20 with fast cross-encoder or small LLM\\n```\\n\\nWhy: the highest-quality reranker is not always worth the extra latency on easy queries. Customer support traffic usually has many repetitive, easy intents.\\n\\n## Reranker output should be structured\\n\\nHave the reranker return:\\n\\n```json\\n{\\n  \\\"chunk_id\\\": \\\"doc_123#section_4\\\",\\n  \\\"relevance\\\": 0.91,\\n  \\\"reason\\\": \\\"Matches cancellation billing cutoff policy\\\",\\n  \\\"risk\\\": \\\"billing_policy\\\"\\n}\\n```\\n\\nStructured outputs make it easier to debug retrieval failures and enforce thresholds.\\n\\n---\\n\\n# 7. Context Construction\\n\\nContext construction is not just concatenation. It is relevance compression.\\n\\n## A. Use a token budget\\n\\nSet a hard context budget, for example:\\n\\n```text\\nsystem + developer instructions: 800 tokens\\nconversation summary: 400 tokens\\nretrieved context: 1,500 tokens\\ntool/account data: 400 tokens\\nanswer budget: 500 tokens\\n```\\n\\nThis prevents one verbose document from crowding out everything else.\\n\\n## B. Prefer fewer, better chunks\\n\\nFor most support answers, 3-6 chunks is enough.\\n\\nPass:\\n\\n- title,\\n- source URL or article ID,\\n- relevant excerpt,\\n- last updated timestamp,\\n- permissions/visibility,\\n- chunk text.\\n\\nClear source delimiters reduce prompt injection risk and make citations easier.\\n\\n## C. Resolve conflicts before generation\\n\\nIf two documents conflict, do not just pass both and hope the model chooses correctly.\\n\\nUse precedence rules:\\n\\n```text\\nofficial policy > support macro > historical ticket\\nnewer doc > older doc\\ntenant-specific doc > generic doc\\nregion-specific doc > global doc\\n```\\n\\nThis should happen before the LLM call.\\n\\n---\\n\\n# 8. Model Strategy\\n\\nLow latency usually requires model specialization.\\n\\n## A. Use smaller models for routing and classification\\n\\nDo not use your largest model to decide whether a message is about billing or onboarding. Use a small model or rules.\\n\\n## B. Use a fast generation model for the answer\\n\\nFor support, the answer is usually grounded in retrieved text. You often do not need the largest reasoning model unless the query requires complex multi-step diagnosis.\\n\\nPattern:\\n\\n```text\\nrouter: small/fast model\\nretrieval: vector DB + BM25\\nreranker: optional small cross-encoder\\nanswer: fast general model\\nescalation/high-risk: stronger model or human\\n```\\n\\n## C. Stream responses\\n\\nStreaming does not reduce total compute time, but it improves perceived latency because the user sees the answer begin earlier.\\n\\nTarget time-to-first-token separately from full completion time.\\n\\n---\\n\\n# 9. Caching\\n\\nCaching is one of the highest-impact latency tools in support.\\n\\n## A. Cache embeddings for repeated queries\\n\\nNormalize user queries:\\n\\n- lowercase,\\n- remove punctuation where safe,\\n- normalize product names,\\n- strip account-specific IDs,\\n- detect locale.\\n\\nCache query embeddings for repeated or near-repeated questions.\\n\\n## B. Cache retrieval results\\n\\nFor common questions like how do I reset my password or why was I charged, cache top chunk IDs. Invalidate this cache when relevant docs change.\\n\\n## C. Cache final answers carefully\\n\\nFinal-answer caching is useful for generic FAQ answers, but risky for account-specific or policy-sensitive responses.\\n\\nSafe to cache:\\n\\n- public how-to answers,\\n- static troubleshooting steps,\\n- generic product explanations.\\n\\nDo not blindly cache:\\n\\n- account-specific billing answers,\\n- user-specific entitlement answers,\\n- legal or compliance-sensitive responses,\\n- answers containing PII.\\n\\nUse cache keys that include tenant_id, locale, product, doc_version_hash, and query_normalized. This avoids serving stale or cross-tenant content.\\n\\n---\\n\\n# 10. Tool/API Integration for Account-Specific Support\\n\\nMany customer-support questions cannot be answered from documents alone.\\n\\nRAG can explain billing policy, but the agent also needs account data for questions like why was I charged $49 yesterday.\\n\\nArchitecture:\\n\\n```text\\nUser question\\n  - Retrieve policy docs\\n  - Fetch account/billing events\\n  - Combine evidence\\n  - Generate answer with citations and account facts\\n```\\n\\nImportant safeguards:\\n\\n- tool calls must be permissioned,\\n- only fetch minimum necessary fields,\\n- redact sensitive fields before passing to the model,\\n- include structured account facts separately from document context,\\n- require escalation for disputed charges or high-risk account actions.\\n\\nExample account context:\\n\\n```json\\n{\\n  \\\"subscription_status\\\": \\\"active\\\",\\n  \\\"last_invoice_amount\\\": \\\"$49.00\\\",\\n  \\\"last_invoice_date\\\": \\\"2026-05-02\\\",\\n  \\\"cancellation_date\\\": null,\\n  \\\"plan\\\": \\\"Pro Monthly\\\"\\n}\\n```\\n\\nKeep this compact. Do not dump full CRM records into the prompt.\\n\\n---\\n\\n# 11. Grounding and Citation Requirements\\n\\nFor support, the system should be able to say where the answer came from.\\n\\nIn the generation prompt, require:\\n\\n- answer only from retrieved sources and authorized account facts,\\n- cite article IDs or source URLs,\\n- say you do not have enough information when context is insufficient,\\n- escalate when policy requires it.\\n\\nThis reduces hallucination because the model is operating under a closed-world assumption.\\n\\n---\\n\\n# 12. Failure Modes and Fallbacks\\n\\nA support RAG system should fail safely.\\n\\n## A. Low retrieval confidence\\n\\nIf retrieval confidence is low, ask a clarifying question, escalate to a human, or provide a generic help path without claiming certainty. Do not force an answer.\\n\\n## B. Conflicting sources\\n\\nIf sources conflict, use precedence rules, escalate, or say the available documentation is inconsistent.\\n\\n## C. Missing account data\\n\\nIf account API fails, explain that account-specific details are unavailable, provide general policy, and offer handoff or retry.\\n\\n## D. High-risk topics\\n\\nAutomatically escalate or require confirmation for:\\n\\n- refunds,\\n- cancellations,\\n- account deletion,\\n- security incidents,\\n- legal/compliance issues,\\n- medical or financial advice if applicable.\\n\\n---\\n\\n# 13. Observability\\n\\nLow-latency RAG systems require tracing at every stage.\\n\\nLog:\\n\\n```json\\n{\\n  \\\"request_id\\\": \\\"abc123\\\",\\n  \\\"tenant_id\\\": \\\"acme\\\",\\n  \\\"query\\\": \\\"why was I charged after canceling\\\",\\n  \\\"route\\\": \\\"billing_policy\\\",\\n  \\\"retrieval_latency_ms\\\": 82,\\n  \\\"rerank_latency_ms\\\": 0,\\n  \\\"llm_ttft_ms\\\": 640,\\n  \\\"llm_total_ms\\\": 2100,\\n  \\\"total_latency_ms\\\": 2380,\\n  \\\"retrieved_chunk_ids\\\": [\\\"billing_cancel_042\\\", \\\"refund_policy_019\\\"],\\n  \\\"used_chunk_ids\\\": [\\\"billing_cancel_042\\\"],\\n  \\\"retrieval_scores\\\": [0.87, 0.72],\\n  \\\"cache_hit\\\": false,\\n  \\\"escalated\\\": false\\n}\\n```\\n\\nTrack end-to-end p50/p95/p99 latency, retrieval latency, reranker latency, LLM time to first token, LLM total generation time, cache hit rate, retrieval hit rate, answer acceptance rate, escalation rate, hallucination rate, and cost per resolved ticket.\\n\\nWithout this, you will not know whether latency is caused by retrieval, model generation, tool calls, or network overhead.\\n\\n---\\n\\n# 14. Evaluation\\n\\nEvaluate retrieval and answer quality separately.\\n\\n## Retrieval metrics\\n\\nUse a labeled dataset of support questions and relevant articles. Track Recall@k, MRR, nDCG, exact article hit rate, and retrieval latency.\\n\\nFor support, Recall@5 or Recall@10 is often more important than Recall@50, because you cannot pass 50 documents to the model in a low-latency system.\\n\\n## Answer metrics\\n\\nUse human review or calibrated LLM-as-judge. Track correctness, groundedness, citation accuracy, helpfulness, policy compliance, escalation correctness, and tone.\\n\\n## End-to-end metrics\\n\\nTrack containment rate, human handoff rate, first-contact resolution, average handle time, customer satisfaction, cost per resolved issue, and p95 latency.\\n\\nDo not optimize only for containment. A bot that refuses or gives shallow answers may have low cost but poor customer experience.\\n\\n---\\n\\n# 15. Practical Default Configuration\\n\\nA strong starting point:\\n\\n```text\\nIngestion:\\n- structure-aware chunks\\n- 300-800 token chunks depending on doc type\\n- metadata: tenant, locale, product, region, visibility, version, updated_at\\n- precomputed dense embeddings\\n- BM25/sparse index\\n\\nRetrieval:\\n- metadata prefilter\\n- dense top_k=20\\n- sparse top_k=20\\n- merge and dedupe to 30\\n- rerank only when needed\\n- final context: 4-6 chunks\\n\\nGeneration:\\n- fast model\\n- temperature 0-0.3\\n- streaming enabled\\n- grounded-answer prompt\\n- citations required\\n- max output tokens capped\\n\\nLatency:\\n- p50 target < 2s\\n- p95 target < 5s\\n- retrieval budget < 150ms\\n- reranking budget < 250ms\\n- cache common FAQs\\n\\nSafety:\\n- ACL filters before retrieval\\n- no cross-tenant cache leakage\\n- escalation paths for high-risk issues\\n- unsupported-answer fallback\\n```\\n\\n---\\n\\n# Summary\\n\\nFor a low-latency customer-support RAG system:\\n\\n1. Push work offline: chunk, clean, embed, summarize, and index ahead of time.\\n2. Use hybrid retrieval with metadata filtering.\\n3. Keep top-k small and rerank selectively.\\n4. Route simple or cached queries away from full RAG.\\n5. Use compact context, strict token budgets, and fast answer models.\\n6. Stream responses for better perceived latency.\\n7. Integrate account APIs separately from document retrieval.\\n8. Require grounding and citations.\\n9. Add safe fallbacks for low confidence or high-risk requests.\\n10. Instrument every stage with latency and quality metrics.\", \"meta\": {\"promptTokens\": 8496, \"outputTokens\": 3967, \"reasoningTokens\": 0, \"elapsedS\": 82.3}}}, {\"question\": \"What's the difference between using prompt caching vs. fine-tuning for repeated context?\", \"raw\": {\"text\": \"Prompt caching reduces cost/latency for repeated prefixes; fine-tuning teaches behavior/style. Don't fine-tune to store facts.\", \"meta\": {\"promptTokens\": 369, \"outputTokens\": 29, \"reasoningTokens\": 0, \"elapsedS\": 2.6}}, \"adapted\": {\"text\": \"Prompt caching and fine-tuning solve different problems that can look superficially similar because both are used when the same information appears repeatedly. The key distinction is:\\n\\n**Prompt caching reduces the cost/latency of reusing repeated prompt tokens. Fine-tuning changes the model's behavior or knowledge distribution so you do not need to keep instructing it the same way.**\\n\\nThey are not interchangeable.\\n\\n---\\n\\n## 1. Prompt Caching\\n\\nPrompt caching is an inference-time optimization. You still send the repeated context in the prompt, but the provider can reuse previously processed prefix tokens, reducing latency and/or cost for that repeated portion.\\n\\n### What It Is Good For\\n\\nUse prompt caching when you have a large, stable prefix that is needed at runtime, such as:\\n\\n* Long system prompts\\n* Tool definitions\\n* Policy documents\\n* Product documentation excerpts\\n* Few-shot examples\\n* Long instructions reused across many requests\\n* Multi-turn conversations with a stable prefix\\n\\nThe model still has access to the exact text. That is important: prompt caching does not teach the model the content. It simply avoids recomputing the same prefix every time.\\n\\n### Benefits\\n\\n* **Preserves exact context.** The model can quote or reason over the actual supplied text.\\n* **Low risk.** You are not changing model weights or behavior.\\n* **Easy to iterate.** Update the prompt/context and the next request reflects it.\\n* **Useful for frequently changing information.** If policies change weekly, caching is usually safer than fine-tuning.\\n* **Works well with retrieval.** You can cache the stable prefix and still append dynamic retrieved chunks.\\n\\n### Limitations\\n\\n* **You still need to send the context.** Caching reduces cost/latency for eligible repeated tokens, but the context remains part of the prompt design.\\n* **It does not improve behavior by itself.** If the model misunderstands your task, caching will not fix that.\\n* **It does not compress knowledge into the model.** If the context is omitted later, the model will not reliably remember it.\\n* **Cache eligibility depends on provider mechanics.** Usually the repeated content must appear as a stable prefix. Small changes early in the prompt may reduce cache hits.\\n\\n### Best Fit\\n\\nPrompt caching is best when the repeated context is large, stable across many requests, needed verbatim or precisely, updated often enough that retraining would be inconvenient, or more reference material than behavioral pattern.\\n\\n---\\n\\n## 2. Fine-Tuning\\n\\nFine-tuning is a training-time customization technique. You provide examples that update the model's behavior so it becomes more likely to respond in a desired way.\\n\\nFine-tuning is usually best for repeated **behavior**, not repeated **reference context**.\\n\\n### What It Is Good For\\n\\nUse fine-tuning when you want the model to consistently learn patterns such as:\\n\\n* Output format\\n* Tone and style\\n* Domain-specific classification behavior\\n* Tool selection patterns\\n* Routing decisions\\n* Extraction conventions\\n* Repeated task transformations\\n* Handling edge cases in a consistent way\\n\\n### Benefits\\n\\n* **Improves consistency for repeated tasks.**\\n* **Can reduce prompt length.** You may not need extensive few-shot examples or elaborate formatting instructions.\\n* **Can improve adherence to domain-specific labels or style.**\\n* **Can reduce latency indirectly** by allowing shorter prompts.\\n* **Useful when behavior must be stable at scale.**\\n\\n### Limitations\\n\\n* **Not reliable as a knowledge database.** Fine-tuning does not guarantee exact recall of facts, policies, prices, or documents.\\n* **Harder to update.** If the underlying information changes, you may need a new training run.\\n* **Requires high-quality examples.** Bad or inconsistent training data will teach bad or inconsistent behavior.\\n* **Can overfit.** The model may learn patterns too narrowly if the training set is not representative.\\n* **Does not guarantee factual grounding.** If you need answers grounded in current documents, use retrieval or prompt context.\\n\\n### Best Fit\\n\\nFine-tuning is best when the repeated context is actually a behavior pattern, a style guide, a classification or extraction convention, a tool-use policy, a formatting requirement, a stable taxonomy, or a repetitive workflow with many examples.\\n\\n---\\n\\n## 3. The Core Difference\\n\\n| Dimension | Prompt Caching | Fine-Tuning |\\n|---|---|---|\\n| Primary purpose | Reduce cost/latency for repeated prompt prefixes | Improve model behavior on repeated tasks |\\n| When applied | At inference time | Before inference, during training |\\n| Does it change model weights? | No | Yes |\\n| Does model still see the text? | Yes | Not unless you include it |\\n| Best for | Repeated documents, tool schemas, long instructions, static prefixes | Repeated formats, style, classification, extraction, tool-use patterns |\\n| Handles changing information well? | Yes | Poorly, unless retrained |\\n| Good for exact factual recall? | Yes, because facts are in prompt | Usually no |\\n| Reduces prompt length? | Not necessarily | Often yes |\\n| Main risk | Cache misses due to prompt changes | Learning wrong behavior or stale facts |\\n\\n---\\n\\n## 4. Rule of Thumb\\n\\nAsk this question: do you need the model to use this exact information, or do you need it to behave a certain way?\\n\\nIf you need exact information, use prompt context, ideally with prompt caching or retrieval.\\n\\nIf you need consistent behavior, consider fine-tuning.\\n\\n### Use Prompt Caching When\\n\\nYou repeatedly include large reference material the model needs to inspect, such as refund policies, tool definitions, contracts, or compliance rules.\\n\\n### Use Fine-Tuning When\\n\\nYou repeatedly instruct the model on behavioral patterns, such as always answer in this JSON shape, classify using these labels, use this tone, or extract these fields according to this convention.\\n\\n---\\n\\n## 5. Common Mistake: Fine-Tuning on Documents\\n\\nA frequent error is trying to fine-tune a model on a large body of documentation so it knows the docs.\\n\\nThis is usually the wrong tool.\\n\\nFine-tuning does not make the model a reliable document store. It may absorb general patterns or terminology, but it will not guarantee exact recall, currentness, citations, faithfulness to source text, or correct handling of changed policies.\\n\\nFor documentation, policies, product catalogs, manuals, or knowledge bases, prefer retrieval-augmented generation, prompt context, prompt caching for stable prefixes, or tool calls to authoritative systems.\\n\\nFine-tuning can still help the model **use** retrieved documents better, but it should not usually replace retrieval.\\n\\n---\\n\\n## 6. Combined Pattern: Use Both\\n\\nIn mature systems, prompt caching and fine-tuning are often complementary.\\n\\nFine-tune the model to follow your support tone, produce consistent JSON, classify ticket types, and call tools correctly.\\n\\nUse prompt caching for the stable system prompt, tool definitions, policy instructions, and few-shot examples that remain useful.\\n\\nUse retrieval for customer-specific data, current product docs, changing policy text, and account state.\\n\\nThis gives you lower cost/latency for stable context, better behavioral consistency, and grounding in current information.\\n\\n---\\n\\n## 7. Practical Decision Checklist\\n\\nChoose **prompt caching** if the repeated content is long, the model needs exact access to it, the content changes periodically, you already have good behavior with prompting, and your main pain is cost or latency.\\n\\nChoose **fine-tuning** if you have many high-quality examples, the task is repeated at scale, the desired behavior is stable, prompting works but is verbose or inconsistent, and your main pain is output consistency or format adherence.\\n\\nAvoid fine-tuning if the information changes frequently, you need exact factual recall, you do not have clean labeled examples, or the issue is simply that your prompt is long and expensive.\\n\\n---\\n\\n## Bottom Line\\n\\nPrompt caching is an optimization for **reusing context**. Fine-tuning is a method for **teaching behavior**.\\n\\nIf the repeated material is reference text the model must rely on, keep it in the prompt and use caching or retrieval. If the repeated material is a pattern of how the model should respond, fine-tuning may be appropriate.\", \"meta\": {\"promptTokens\": 8496, \"outputTokens\": 2015, \"reasoningTokens\": 0, \"elapsedS\": 41.1}}}]") as DemoEntry[];

// ---------------------------------------------------------------------------
// Static corpus items for the Corpus Inspector
// ---------------------------------------------------------------------------

const RAW_CORPUS: CorpusItem[] = [
  { prompt: "What is a language model?", completion: "A language model is a statistical model that assigns probabilities to sequences of words." },
  { prompt: "What is temperature in an LLM?", completion: "Temperature controls the randomness of the model's output. Higher values produce more varied responses." },
  { prompt: "What is a token?", completion: "A token is the basic unit of text that a language model processes, roughly corresponding to a word or sub-word." },
  { prompt: "Explain attention mechanism.", completion: "The attention mechanism allows the model to weigh the relevance of each input token when producing each output token." },
  { prompt: "What is fine-tuning?", completion: "Fine-tuning adapts a pre-trained model to a specific task by continuing training on a task-specific dataset." },
  { prompt: "What is RLHF?", completion: "Reinforcement Learning from Human Feedback trains a reward model on human preferences, then uses it to steer the LLM." },
  { prompt: "What is a system prompt?", completion: "A system prompt is an instruction given to the model at the start of a conversation that sets its behaviour and persona." },
  { prompt: "What is RAG?", completion: "Retrieval-Augmented Generation augments a model's response with documents retrieved from an external knowledge base." },
  { prompt: "What is top-p sampling?", completion: "Top-p (nucleus) sampling restricts the next token to the smallest set whose cumulative probability exceeds p." },
  { prompt: "What are embeddings?", completion: "Embeddings are dense vector representations of text that capture semantic meaning." },
  { prompt: "What is a context window?", completion: "The context window is the maximum number of tokens a model can attend to in a single forward pass." },
  { prompt: "What is hallucination?", completion: "Hallucination refers to a model generating confident but factually incorrect or fabricated information." },
  { prompt: "What is chain-of-thought?", completion: "Chain-of-thought prompting encourages the model to produce intermediate reasoning steps before a final answer." },
  { prompt: "What is a benchmark?", completion: "A benchmark is a standardised evaluation dataset used to measure model performance on a specific task or capability." },
  { prompt: "What is prompt engineering?", completion: "Prompt engineering is the practice of designing inputs to elicit desired behaviour from a language model." },
];

const ADAPTED_CORPUS: CorpusItem[] = [
  {
    prompt: "What is a language model?",
    completion: "A language model is a probabilistic function over token sequences. Modern large language models (LLMs) use transformer architectures to learn these distributions from vast text corpora, enabling generation, classification, and reasoning tasks.",
    reasoning: "I need to define the term precisely, anchor it to the modern transformer paradigm, and enumerate its primary applications to give the reader actionable context beyond a textbook definition.",
  },
  {
    prompt: "What is temperature in an LLM?",
    completion: "Temperature is a scalar that divides the model's logit vector before the softmax, effectively sharpening (T < 1) or flattening (T > 1) the probability distribution. Use T near 0 for factual recall, T near 0.7 for balanced creative tasks, and T > 1 sparingly as it can degrade coherence.",
    reasoning: "The user likely wants both a mathematical grounding and practical guidance. I'll explain the logit-scaling mechanism, then map temperature ranges to use cases.",
  },
  {
    prompt: "What is a token?",
    completion: "A token is the atomic unit of a model's vocabulary, typically a sub-word segment produced by byte-pair encoding (BPE) or SentencePiece. One English word averages roughly 1.3 tokens; code and non-Latin scripts tend to fragment more. Token count directly drives API cost and context-window utilisation.",
    reasoning: "Defining 'token' requires covering tokenisation algorithms, typical token-to-word ratios, and practical cost implications, otherwise the answer is not actionable for a developer.",
  },
  {
    prompt: "Explain attention mechanism.",
    completion: "Attention computes a weighted sum of value vectors, where weights are derived from the dot-product similarity of a query against a set of keys (scaled by the square root of d_k and softmax-normalised). Multi-head attention runs this in parallel across H subspaces, allowing the model to attend to different structural features simultaneously.",
    reasoning: "A correct explanation must state the Q-K-V formalism, the scaling factor, and multi-head parallelism. I'll use precise mathematical language while keeping it readable.",
  },
  {
    prompt: "What is fine-tuning?",
    completion: "Fine-tuning continues gradient updates on a pre-trained model using a task-specific dataset. Key considerations: learning rate (typically 10 to 100 times lower than pre-training), dataset size (hundreds to millions of examples), and regularisation (LoRA, dropout, weight decay) to prevent catastrophic forgetting.",
    reasoning: "The answer should go beyond 'training on task data' and cover the practical hyperparameter decisions that distinguish successful from unsuccessful fine-tuning runs.",
  },
  {
    prompt: "What is RLHF?",
    completion: "RLHF (Reinforcement Learning from Human Feedback) involves three stages: (1) supervised fine-tuning on demonstrations, (2) training a reward model on ranked human preference pairs, and (3) optimising the policy via PPO against the reward model with a KL-divergence penalty to prevent reward hacking.",
    reasoning: "RLHF is frequently misunderstood as 'human rating'. I need to surface the three-stage pipeline and the KL penalty, which is critical for understanding why RLHF doesn't simply maximise human scores.",
  },
  {
    prompt: "What is a system prompt?",
    completion: "A system prompt is a privileged instruction block processed before the conversation turn, used to define the model's persona, output format constraints, safety guardrails, and contextual grounding. It is structurally separate from user turns and, in most APIs, given higher attention weight.",
    reasoning: "Beyond defining system prompts, I should clarify their structural privilege in the attention hierarchy and enumerate their practical uses: persona, format, safety, and context.",
  },
  {
    prompt: "What is RAG?",
    completion: "RAG (Retrieval-Augmented Generation) dynamically injects retrieved documents into the model's context at inference time, enabling knowledge that extends beyond the training cutoff without retraining. The pipeline: query to embedding to vector search to top-k passages to prompt construction to generation.",
    reasoning: "RAG answers a specific need: how do you give a frozen model access to new or proprietary knowledge? I'll describe the full inference-time pipeline so a developer can implement it.",
  },
  {
    prompt: "What is top-p sampling?",
    completion: "Top-p (nucleus) sampling dynamically truncates the vocabulary to the smallest subset whose cumulative softmax probability meets or exceeds p, then resamples from this nucleus. Unlike top-k, the nucleus adapts to the distribution's entropy, narrow for confident predictions and wide for uncertain ones. Typical values: p = 0.9 to 0.95.",
    reasoning: "The key insight that distinguishes top-p from top-k is the adaptive nucleus size. I'll make this the centrepiece of the explanation.",
  },
  {
    prompt: "What are embeddings?",
    completion: "Embeddings map discrete tokens (or sequences) into a continuous vector space where geometric proximity reflects semantic similarity. They are produced by the encoder layers of transformer models. Applications include semantic search (approximate nearest-neighbor over embedding space), clustering, classification, and as input features to downstream models.",
    reasoning: "Embeddings are abstract; grounding them in their geometric interpretation and listing practical applications makes the concept immediately actionable.",
  },
  {
    prompt: "What is a context window?",
    completion: "The context window defines the maximum token span a model can condition on in a single forward pass. Tokens beyond this limit are truncated. Modern models support 128k to 1M token windows, but empirical research shows attention degrades for tokens beyond the first 8k to 16k in many architectures (the lost-in-the-middle phenomenon).",
    reasoning: "I must distinguish the architectural limit from the effective limit. The lost-in-the-middle finding is critical for practitioners designing RAG or long-context applications.",
  },
  {
    prompt: "What is hallucination?",
    completion: "Hallucination occurs when a model generates text that is fluent and confident but factually incorrect, unverifiable, or internally contradictory. It arises from the model's optimisation objective (next-token prediction) rewarding fluency independent of factuality. Mitigations include RAG, uncertainty calibration, and chain-of-thought verification.",
    reasoning: "The root cause (optimisation objective) is often omitted in brief definitions. Including it gives practitioners insight into why mitigations work.",
  },
  {
    prompt: "What is chain-of-thought?",
    completion: "Chain-of-thought (CoT) prompting elicits step-by-step reasoning from a model before it produces a final answer. It was shown by Wei et al. (2022) to dramatically improve performance on arithmetic, symbolic, and commonsense tasks, particularly in models with 100B or more parameters. Zero-shot CoT uses the trigger phrase 'Let's think step by step.'",
    reasoning: "CoT needs both a mechanism explanation and empirical grounding. I'll cite the seminal paper, note the scale threshold, and mention zero-shot CoT for completeness.",
  },
  {
    prompt: "What is a benchmark?",
    completion: "A benchmark is a curated dataset with a defined metric for measuring a specific model capability. Good benchmarks are contamination-resistant (not leaked into training data), diverse (covering edge cases), and reproducible. Common LLM benchmarks: MMLU, HumanEval, GSM8K, HellaSwag, BIG-Bench.",
    reasoning: "A useful benchmark definition must cover the quality criteria and list concrete examples so practitioners know what to look for in evaluation reports.",
  },
  {
    prompt: "What is prompt engineering?",
    completion: "Prompt engineering is the systematic design of inputs (instructions, examples, formatting, and context) to elicit desired behaviour from a language model without modifying its weights. It includes techniques such as few-shot prompting, chain-of-thought, role assignment, and output format specification. It is distinct from fine-tuning in that it operates at inference time only.",
    reasoning: "I should enumerate the main techniques and draw the boundary with fine-tuning, as this is a frequent source of confusion for practitioners deciding which approach to take.",
  },
];

// ---------------------------------------------------------------------------
// Utility: simulate streaming animation
// ---------------------------------------------------------------------------

type StreamState = {
  rawDisplayed: string;
  adaptedDisplayed: string;
  rawDone: boolean;
  adaptedDone: boolean;
  running: boolean;
};

// Card thinking/waiting phase
type ThinkingState = {
  raw: boolean;
  adapted: boolean;
};

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function MetaFooter({
  meta,
  shots,
  isLive,
  liveElapsedS,
  liveDone,
}: {
  meta: Meta | null;
  shots: string;
  isLive?: boolean;
  liveElapsedS?: number;
  liveDone?: boolean;
}) {
  if (isLive) {
    return (
      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-3 border-t border-border text-xs text-muted-foreground font-mono">
        <span>{liveDone ? `${(liveElapsedS ?? 0).toFixed(1)}s` : `${(liveElapsedS ?? 0).toFixed(1)}s…`}</span>
        <span className="ml-auto">{liveDone ? "Stream complete" : "Receiving stream\u2026"}</span>
      </div>
    );
  }
  if (!meta) return null;
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-3 border-t border-border text-xs text-muted-foreground font-mono">
      <span>{meta.promptTokens} prompt tk</span>
      <span>{meta.outputTokens} output tk</span>
      {meta.reasoningTokens > 0 && (
        <span>{meta.reasoningTokens} reasoning tk</span>
      )}
      <span>{meta.elapsedS.toFixed(1)}s</span>
      <span className="ml-auto">{shots}</span>
    </div>
  );
}

function ThinkingDots() {
  return (
    <div className="flex items-center gap-1.5 py-2">
      <span className="text-muted-foreground text-sm italic">Thinking</span>
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="inline-block w-1.5 h-1.5 rounded-full bg-muted-foreground opacity-40"
            style={{ animation: `pulse 1.2s ease-in-out ${i * 0.3}s infinite` }}
          />
        ))}
      </span>
      <style>{`@keyframes pulse{0%,100%{opacity:0.2}50%{opacity:1}}`}</style>
    </div>
  );
}

function LiveBadge() {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-widest uppercase text-emerald-600">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
      </span>
      Live GPT-5.5
    </div>
  );
}

function CachedBadge() {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-widest uppercase text-muted-foreground">
      <span className="inline-flex h-2 w-2 rounded-full bg-muted-foreground/50" />
      Cached
    </div>
  );
}

function StreamingCard({
  label,
  sublabel,
  accentClass,
  borderClass,
  labelColorClass,
  displayed,
  done,
  thinking,
  meta,
  shots,
  idle,
  isLive,
  liveElapsedS,
  liveDone,
}: {
  label: string;
  sublabel?: string;
  accentClass: string;
  borderClass: string;
  labelColorClass: string;
  displayed: string;
  done: boolean;
  thinking: boolean;
  meta: Meta | null;
  shots: string;
  idle: boolean;
  isLive?: boolean;
  liveElapsedS?: number;
  liveDone?: boolean;
}) {
  return (
    <Card className={`flex flex-col border-border shadow-sm ${accentClass}`}>
      <CardHeader className={`pb-2 border-l-4 ${borderClass} pl-4 py-3`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className={`text-[10px] font-semibold tracking-widest uppercase ${labelColorClass}`}>
              {label}
            </p>
            {sublabel && (
              <p className="text-[10px] text-muted-foreground mt-0.5">{sublabel}</p>
            )}
          </div>
          {!idle && (isLive ? <LiveBadge /> : <CachedBadge />)}
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-3 pt-0 px-4 pb-4">
        <ScrollArea className="max-h-96 rounded-md">
          <div className="prose prose-sm prose-slate max-w-none pr-2">
            {idle ? (
              <p className="text-muted-foreground text-sm italic">
                Select a question and click &ldquo;Ask both agents&rdquo; to begin.
              </p>
            ) : thinking ? (
              <ThinkingDots />
            ) : (
              <ReactMarkdown>{displayed + (!done ? " \u258c" : "")}</ReactMarkdown>
            )}
          </div>
        </ScrollArea>
        {!idle && !thinking && (
          <MetaFooter
            meta={isLive ? null : meta}
            shots={shots}
            isLive={isLive}
            liveElapsedS={liveElapsedS}
            liveDone={liveDone}
          />
        )}
      </CardContent>
    </Card>
  );
}

function CorpusItemRow({ item, index }: { item: CorpusItem; index: number }) {
  return (
    <div className="border border-border rounded-lg px-4 py-3 text-sm">
      <p className="font-medium text-foreground">{item.prompt}</p>
      <p className="text-muted-foreground mt-1 leading-relaxed">{item.completion}</p>
    </div>
  );
}

function AdaptedCorpusRow({ item, index }: { item: CorpusItem; index: number }) {
  return (
    <AccordionItem
      key={index}
      value={`adapted-${index}`}
      className="border border-border rounded-lg mb-2 px-4 overflow-hidden"
    >
      <AccordionTrigger className="text-sm font-medium text-foreground hover:no-underline py-3">
        {item.prompt}
      </AccordionTrigger>
      <AccordionContent className="text-sm space-y-3 pb-4">
        <div>
          <p className="text-[10px] font-semibold tracking-widest uppercase text-emerald-600 mb-1">
            Completion
          </p>
          <p className="text-foreground leading-relaxed">{item.completion}</p>
        </div>
        {item.reasoning && (
          <div className="bg-muted rounded-md px-3 py-2">
            <p className="text-[10px] font-semibold tracking-widest uppercase text-muted-foreground mb-1">
              Reasoning Trace
            </p>
            <p className="text-muted-foreground leading-relaxed text-xs font-mono">
              {item.reasoning}
            </p>
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

// ---------------------------------------------------------------------------
// Corpus Inspector component
// ---------------------------------------------------------------------------

function CorpusInspector() {
  const [showAll, setShowAll] = useState(false);

  const rawItems = showAll ? RAW_CORPUS : RAW_CORPUS.slice(0, 1);
  const adaptedItems = showAll ? ADAPTED_CORPUS : ADAPTED_CORPUS.slice(0, 1);

  return (
    <div className="border border-border rounded-lg bg-card shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-foreground">Corpus Inspector</p>
          <Badge variant="secondary" className="text-xs">15 examples each</Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-muted-foreground h-7 px-2"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? "Show less" : "Show all 15"}
          <ChevronDown className={`w-3 h-3 ml-1 transition-transform ${showAll ? "rotate-180" : ""}`} />
        </Button>
      </div>

      <div className="p-4">
        <Tabs defaultValue="raw">
          <TabsList className="mb-4">
            <TabsTrigger value="raw" className="text-xs font-medium">
              Hand-Written FAQ (15)
            </TabsTrigger>
            <TabsTrigger value="adapted" className="text-xs font-medium">
              After Adaption Labs (15)
            </TabsTrigger>
          </TabsList>

          <TabsContent value="raw">
            <div className="space-y-2">
              {rawItems.map((item, i) => (
                <CorpusItemRow key={i} item={item} index={i} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="adapted">
            <Accordion type="multiple" className="space-y-0">
              {adaptedItems.map((item, i) => (
                <AdaptedCorpusRow key={i} item={item} index={i} />
              ))}
            </Accordion>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function FewShotForgePage() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [customQuestion, setCustomQuestion] = useState(DEMO_DATA[0].question);
  const [stream, setStream] = useState<StreamState>({
    rawDisplayed: "",
    adaptedDisplayed: "",
    rawDone: false,
    adaptedDone: false,
    running: false,
  });
  const [idle, setIdle] = useState(true);
  const [thinking, setThinking] = useState<ThinkingState>({ raw: false, adapted: false });

  // Live mode state
  const [isLive, setIsLive] = useState(false);
  const [liveResults, setLiveResults] = useState<{ raw: string; adapted: string }>({ raw: "", adapted: "" });
  const [liveDone, setLiveDone] = useState<{ raw: boolean; adapted: boolean }>({ raw: false, adapted: false });
  const [liveElapsed, setLiveElapsed] = useState<{ raw: number; adapted: number }>({ raw: 0, adapted: 0 });

  const rawIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const adaptedIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rawCharRef = useRef(0);
  const adaptedCharRef = useRef(0);
  const rawTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adaptedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveRawTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const liveAdaptedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const liveRawStartRef = useRef<number>(0);
  const liveAdaptedStartRef = useRef<number>(0);
  const abortCtrlRef = useRef<AbortController | null>(null);

  const clearIntervals = useCallback(() => {
    if (rawIntervalRef.current) clearInterval(rawIntervalRef.current);
    if (adaptedIntervalRef.current) clearInterval(adaptedIntervalRef.current);
    if (rawTimeoutRef.current) clearTimeout(rawTimeoutRef.current);
    if (adaptedTimeoutRef.current) clearTimeout(adaptedTimeoutRef.current);
    if (liveRawTimerRef.current) clearInterval(liveRawTimerRef.current);
    if (liveAdaptedTimerRef.current) clearInterval(liveAdaptedTimerRef.current);
    rawIntervalRef.current = null;
    adaptedIntervalRef.current = null;
    rawTimeoutRef.current = null;
    adaptedTimeoutRef.current = null;
    liveRawTimerRef.current = null;
    liveAdaptedTimerRef.current = null;
  }, []);

  // When question selector changes
  useEffect(() => {
    setCustomQuestion(DEMO_DATA[selectedIdx].question);
  }, [selectedIdx]);

  // ---------------------------------------------------------------------------
  // Cached animation with realistic latency
  // ---------------------------------------------------------------------------
  const runAnimation = useCallback(
    (fastForward = false) => {
      clearIntervals();
      if (abortCtrlRef.current) { abortCtrlRef.current.abort(); abortCtrlRef.current = null; }
      setIsLive(false);
      setIdle(false);

      const entry = DEMO_DATA[selectedIdx];
      const rawFull = entry.raw.text;
      const adaptedFull = entry.adapted.text;

      // Thinking delays
      const rawDelay = fastForward ? 0 : 600 + Math.random() * 400;
      const adaptedDelay = fastForward ? 0 : 4500 + Math.random() * 2500;

      setThinking({ raw: true, adapted: true });
      setStream({ rawDisplayed: "", adaptedDisplayed: "", rawDone: false, adaptedDone: false, running: true });

      // ------- RAW stream -------
      rawTimeoutRef.current = setTimeout(() => {
        setThinking((prev) => ({ ...prev, raw: false }));
        rawCharRef.current = 0;
        let chunkCounter = 0;

        const scheduleRawTick = () => {
          if (rawCharRef.current >= rawFull.length) {
            setStream((prev) => ({ ...prev, rawDone: true, running: !prev.adaptedDone }));
            return;
          }
          const charsPerTick = fastForward ? Math.ceil(rawFull.length / 30) : Math.floor(Math.random() * 3) + 1;
          rawCharRef.current = Math.min(rawCharRef.current + charsPerTick, rawFull.length);
          const slice = rawFull.slice(0, rawCharRef.current);
          const done = rawCharRef.current >= rawFull.length;
          setStream((prev) => ({ ...prev, rawDisplayed: slice, rawDone: done, running: done ? !prev.adaptedDone : true }));
          if (done) return;
          const delay = fastForward ? 5 : 8 + Math.random() * 14;
          chunkCounter++;
          rawIntervalRef.current = setTimeout(scheduleRawTick, delay) as any;
        };
        scheduleRawTick();
      }, rawDelay);

      // ------- ADAPTED stream -------
      adaptedTimeoutRef.current = setTimeout(() => {
        setThinking((prev) => ({ ...prev, adapted: false }));
        adaptedCharRef.current = 0;
        let chunksSinceJitter = 0;

        const scheduleAdaptedTick = () => {
          if (adaptedCharRef.current >= adaptedFull.length) {
            setStream((prev) => ({ ...prev, adaptedDone: true, running: !prev.rawDone }));
            return;
          }
          const charsPerTick = fastForward ? Math.ceil(adaptedFull.length / 60) : Math.floor(Math.random() * 3) + 1;
          adaptedCharRef.current = Math.min(adaptedCharRef.current + charsPerTick, adaptedFull.length);
          const slice = adaptedFull.slice(0, adaptedCharRef.current);
          const done = adaptedCharRef.current >= adaptedFull.length;
          setStream((prev) => ({ ...prev, adaptedDisplayed: slice, adaptedDone: done, running: done ? !prev.rawDone : true }));
          if (done) return;

          chunksSinceJitter++;
          // Occasional jitter pause every 30-60 chunks
          const jitterThresh = 30 + Math.floor(Math.random() * 30);
          let delay: number;
          if (!fastForward && chunksSinceJitter >= jitterThresh) {
            chunksSinceJitter = 0;
            delay = 60 + Math.random() * 60;
          } else {
            delay = fastForward ? 3 : 4 + Math.random() * 8;
          }
          adaptedIntervalRef.current = setTimeout(scheduleAdaptedTick, delay) as any;
        };
        scheduleAdaptedTick();
      }, adaptedDelay);
    },
    [selectedIdx, clearIntervals]
  );

  // ---------------------------------------------------------------------------
  // Live API streaming
  // ---------------------------------------------------------------------------
  const runLive = useCallback(async (question: string) => {
    clearIntervals();
    if (abortCtrlRef.current) abortCtrlRef.current.abort();
    const ctrl = new AbortController();
    abortCtrlRef.current = ctrl;

    setIsLive(true);
    setIdle(false);
    setThinking({ raw: true, adapted: true });
    setLiveResults({ raw: "", adapted: "" });
    setLiveDone({ raw: false, adapted: false });
    setLiveElapsed({ raw: 0, adapted: 0 });
    setStream({ rawDisplayed: "", adaptedDisplayed: "", rawDone: false, adaptedDone: false, running: true });

    const streamMode = async (mode: "raw" | "adapted") => {
      const startTs = Date.now();
      if (mode === "raw") {
        liveRawStartRef.current = startTs;
        liveRawTimerRef.current = setInterval(() => {
          setLiveElapsed((prev) => ({ ...prev, raw: (Date.now() - liveRawStartRef.current) / 1000 }));
        }, 100);
      } else {
        liveAdaptedStartRef.current = startTs;
        liveAdaptedTimerRef.current = setInterval(() => {
          setLiveElapsed((prev) => ({ ...prev, adapted: (Date.now() - liveAdaptedStartRef.current) / 1000 }));
        }, 100);
      }

      let text = "";
      try {
        const resp = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, mode }),
          signal: ctrl.signal,
        });
        if (!resp.ok || !resp.body) {
          const err = await resp.text().catch(() => "unknown error");
          text = `Error: ${err}`;
          if (mode === "raw") {
            setThinking((prev) => ({ ...prev, raw: false }));
            setLiveResults((prev) => ({ ...prev, raw: text }));
            setLiveDone((prev) => ({ ...prev, raw: true }));
            setStream((prev) => ({ ...prev, rawDone: true, running: !prev.adaptedDone }));
          } else {
            setThinking((prev) => ({ ...prev, adapted: false }));
            setLiveResults((prev) => ({ ...prev, adapted: text }));
            setLiveDone((prev) => ({ ...prev, adapted: true }));
            setStream((prev) => ({ ...prev, adaptedDone: true, running: !prev.rawDone }));
          }
          return;
        }

        // First byte received — stop thinking
        setThinking((prev) => ({ ...prev, [mode]: false }));

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          text += decoder.decode(value, { stream: true });
          if (mode === "raw") {
            setLiveResults((prev) => ({ ...prev, raw: text }));
          } else {
            setLiveResults((prev) => ({ ...prev, adapted: text }));
          }
        }
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        text = `Stream error: ${e?.message ?? String(e)}`;
      }

      if (mode === "raw") {
        if (liveRawTimerRef.current) { clearInterval(liveRawTimerRef.current); liveRawTimerRef.current = null; }
        setLiveElapsed((prev) => ({ ...prev, raw: (Date.now() - liveRawStartRef.current) / 1000 }));
        setLiveResults((prev) => ({ ...prev, raw: text }));
        setThinking((prev) => ({ ...prev, raw: false }));
        setLiveDone((prev) => ({ ...prev, raw: true }));
        setStream((prev) => ({ ...prev, rawDone: true, running: !prev.adaptedDone }));
      } else {
        if (liveAdaptedTimerRef.current) { clearInterval(liveAdaptedTimerRef.current); liveAdaptedTimerRef.current = null; }
        setLiveElapsed((prev) => ({ ...prev, adapted: (Date.now() - liveAdaptedStartRef.current) / 1000 }));
        setLiveResults((prev) => ({ ...prev, adapted: text }));
        setThinking((prev) => ({ ...prev, adapted: false }));
        setLiveDone((prev) => ({ ...prev, adapted: true }));
        setStream((prev) => ({ ...prev, adaptedDone: true, running: !prev.rawDone }));
      }
    };

    // Fire both in parallel
    await Promise.all([streamMode("raw"), streamMode("adapted")]);
  }, [clearIntervals]);

  const handleAsk = useCallback(() => {
    const isCached = customQuestion.trim() === DEMO_DATA[selectedIdx].question.trim();
    if (isCached) {
      runAnimation(false);
    } else {
      runLive(customQuestion);
    }
  }, [customQuestion, selectedIdx, runAnimation, runLive]);

  const handleFastForward = useCallback(() => {
    if (isLive) return; // no fast-forward for live
    runAnimation(true);
  }, [isLive, runAnimation]);

  const handleReset = useCallback(() => {
    clearIntervals();
    if (abortCtrlRef.current) { abortCtrlRef.current.abort(); abortCtrlRef.current = null; }
    setIdle(true);
    setIsLive(false);
    setThinking({ raw: false, adapted: false });
    setLiveResults({ raw: "", adapted: "" });
    setLiveDone({ raw: false, adapted: false });
    setLiveElapsed({ raw: 0, adapted: 0 });
    setStream({
      rawDisplayed: "",
      adaptedDisplayed: "",
      rawDone: false,
      adaptedDone: false,
      running: false,
    });
  }, [clearIntervals]);

  useEffect(() => () => {
    clearIntervals();
    if (abortCtrlRef.current) abortCtrlRef.current.abort();
  }, [clearIntervals]);

  const entry = DEMO_DATA[selectedIdx];
  const isRunning = stream.running;

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-10">

        {/* ---------------------------------------------------------------- */}
        {/* HEADER                                                            */}
        {/* ---------------------------------------------------------------- */}
        <header className="text-center space-y-4">
          <h1
            className="text-4xl sm:text-5xl font-bold tracking-tight text-balance"
            style={{
              background: "linear-gradient(135deg, oklch(0.13 0.01 250) 0%, oklch(0.55 0.2 286) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            FewShot Forge
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto leading-relaxed text-pretty">
            Same GPT-5.5. Same system prompt. Same question. Only the few-shot
            corpus differs &mdash; and that corpus was rewritten by{" "}
            <span className="font-semibold text-foreground">Adaption Labs</span>{" "}
            (recipes: <code className="text-xs bg-muted px-1 py-0.5 rounded font-mono">reasoning_traces</code>,{" "}
            <code className="text-xs bg-muted px-1 py-0.5 rounded font-mono">hallucination_mitigation</code>).
          </p>

          {/* Badge row */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Badge variant="outline" className="gap-1.5 text-xs font-medium px-3 py-1 border-border text-muted-foreground">
              <FlaskConical className="w-3 h-3" />
              Powered by Adaption Labs
            </Badge>
            <Badge variant="outline" className="gap-1.5 text-xs font-medium px-3 py-1 border-border text-muted-foreground">
              <Layers className="w-3 h-3" />
              GPT-5.5 reasoning
            </Badge>
            <Badge variant="outline" className="gap-1.5 text-xs font-medium px-3 py-1 border-border text-muted-foreground">
              <Zap className="w-3 h-3" />
              Streaming
            </Badge>
          </div>
        </header>

        {/* ---------------------------------------------------------------- */}
        {/* WORKFLOW BANNER                                                   */}
        {/* ---------------------------------------------------------------- */}
        <section>
          <div className="rounded-lg border border-border bg-card shadow-sm px-5 py-4 space-y-2">
            <p className="text-[10px] font-bold tracking-widest uppercase text-foreground">
              One Python call turns the left corpus into the right corpus
            </p>
            <div className="rounded-md bg-muted px-4 py-2.5">
              <code className="font-mono text-sm text-foreground break-all">
                client.datasets.run(corpus, recipes=&#123;reasoning_traces: True, hallucination_mitigation: True&#125;)
              </code>
            </div>
            <p className="text-[10px] text-muted-foreground">
              11 minutes &middot; 1 Adaption credit &middot; $0.01 &middot; zero GPU &middot; zero fine-tuning &middot; model-portable
            </p>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* CORPUS INSPECTOR (moved above question selector)                  */}
        {/* ---------------------------------------------------------------- */}
        <section className="space-y-3">
          <p className="text-sm font-semibold text-foreground">
            Step 1: see what Adaption produced.{" "}
            <span className="font-normal text-muted-foreground">Step 2: see how GPT-5.5 uses it.</span>
          </p>
          <CorpusInspector />
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* QUESTION SELECTOR                                                 */}
        {/* ---------------------------------------------------------------- */}
        <section className="space-y-4">
          {/* Question pills */}
          <div className="flex flex-wrap gap-2">
            {DEMO_DATA.map((d, i) => (
              <Button
                key={i}
                variant={selectedIdx === i ? "default" : "outline"}
                size="sm"
                className="text-xs font-medium"
                onClick={() => {
                  setSelectedIdx(i);
                  handleReset();
                }}
              >
                Q{i + 1}: {d.question.slice(0, 38)}&hellip;
              </Button>
            ))}
          </div>

          {/* Textarea */}
          <Textarea
            value={customQuestion}
            onChange={(e) => setCustomQuestion(e.target.value)}
            rows={3}
            className="resize-none text-sm font-medium bg-card border-border"
          />

          {/* Action buttons */}
          <div className="flex gap-2 flex-col sm:flex-row">
            <Button
              className="flex-1 font-semibold text-sm h-10"
              onClick={handleAsk}
              disabled={isRunning}
            >
              {isRunning
                ? isLive
                  ? "Streaming live\u2026"
                  : "Streaming responses\u2026"
                : customQuestion.trim() === DEMO_DATA[selectedIdx].question.trim()
                ? "Ask both agents"
                : "Ask live (GPT-5.5)"}
            </Button>
            {isRunning && !isLive && (
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 shrink-0"
                onClick={handleFastForward}
                title="Fast forward"
              >
                <FastForward className="w-4 h-4" />
              </Button>
            )}
            {!idle && !isRunning && (
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 shrink-0"
                onClick={handleReset}
                title="Reset"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            )}
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* SIDE-BY-SIDE COMPARISON                                          */}
        {/* ---------------------------------------------------------------- */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Raw corpus card */}
          <StreamingCard
            label="Hand-Written FAQ"
            sublabel="5-min team output \u00b7 ~150 chars/answer"
            accentClass=""
            borderClass="border-slate-300"
            labelColorClass="text-muted-foreground"
            displayed={isLive ? liveResults.raw : stream.rawDisplayed}
            done={isLive ? liveDone.raw : stream.rawDone}
            thinking={thinking.raw}
            meta={entry.raw.meta}
            shots="5 / 15 examples"
            idle={idle}
            isLive={isLive}
            liveElapsedS={liveElapsed.raw}
            liveDone={liveDone.raw}
          />

          {/* Adapted card */}
          <StreamingCard
            label="Hand-Written FAQ + Adaption Labs"
            sublabel="11 min \u00b7 $0.01 \u00b7 ~9000 chars/answer"
            accentClass=""
            borderClass="border-emerald-500"
            labelColorClass="text-emerald-600"
            displayed={isLive ? liveResults.adapted : stream.adaptedDisplayed}
            done={isLive ? liveDone.adapted : stream.adaptedDone}
            thinking={thinking.adapted}
            meta={entry.adapted.meta}
            shots="15 / 15 examples"
            idle={idle}
            isLive={isLive}
            liveElapsedS={liveElapsed.adapted}
            liveDone={liveDone.adapted}
          />
        </section>

        {/* Footer */}
        <footer className="text-center text-xs text-muted-foreground py-4 border-t border-border">
          FewShot Forge &mdash; Hackathon demo for AI Engineer Singapore &middot; Powered by Adaption Labs
        </footer>
      </div>
    </main>
  );
}
