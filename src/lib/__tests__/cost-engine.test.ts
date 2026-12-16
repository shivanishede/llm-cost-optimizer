import { describe, it, expect } from 'vitest';
import {
  calculateBaseMonthlyCost,
  optimizeWorkload,
  optimizeWorkloadLine,
  WorkloadLine,
} from '../cost-engine';
import { getModelById } from '../models';

const baseLine: WorkloadLine = {
  id: 'line-1',
  label: 'Support Chatbot',
  modelId: 'gpt-4o',
  requestsPerMonth: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 300,
  taskType: 'chat',
  qualityRequirement: 'good_enough',
  repeatedPrefixShare: 0.5,
  batchEligibleShare: 0,
};

describe('cost-engine', () => {
  it('calculates base monthly cost accurately from per-1M token prices', () => {
    const gpt4o = getModelById('gpt-4o')!;
    // 100k * 1000 = 100M input tokens ($2.50/1M = $250)
    // 100k * 300 = 30M output tokens ($10.00/1M = $300)
    const cost = calculateBaseMonthlyCost(gpt4o, 100_000, 1_000, 300);
    expect(cost).toBeCloseTo(550, 2);
  });

  it('recommends a cheaper eligible model when qualityRequirement is cheapest_that_works', () => {
    const result = optimizeWorkloadLine({
      ...baseLine,
      taskType: 'classification_extraction',
      qualityRequirement: 'cheapest_that_works',
    });
    expect(result.recommendedModel.id).not.toBe('gpt-4o');
    expect(result.leverBreakdown.downgradeSavings).toBeGreaterThan(0);
    expect(result.optimizedMonthlyCost).toBeLessThan(result.currentMonthlyCost);
  });

  it('respects must_stay_frontier and does not downgrade to mid or small', () => {
    const result = optimizeWorkloadLine({
      ...baseLine,
      qualityRequirement: 'must_stay_frontier',
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    });
    expect(result.recommendedModel.tier).toBe('frontier');
    expect(result.leverBreakdown.routingSavings).toBe(0);
  });

  it('does not double-count levers: sum of lever savings equals total monthly savings', () => {
    const result = optimizeWorkloadLine({
      ...baseLine,
      batchEligibleShare: 0.5,
      repeatedPrefixShare: 0.6,
    });
    const sumOfLevers =
      result.leverBreakdown.downgradeSavings +
      result.leverBreakdown.routingSavings +
      result.leverBreakdown.cachingSavings +
      result.leverBreakdown.batchSavings;

    expect(sumOfLevers).toBeCloseTo(result.monthlySavings, 6);
    expect(result.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
  });

  it('applies Meterline 20% committed capacity discount on top of optimized cost', () => {
    const result = optimizeWorkloadLine(baseLine);
    expect(result.meterlineMonthlyCost).toBeCloseTo(result.optimizedMonthlyCost * 0.8, 4);
  });

  it('aggregates multiple workload lines into total monthly and annual savings', () => {
    const multi = optimizeWorkload([
      baseLine,
      {
        ...baseLine,
        id: 'line-2',
        label: 'Nightly Tagging',
        modelId: 'claude-3-7-sonnet',
        taskType: 'classification_extraction',
        qualityRequirement: 'cheapest_that_works',
        batchEligibleShare: 1,
      },
    ]);
    expect(multi.lines).toHaveLength(2);
    expect(multi.totalAnnualSavings).toBeCloseTo(multi.totalMonthlySavings * 12, 4);
  });
});
