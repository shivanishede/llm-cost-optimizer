import {
  LLMModel,
  MODELS,
  QualityRequirement,
  QualityTier,
  TaskType,
  getModelById,
} from './models';

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0 to 1: share of input tokens that is a repeated prefix */
  repeatedPrefixShare: number;
  /** 0 to 1: share of requests that can wait up to 24 hours */
  batchEligibleShare: number;
}

export interface ModelOption {
  model: LLMModel;
  monthlyCost: number;
  tradeOff: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: LLMModel;
  recommendedModel: LLMModel;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  meterlineMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  leverBreakdown: {
    downgradeSavings: number;
    routingSavings: number;
    cachingSavings: number;
    batchSavings: number;
    meterlineAdditionalSavings: number;
  };
  topThreeOptions: ModelOption[];
  reason: string;
}

export interface WorkloadOptimizationResult {
  lines: LineOptimizationResult[];
  totalCurrentMonthly: number;
  totalOptimizedMonthly: number;
  totalMeterlineMonthly: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalLeverBreakdown: {
    downgradeSavings: number;
    routingSavings: number;
    cachingSavings: number;
    batchSavings: number;
    meterlineAdditionalSavings: number;
  };
}

export const ROUTING_EASY_SHARE = 0.4;
export const METERLINE_DISCOUNT = 0.2;

const ALLOWED_TIERS: Record<QualityRequirement, QualityTier[]> = {
  must_stay_frontier: ['frontier'],
  good_enough: ['frontier', 'mid'],
  cheapest_that_works: ['frontier', 'mid', 'small'],
};

export function calculateBaseMonthlyCost(
  model: LLMModel,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputCost = ((requestsPerMonth * avgInputTokens) / 1_000_000) * model.inputPer1M;
  const outputCost = ((requestsPerMonth * avgOutputTokens) / 1_000_000) * model.outputPer1M;
  return inputCost + outputCost;
}

function getEligibleModels(taskType: TaskType, qualityRequirement: QualityRequirement): LLMModel[] {
  const allowed = ALLOWED_TIERS[qualityRequirement];
  return MODELS.filter((m) => allowed.includes(m.tier) && m.strengths.includes(taskType));
}

