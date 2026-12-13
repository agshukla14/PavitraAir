# ADR 0002: Deterministic Rule-Based Fallbacks for High-Availability AI Features

## Status
Accepted

## Context
During severe air pollution episodes (such as northern Indian winter inversion events where AQI exceeds 400), citizens urgently need reliable, life-saving advice on outdoor windows, window sealing, and purifier operation.

Relying exclusively on external Large Language Model APIs (e.g., Google Gemini) introduces vulnerabilities:
1. Network latency and transient internet disconnects.
2. Rate-limiting and quota exhaustion during peak usage surges.
3. Third-party cloud service outages or maintenance.
4. Non-deterministic hallucinations in extreme environmental scenarios.

## Decision
Every generative AI capability in PavitraAir must have a corresponding **1-to-1 deterministic fallback engine**:
1. **Personalized Recommendations**: If Gemini fails or times out, `RecommendationRulesEngine` evaluates live outdoor US AQI against EPA risk matrices and matches recommendations to the user's specific demographics (asthma/respiratory history, children, elderly, commute mode).
2. **Daily Action Planner**: If Gemini is unreachable, `ActionPlanEngine` computes morning, afternoon, and evening action plans using diurnal meteorological heuristics (morning temperature inversions, afternoon boundary layer expansion, evening ground cooling).
3. **Indoor Air Optimizer**: If Gemini is unreachable, `IndoorAirEngine` deterministically enforces window sealing policies (keep sealed when AQI > 100), ventilation intervals, and zone-by-zone guidelines (kitchen wet mopping vs dry sweeping, bedroom breathing zone purifier placement).
4. **Transparent Origin Tagging**: Every API response includes a `generation_source` field (`"gemini"` or `"deterministic_rules"`), ensuring full scientific transparency to the client and user.

## Consequences
### Positive
- **100% Platform Uptime**: The platform functions flawlessly even if the Gemini API key is absent, depleted, or failing.
- **Zero Hallucination Risk**: Fallback rules are strictly bounded by EPA and WHO environmental guidelines.
- **Sub-10ms Latency**: Deterministic fallbacks execute in single-digit milliseconds, serving as instant responses for cached or high-load conditions.

### Negative / Trade-offs
- Requires maintaining two parallel logic paths (LLM prompt engineering and Python rule engines).
- Rule engines must be periodically updated when environmental health guidelines or municipal regulations evolve.
