import { z } from 'zod';
import { MODELS } from './models';

const validModelIds = new Set(MODELS.map((m) => m.id));

export const IntakeLineSchema = z.object({
  label: z.string().min(1).max(100),
  modelId: z.string().refine((id) => validModelIds.has(id), {
    message: 'Unknown modelId',
  }),
  requestsPerMonth: z.number().int().positive().max(1_000_000_000),
  avgInputTokens: z.number().int().positive().max(2_000_000),
  avgOutputTokens: z.number().int().positive().max(2_000_000),
  taskType: z.enum([
    'chat',
    'classification_extraction',
    'summarisation',
    'code_generation',
    'rag_qa',
    'agentic_multistep',
  ]),
  qualityRequirement: z.enum([
    'must_stay_frontier',
    'good_enough',
    'cheapest_that_works',
  ]),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchEligibleShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string()).default([]),
});

export const IntakeResultSchema = z.object({
  lines: z.array(IntakeLineSchema).min(1).max(10),
});

export type IntakeResult = z.infer<typeof IntakeResultSchema>;

export function parseIntakeResponse(rawText: string): IntakeResult {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned);
  return IntakeResultSchema.parse(parsed);
}