export function optimizeWorkloadLine(line: WorkloadLine): LineOptimizationResult {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model id: ${line.modelId}`);
  }

  const currentMonthlyCost = calculateBaseMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  const eligible = getEligibleModels(line.taskType, line.qualityRequirement);
  const ranked = [...eligible]
    .map((model) => ({
      model,
      monthlyCost: calculateBaseMonthlyCost(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ),
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost);

  const cheapestEligible = ranked[0]?.model ?? currentModel;
  const recommendedModel =
    calculateBaseMonthlyCost(
      cheapestEligible,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    ) < currentMonthlyCost
      ? cheapestEligible
      : currentModel;

  const afterDowngradeCost = calculateBaseMonthlyCost(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // Lever 2: Routing (only if recommended model is not already 'small')
  let routingSavings = 0;
  if (recommendedModel.tier !== 'small' && line.qualityRequirement !== 'must_stay_frontier') {
    const smallModels = MODELS.filter(
      (m) => m.tier === 'small' && m.strengths.includes(line.taskType)
    ).sort(
      (a, b) =>
        calculateBaseMonthlyCost(a, line.requestsPerMonth, line.avgInputTokens, line.avgOutputTokens) -
        calculateBaseMonthlyCost(b, line.requestsPerMonth, line.avgInputTokens, line.avgOutputTokens)
    );
    const smallModel = smallModels[0];
    if (smallModel) {
      const smallCost = calculateBaseMonthlyCost(
        smallModel,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      );
      routingSavings = Math.max(0, (afterDowngradeCost - smallCost) * ROUTING_EASY_SHARE);
    }
  }
  const afterRoutingCost = afterDowngradeCost - routingSavings;

  // Lever 3: Prompt Caching (applied to recommended model's input tokens, never double-counted)
  let cachingSavings = 0;
  if (
    recommendedModel.cacheReadPer1M !== undefined &&
    line.repeatedPrefixShare > 0 &&
    recommendedModel.cacheReadPer1M < recommendedModel.inputPer1M
  ) {
    const totalInputTokensM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
    const cachedTokensM = totalInputTokensM * Math.min(1, Math.max(0, line.repeatedPrefixShare));
    const perTokenSaving = recommendedModel.inputPer1M - recommendedModel.cacheReadPer1M;
    cachingSavings = Math.min(afterRoutingCost, cachedTokensM * perTokenSaving);
  }
  const afterCachingCost = afterRoutingCost - cachingSavings;

  // Lever 4: Batch Pricing (applied to remaining cost after caching)
  let batchSavings = 0;
  if (recommendedModel.batchDiscount && line.batchEligibleShare > 0) {
    const share = Math.min(1, Math.max(0, line.batchEligibleShare));
    batchSavings = afterCachingCost * share * recommendedModel.batchDiscount;
  }
  const optimizedMonthlyCost = Math.max(0, afterCachingCost - batchSavings);

  // Lever 5: Meterline Committed Capacity (flat 20% off optimized list price)
  const meterlineAdditionalSavings = optimizedMonthlyCost * METERLINE_DISCOUNT;
  const meterlineMonthlyCost = optimizedMonthlyCost - meterlineAdditionalSavings;

  const monthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);
  const annualSavings = monthlySavings * 12;

  const topThreeOptions: ModelOption[] = ranked.slice(0, 3).map((item) => ({
    model: item.model,
    monthlyCost: item.monthlyCost,
    tradeOff:
      item.model.id === currentModel.id
        ? 'Current model (baseline)'
        : `${item.model.tier} tier for ${line.taskType.replace('_', ' ')}`,
  }));

  const reason =
    recommendedModel.id === currentModel.id
      ? `${currentModel.name} is already the most cost-effective fit for your ${line.qualityRequirement.replace(/_/g, ' ')} requirement.`
      : `Switch from ${currentModel.name} to ${recommendedModel.name} (${recommendedModel.tier} tier) to cut base token spend while meeting your ${line.qualityRequirement.replace(/_/g, ' ')} bar.`;

  return {
    lineId: line.id,
    label: line.label,
    currentModel,
    recommendedModel,
    currentMonthlyCost,
    optimizedMonthlyCost,
    meterlineMonthlyCost,
    monthlySavings,
    annualSavings,
    leverBreakdown: {
      downgradeSavings,
      routingSavings,
      cachingSavings,
      batchSavings,
      meterlineAdditionalSavings,
    },
    topThreeOptions,
    reason,
  };
}

export function optimizeWorkload(lines: WorkloadLine[]): WorkloadOptimizationResult {
  const results = lines.map(optimizeWorkloadLine);

  const totalCurrentMonthly = results.reduce((sum, r) => sum + r.currentMonthlyCost, 0);
  const totalOptimizedMonthly = results.reduce((sum, r) => sum + r.optimizedMonthlyCost, 0);
  const totalMeterlineMonthly = results.reduce((sum, r) => sum + r.meterlineMonthlyCost, 0);
  const totalMonthlySavings = Math.max(0, totalCurrentMonthly - totalOptimizedMonthly);

  return {
    lines: results,
    totalCurrentMonthly,
    totalOptimizedMonthly,
    totalMeterlineMonthly,
    totalMonthlySavings,
    totalAnnualSavings: totalMonthlySavings * 12,
    totalLeverBreakdown: {
      downgradeSavings: results.reduce((s, r) => s + r.leverBreakdown.downgradeSavings, 0),
      routingSavings: results.reduce((s, r) => s + r.leverBreakdown.routingSavings, 0),
      cachingSavings: results.reduce((s, r) => s + r.leverBreakdown.cachingSavings, 0),
      batchSavings: results.reduce((s, r) => s + r.leverBreakdown.batchSavings, 0),
      meterlineAdditionalSavings: results.reduce(
        (s, r) => s + r.leverBreakdown.meterlineAdditionalSavings,
        0
      ),
    },
  };
}
