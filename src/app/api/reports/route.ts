import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { optimizeWorkload, WorkloadLine } from '@/lib/cost-engine';
import { saveReport } from '@/lib/report-store';

const LeadSchema = z.object({
  email: z.string().email().max(200),
  companyName: z.string().max(120).optional(),
  role: z.string().max(80).optional(),
  spendBand: z.string().max(60).optional(),
  lines: z.array(z.any()).min(1).max(10),
});

const ipHits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: 'Too many requests. Try again in a minute.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = LeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const result = optimizeWorkload(parsed.data.lines as WorkloadLine[]);
  const id = crypto.randomUUID().slice(0, 8);

  await saveReport({
    id,
    createdAt: new Date().toISOString(),
    email: parsed.data.email,
    companyName: parsed.data.companyName,
    role: parsed.data.role,
    spendBand: parsed.data.spendBand,
    result,
  });

  const origin = req.nextUrl.origin;
  const reportUrl = `${origin}/report/${id}`;

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'TokenTrim by Meterline <onboarding@resend.dev>',
        to: parsed.data.email,
        subject: `Your LLM Cost Report: Save $${Math.round(result.totalAnnualSavings).toLocaleString()}/yr`,
        html: `<p>Your LLM cost optimization report is ready:</p><p><a href="${reportUrl}">${reportUrl}</a></p>`,
      }),
    }).catch(() => {});
  }

  return NextResponse.json({ id, url: reportUrl });
}
