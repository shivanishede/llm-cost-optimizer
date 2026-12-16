# Automated Tests

Run all tests with:
```bash
npm test
```

## Test Files (8 tests total)

### 1. `src/lib/__tests__/cost-engine.test.ts` (6 tests)
1. `calculates base monthly cost accurately from per-1M token prices` — verifies exact input/output token math.
2. `recommends a cheaper eligible model when qualityRequirement is cheapest_that_works` — verifies model downgrade lever.
3. `respects must_stay_frontier and does not downgrade to mid or small` — verifies quality guardrail.
4. `does not double-count levers: sum of lever savings equals total monthly savings` — proves levers are applied sequentially without double-counting.
5. `applies Meterline 20% committed capacity discount on top of optimized cost` — verifies Meterline discount math.
6. `aggregates multiple workload lines into total monthly and annual savings` — verifies multi-line aggregation.

### 2. `src/lib/__tests__/intake-schema.test.ts` (2 tests)
7. `parses valid LLM JSON output wrapped in markdown fences` — verifies Zod validation and fence stripping.
8. `rejects invalid modelId or malformed JSON` — verifies strict schema rejection so the app falls back to the manual form.
