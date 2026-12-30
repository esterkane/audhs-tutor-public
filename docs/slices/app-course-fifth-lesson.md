# Fifth lesson about this app: "Which AI answers you?"

2026-12-20. Skill `app-which-model` in `seeds/audhs-tutor/`, written in new words from lesson K04 (model routing,
local and hosted execution) of the owner's learning pack. One list of models per job, the check before every request,
and what happens when a model fails or the daily limit is reached. No measurement: the lesson describes code only.

## Checked against the code

| Statement | Where |
|---|---|
| Each job has a list: first choice, then stand-ins; the first ready model is taken | `models_ai/routing.py` `Router.resolve`, `routing_profiles.yaml` |
| The hint list is Gemma 3 12B, Llama 3.1 8B, Claude Haiku (`hosted-medium`) in both profiles | `routing_profiles.yaml`, tested |
| Speech and search use only local models | `embed`, `rerank`, `stt`, `tts` entries, tested for embed/stt/tts |
| Settings › Models puts the learner's choice first | `Router.override_for`, `routes/Models.tsx` |
| A local model is checked for a loopback address before text is sent; Ollama models also for local weights, the Kokoro voice for the address only | `ollama.py` `validate_local_transport`, `voice/tts.py` `KokoroClient.stream` |
| A hosted model is refused without a short permit for exactly that model | `source_policy.py` `deny_external`, `study_policy.py`, tested |
| A refused or unready model is skipped without a `model_call` row and the next one is tried | `gateway.py` `complete`, `stream`; `test_gateway_denial_has_no_reservation_or_model_call` |
| Hosted calls reserve the worst-case price; at the daily cap the next model is used, or an error if none is left | `gateway.py` `_reserve`, `config.py` `daily_budget_usd = 1.50` |
| Authoring has its own owner-set cap and one model, no stand-in | `authoring_gateway.py` `choose`, `_AuthoringRouter` |
| An answer that breaks mid-way ends in an error, not a hand-over | `gateway.py` `stream` (`started` → `GatewayError`) |
| Each provider attempt, and each request blocked by the cap, is a `model_call` row: model, route, time, tokens, cost, error | `gateway.py` `_log` |

## Not claimed

The lesson does not say which model is better, and does not say that hosted models are never used: the owner can
start authoring or a study that grants a short permit. It does not say whether the learner sees which model answered.

## Pictures

`frontend/public/lessons/model-list.svg`: the hint list, with the hosted entry shown as refused without permission.
