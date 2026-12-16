import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublicReport } from '@/lib/report-store';

export const instant = false;

function fmtUSD(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: n >= 100 ? 0 : 2,
  }).format(n);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReport(id);
  if (!report) return { title: 'Report Not Found | TokenTrim' };

  const savings = fmtUSD(report.result.totalAnnualSavings);
  const current = fmtUSD(report.result.totalCurrentMonthly);
  const optimized = fmtUSD(report.result.totalOptimizedMonthly);
  const ogUrl = `/api/og?savings=${encodeURIComponent(savings)}&current=${encodeURIComponent(current)}&optimized=${encodeURIComponent(optimized)}`;

  return {
    title: `Save ${savings}/yr on LLM APIs | TokenTrim`,
    description: `Cut monthly LLM spend from ${current} to ${optimized} with model optimization, caching, and batching.`,
    openGraph: {
      title: `Save ${savings}/yr on LLM APIs`,
      description: `Monthly LLM spend: ${current} → ${optimized}`,
      images: [ogUrl],
    },
    twitter: {
      card: 'summary_large_image',
      title: `Save ${savings}/yr on LLM APIs`,
      description: `Monthly LLM spend: ${current} → ${optimized}`,
      images: [ogUrl],
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReport(id);
  if (!report) notFound();

  const { result } = report;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            TokenTrim Public Report #{report.id}
          </span>
          <Link
            href="/"
            className="text-sm text-emerald-400 hover:underline"
          >
            Run your own audit →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <p className="text-xs uppercase text-slate-400">Current Monthly</p>
            <p className="text-3xl font-bold mt-1">{fmtUSD(result.totalCurrentMonthly)}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <p className="text-xs uppercase text-slate-400">Optimized Monthly</p>
            <p className="text-3xl font-bold text-emerald-400 mt-1">
              {fmtUSD(result.totalOptimizedMonthly)}
            </p>
          </div>
          <div className="bg-emerald-950/40 border border-emerald-800 rounded-xl p-5">
            <p className="text-xs uppercase text-emerald-300">Annual Savings</p>
            <p className="text-3xl font-bold text-emerald-400 mt-1">
              {fmtUSD(result.totalAnnualSavings)}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {result.lines.map((line) => (
            <div key={line.lineId} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex justify-between font-bold">
                <span>{line.label}</span>
                <span className="text-emerald-400">Save {fmtUSD(line.monthlySavings)}/mo</span>
              </div>
              <p className="text-sm text-slate-300">
                {line.currentModel.name} ({fmtUSD(line.currentMonthlyCost)}/mo) →{' '}
                <strong>{line.recommendedModel.name}</strong> ({fmtUSD(line.optimizedMonthlyCost)}/mo)
              </p>
              <p className="text-xs text-slate-400">{line.reason}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
