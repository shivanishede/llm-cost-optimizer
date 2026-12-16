import { NextRequest, NextResponse } from 'next/server';
import { parseIntakeResponse } from '@/lib/intake-schema';
import { MODELS } from '@/lib/models';

const MAX_INPUT_LENGTH = 1000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;
const DAILY_CAP_MAX = 500;

const ipHits = new Map<string, { count: number; resetAt: number }>();
let dailyCount = { date: new Date().toISOString().slice(0, 10), count: 0 };

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

function checkDailyCap(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyCount.date !== today) {
    dailyCount = { date: today, count: 0 };
  }
  if (dailyCount.count >= DAILY_CAP_MAX) return false;
  dailyCount.count += 1;
  return true;
}

const SYSTEM_PROMPT = `You extract LLM workload details from plain English into strict JSON.
Available modelId values: ${MODELS.map((m) => m.id).join(', ')}.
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
}`;

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute or use the manual form.', fallback: true },
      { status: 429 }
    );
  }

  if (!checkDailyCap()) {
    return NextResponse.json(
      { error: 'Daily AI intake limit reached. Please use the manual form.', fallback: true },
      { status: 503 }
    );
  }

  let body: { description?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body', fallback: true }, { status: 400 });
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!description || description.length > MAX_INPUT_LENGTH) {
    return NextResponse.json(
      { error: `Description must be 1–${MAX_INPUT_LENGTH} characters.`, fallback: true },
      { status: 400 }
    );
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return NextResponse.json(
      { error: 'AI intake is not configured. Please use the manual form.', fallback: true },
      { status: 503 }
    );
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            { role: 'user', parts: [{ text: `${SYSTEM_PROMPT}\n\nUser workload:\n${description}` }] },
          ],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
        }),
      }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      console.error('Gemini API error:', res.status, await res.text());
      return NextResponse.json(
        { error: 'AI service unavailable. Please use the manual form.', fallback: true },
        { status: 502 }
      );
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const validated = parseIntakeResponse(rawText);
    return NextResponse.json(validated);
  } catch {
    return NextResponse.json(
      { error: 'Could not parse AI response. Please use the manual form.', fallback: true },
      { status: 422 }
    );
  }
}
