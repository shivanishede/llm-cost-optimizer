# Model Quality Tiers

Models are grouped into three quality tiers (`frontier`, `mid`, `small`) per task type.

## Sources
- LMSYS Chatbot Arena Leaderboard: https://lmarena.ai/
- Artificial Analysis LLM Benchmarks: https://artificialanalysis.ai/
- SWE-bench Verified (for code generation): https://www.swebench.com/

## Tier Placements
- **Frontier (`frontier`)**: `gpt-4o`, `claude-3-7-sonnet`, `gemini-2.5-pro`, `mistral-large`, `deepseek-r1`, `llama-3.3-70b-groq`
  - Used when `qualityRequirement === "must_stay_frontier"`, or for complex `agentic_multistep` and `code_generation` tasks.
- **Mid-Tier (`mid`)**: `gpt-4.1-mini`, `claude-3-5-haiku`, `gemini-2.5-flash`, `mistral-medium`, `deepseek-v3`, `llama-4-scout-groq`
  - Strongest price-to-quality ratio for `chat`, `rag_qa`, and `summarisation` when `good_enough` is selected.
- **Small (`small`)**: `gpt-4o-mini`, `claude-3-haiku`, `gemini-2.0-flash-lite`, `ministral-8b`, `deepseek-chat-lite`, `llama-3.1-8b-groq`
  - Best fit for `classification_extraction` and `cheapest_that_works`, and target for the 40% easy-request routing lever.

## Judgment Calls
- `llama-3.3-70b-groq` is placed in `frontier` for `chat` and `rag_qa` based on open-weight parity on Arena, but excluded from `agentic_multistep` where frontier tool-calling reliability is critical.
- `deepseek-r1` is excluded from `chat` latency-sensitive routing because reasoning tokens increase latency.
