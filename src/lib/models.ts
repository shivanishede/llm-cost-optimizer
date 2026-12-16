export type Provider =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'mistral'
  | 'deepseek'
  | 'groq';

export type TaskType =
  | 'chat'
  | 'classification_extraction'
  | 'summarisation'
  | 'code_generation'
  | 'rag_qa'
  | 'agentic_multistep';

export type QualityTier = 'frontier' | 'mid' | 'small';

export type QualityRequirement =
  | 'must_stay_frontier'
  | 'good_enough'
  | 'cheapest_that_works';

export interface LLMModel {
  id: string;
  provider: Provider;
  name: string;
  tier: QualityTier;
  /** Price per 1M input tokens in USD */
  inputPer1M: number;
  /** Price per 1M output tokens in USD */
  outputPer1M: number;
  /** Prompt cache read price per 1M tokens (if supported) */
  cacheReadPer1M?: number;
  /** Batch API discount fraction (e.g. 0.5 = 50% off) */
  batchDiscount?: number;
  /** Task types this model is strong at */
  strengths: TaskType[];
}

export const MODELS: LLMModel[] = [
  // OpenAI
  {
    id: 'gpt-4o',
    provider: 'openai',
    name: 'GPT-4o',
    tier: 'frontier',
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    cacheReadPer1M: 1.25,
    batchDiscount: 0.5,
    strengths: ['chat', 'code_generation', 'rag_qa', 'agentic_multistep', 'summarisation', 'classification_extraction'],
  },
  {
    id: 'gpt-4.1-mini',
    provider: 'openai',
    name: 'GPT-4.1 Mini',
    tier: 'mid',
    inputPer1M: 0.4,
    outputPer1M: 1.6,
    cacheReadPer1M: 0.1,
    batchDiscount: 0.5,
    strengths: ['chat', 'code_generation', 'rag_qa', 'summarisation', 'classification_extraction'],
  },
  {
    id: 'gpt-4o-mini',
    provider: 'openai',
    name: 'GPT-4o Mini',
    tier: 'small',
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: 0.075,
    batchDiscount: 0.5,
    strengths: ['classification_extraction', 'summarisation', 'chat', 'rag_qa'],
  },

  // Anthropic
  {
    id: 'claude-3-7-sonnet',
    provider: 'anthropic',
    name: 'Claude 3.7 Sonnet',
    tier: 'frontier',
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    cacheReadPer1M: 0.3,
    batchDiscount: 0.5,
    strengths: ['code_generation', 'agentic_multistep', 'chat', 'rag_qa', 'summarisation', 'classification_extraction'],
  },
  {
    id: 'claude-3-5-haiku',
    provider: 'anthropic',
    name: 'Claude 3.5 Haiku',
    tier: 'mid',
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    cacheReadPer1M: 0.08,
    batchDiscount: 0.5,
    strengths: ['chat', 'classification_extraction', 'summarisation', 'rag_qa'],
  },
  {
    id: 'claude-3-haiku',
    provider: 'anthropic',
    name: 'Claude 3 Haiku',
    tier: 'small',
    inputPer1M: 0.25,
    outputPer1M: 1.25,
    cacheReadPer1M: 0.03,
    batchDiscount: 0.5,
    strengths: ['classification_extraction', 'summarisation', 'chat'],
  },

  // Google Gemini
  {
    id: 'gemini-2.5-pro',
    provider: 'google',
    name: 'Gemini 2.5 Pro',
    tier: 'frontier',
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    cacheReadPer1M: 0.31,
    batchDiscount: 0.5,
    strengths: ['code_generation', 'agentic_multistep', 'rag_qa', 'chat', 'summarisation', 'classification_extraction'],
  },
  {
    id: 'gemini-2.5-flash',
    provider: 'google',
    name: 'Gemini 2.5 Flash',
    tier: 'mid',
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: 0.0375,
    batchDiscount: 0.5,
    strengths: ['chat', 'rag_qa', 'summarisation', 'classification_extraction', 'code_generation'],
  },
  {
    id: 'gemini-2.0-flash-lite',
    provider: 'google',
    name: 'Gemini 2.0 Flash-Lite',
    tier: 'small',
    inputPer1M: 0.075,
    outputPer1M: 0.3,
    batchDiscount: 0.5,
    strengths: ['classification_extraction', 'summarisation', 'chat'],
  },

  // Mistral
  {
    id: 'mistral-large',
    provider: 'mistral',
    name: 'Mistral Large',
    tier: 'frontier',
    inputPer1M: 2.0,
    outputPer1M: 6.0,
    batchDiscount: 0.5,
    strengths: ['code_generation', 'agentic_multistep', 'chat', 'rag_qa', 'summarisation'],
  },
  {
    id: 'mistral-medium',
    provider: 'mistral',
    name: 'Mistral Small 3.1',
    tier: 'mid',
    inputPer1M: 0.1,
    outputPer1M: 0.3,
    batchDiscount: 0.5,
    strengths: ['chat', 'rag_qa', 'summarisation', 'classification_extraction'],
  },
  {
    id: 'ministral-8b',
    provider: 'mistral',
    name: 'Ministral 8B',
    tier: 'small',
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    strengths: ['classification_extraction', 'summarisation'],
  },

  // DeepSeek
  {
    id: 'deepseek-r1',
    provider: 'deepseek',
    name: 'DeepSeek R1',
    tier: 'frontier',
    inputPer1M: 0.55,
    outputPer1M: 2.19,
    cacheReadPer1M: 0.14,
    strengths: ['code_generation', 'agentic_multistep', 'rag_qa'],
  },
  {
    id: 'deepseek-v3',
    provider: 'deepseek',
    name: 'DeepSeek V3',
    tier: 'mid',
    inputPer1M: 0.27,
    outputPer1M: 1.1,
    cacheReadPer1M: 0.07,
    strengths: ['chat', 'code_generation', 'rag_qa', 'summarisation', 'classification_extraction'],
  },
  {
    id: 'deepseek-chat-lite',
    provider: 'deepseek',
    name: 'DeepSeek V3 (Off-Peak)',
    tier: 'small',
    inputPer1M: 0.135,
    outputPer1M: 0.55,
    cacheReadPer1M: 0.035,
    strengths: ['classification_extraction', 'summarisation', 'chat'],
  },

  // Groq (Open-weight Llama)
  {
    id: 'llama-3.3-70b-groq',
    provider: 'groq',
    name: 'Llama 3.3 70B (Groq)',
    tier: 'frontier',
    inputPer1M: 0.59,
    outputPer1M: 0.79,
    strengths: ['chat', 'rag_qa', 'summarisation', 'code_generation', 'classification_extraction'],
  },
  {
    id: 'llama-3.1-8b-groq',
    provider: 'groq',
    name: 'Llama 3.1 8B (Groq)',
    tier: 'small',
    inputPer1M: 0.05,
    outputPer1M: 0.08,
    strengths: ['classification_extraction', 'summarisation', 'chat'],
  },
  {
    id: 'llama-4-scout-groq',
    provider: 'groq',
    name: 'Llama 4 Scout 17B (Groq)',
    tier: 'mid',
    inputPer1M: 0.11,
    outputPer1M: 0.34,
    strengths: ['chat', 'rag_qa', 'summarisation', 'classification_extraction'],
  },
];

export function getModelById(id: string): LLMModel | undefined {
  return MODELS.find((m) => m.id === id);
}
