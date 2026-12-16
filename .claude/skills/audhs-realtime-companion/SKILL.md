---
name: audhs-realtime-companion
description: "Audit, benchmark and extend existing voice streaming for private mobile conversation and situated learning."
disable-model-invocation: true
---

# audhs-realtime-companion

Read the programme and acceptance docs plus current voice ADRs/slices and existing identity, interruption, recovery and replay code. Baseline the actual registered STT/VAD/LLM/TTS pipeline; retain current implementation unless measured gaps justify change. Candidate references: https://github.com/kyutai-labs/unmute and https://docs.pipecat.ai/ (verify current licenses/version/compatibility); Moshi or commercial realtime later only under owner approval. Do not install providers, download large models, expose network ports or make hosted calls without required authorization.

Test synthetic streaming first: explicit start, session identity, semantic turn end vs intentional pauses, barge-in cancels playback and upstream, stale/late message suppression, no duplicate inference/evidence, reconnect/replay, text fallback, stop. Benchmark warm/cold end-of-turn to first audible audio p50/p95, stop latency, false endpointing, multilingual technical errors. Distinguish fake vs actual hardware and preserve existing personal-recording gate. Keep local-only default, no silent fallback. Mobile design: verify phone OS, approve private authenticated TLS topology before any service exposure, keep database/model loopback, explicit device revocation, offline package sync and privacy controls. Verify lock-screen audio on actual device. Real-world discovery starts with user descriptions and optional consented still images only, no ambient surveillance or automatic location, no unsafe interaction while moving. Connect observations to reviewed concepts, qualify analogy and assess transfer later. Follow bounded slice and report benchmarks or precise blocker.
