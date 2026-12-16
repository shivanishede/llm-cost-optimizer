# Prompts & Schema

## Plain-English Intake Prompt (`src/app/api/intake/route.ts`)

```text
You extract LLM workload details from plain English into strict JSON.
Available modelId values: <comma-separated list of 18 model IDs>.
Return ONLY valid JSON matching:
{
  "lines": [
    {
      "label": "short name",
      "modelId": "one of available modelId values",
      "requestsPerMonth": number,
      "avgInputTokens": number,
      "avgOutputTokens": number,
      "taskType": "chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic_multistep",
      "qualityRequirement": "must_stay_frontier" | "good_enough" | "cheapest_that_works",
      "repeatedPrefixShare": number between 0 and 1,
      "batchEligibleShare": number between 0 and 1,
      "inferredFields": ["list of field names you had to estimate"]
    }
  ]
}
```

## Why It's Written This Way
- **Strict enum & ID list**: Prevents the LLM from inventing model names like `"gpt4"` that don't match `models.ts`.
- **`inferredFields` array**: Forces the model to self-report which numbers it guessed (e.g., `avgInputTokens`) so the UI can highlight them with an `INFERRED` badge for user review.
- **Low temperature (`0.1`) + `responseMimeType: "application/json"`**: Maximizes deterministic JSON structure.
- **What didn't work**: Early versions without `parseIntakeResponse()` stripping markdown fences failed `JSON.parse()` whenever the model wrapped output in ````json ... ````.
