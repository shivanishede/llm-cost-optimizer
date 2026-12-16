import { describe, it, expect } from 'vitest';
import { parseIntakeResponse } from '../intake-schema';

describe('intake-schema', () => {
  it('parses valid LLM JSON output wrapped in markdown fences', () => {
    const raw = `\`\`\`json
    {
      "lines": [
        {
          "label": "Support Bot",
          "modelId": "gpt-4o",
          "requestsPerMonth": 40000,
          "avgInputTokens": 800,
          "avgOutputTokens": 250,
          "taskType": "chat",
          "qualityRequirement": "good_enough",
          "repeatedPrefixShare": 0.6,
          "batchEligibleShare": 0,
          "inferredFields": ["avgInputTokens", "avgOutputTokens"]
        }
      ]
    }
    \`\`\``;

    const result = parseIntakeResponse(raw);
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].modelId).toBe('gpt-4o');
    expect(result.lines[0].inferredFields).toContain('avgInputTokens');
  });

  it('rejects invalid modelId or malformed JSON', () => {
    const badModel = JSON.stringify({
      lines: [
        {
          label: 'Bot',
          modelId: 'non-existent-model',
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixShare: 0,
          batchEligibleShare: 0,
        },
      ],
    });

    expect(() => parseIntakeResponse(badModel)).toThrow();
    expect(() => parseIntakeResponse('not json at all')).toThrow();
  });
});
