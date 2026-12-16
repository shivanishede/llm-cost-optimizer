'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  MODELS,
  QualityRequirement,
  TaskType,
} from '@/lib/models';
import {
  optimizeWorkload,
  WorkloadLine,
} from '@/lib/cost-engine';

const STORAGE_KEY = 'meterline_workload_v1';

const DEFAULT_LINE: WorkloadLine = {
  id: 'line-1',
  label: 'Support Chatbot',
  modelId: 'gpt-4o',
  requestsPerMonth: 40_000,
  avgInputTokens: 1_200,
  avgOutputTokens: 300,
  taskType: 'chat',
  qualityRequirement: 'good_enough',
  repeatedPrefixShare: 0.5,
  batchEligibleShare: 0,
};

function fmtUSD(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: n >= 100 ? 0 : 2,
  }).format(n);
}

export default function Home() {
  const [lines, setLines] = useState<WorkloadLine[]>([DEFAULT_LINE]);
  const [hydrated, setHydrated] = useState(false);
  const [plainText, setPlainText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [inferredMap, setInferredMap] = useState<Record<string, string[]>>({});
  const [showResults, setShowResults] = useState(false);
  const [leadEmail, setLeadEmail] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [leadRole, setLeadRole] = useState('');
  const [leadSpendBand, setLeadSpendBand] = useState('');
  const [savingReport, setSavingReport] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setLines(parsed);
          }
        }
      } catch {
        // ignore storage errors
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // ignore storage errors
    }
  }, [lines, hydrated]);

  const results = useMemo(() => optimizeWorkload(lines), [lines]);

  async function handleAiExtract() {
    if (!plainText.trim()) return;
    setAiLoading(true);
    setAiMessage(null);
    try {
      const res = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: plainText }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.lines)) {
        setAiMessage(data.error || 'AI intake unavailable. Please edit the manual form below.');
        return;
      }
      const nextInferred: Record<string, string[]> = {};
      const nextLines: WorkloadLine[] = data.lines.map(
        (l: Omit<WorkloadLine, 'id'> & { inferredFields?: string[] }, idx: number) => {
          const id = `line-${Date.now()}-${idx}`;
          if (Array.isArray(l.inferredFields)) {
            nextInferred[id] = l.inferredFields;
          }
          return {
            id,
            label: l.label,
            modelId: l.modelId,
            requestsPerMonth: l.requestsPerMonth,
            avgInputTokens: l.avgInputTokens,
            avgOutputTokens: l.avgOutputTokens,
            taskType: l.taskType,
            qualityRequirement: l.qualityRequirement,
            repeatedPrefixShare: l.repeatedPrefixShare,
            batchEligibleShare: l.batchEligibleShare,
          };
        }
      );
      setLines(nextLines);
      setInferredMap(nextInferred);
      setAiMessage('Extracted! Review the highlighted inferred fields below, then calculate.');
      setShowResults(false);
    } catch {
      setAiMessage('Network error calling AI intake. Please use the manual form below.');
    } finally {
      setAiLoading(false);
    }
  }

  function updateLine(id: string, patch: Partial<WorkloadLine>) {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      {
        ...DEFAULT_LINE,
        id: `line-${Date.now()}`,
        label: `Workload ${prev.length + 1}`,
      },
    ]);
  }

  function removeLine(id: string) {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  }

  async function handleSaveReport(e: React.FormEvent) {
    e.preventDefault();
    setSavingReport(true);
    setLeadError(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: leadEmail,
          companyName: leadCompany || undefined,
          role: leadRole || undefined,
          spendBand: leadSpendBand || undefined,
          lines,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLeadError(data.error || 'Could not save report.');
        return;
      }
      setSavedUrl(data.url);
    } catch {
      setLeadError('Network error saving report.');
    } finally {
      setSavingReport(false);
    }
  }

  const maxLever = Math.max(
    1,
    results.totalLeverBreakdown.downgradeSavings,
    results.totalLeverBreakdown.routingSavings,
    results.totalLeverBreakdown.cachingSavings,
    results.totalLeverBreakdown.batchSavings,
    results.totalLeverBreakdown.meterlineAdditionalSavings
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="space-y-3">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-3 py-1 rounded-full">
            TokenTrim by Meterline
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Cut your LLM API bill without hurting quality
          </h1>
          <p className="text-slate-400 max-w-2xl">
            Describe your AI workload in plain English or fill the form below. Get an instant,
            deterministic cost breakdown across 6 providers—no login required.
          </p>
        </header>

        {/* Plain-English AI Intake */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <label htmlFor="plain-intake" className="block text-sm font-medium text-slate-200">
            Describe your workload in plain English (optional)
          </label>
          <textarea
            id="plain-intake"
            rows={3}
            value={plainText}
            onChange={(e) => setPlainText(e.target.value)}
            placeholder='e.g. "We run a support bot on GPT-4o, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
            className="w-full rounded-lg bg-slate-950 border border-slate-700 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleAiExtract}
              disabled={aiLoading || !plainText.trim()}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition"
            >
              {aiLoading ? 'Extracting...' : 'Auto-fill from description'}
            </button>
            {aiMessage && <p className="text-sm text-amber-300">{aiMessage}</p>}
          </div>
        </section>

        {/* Manual Workload Lines */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Your LLM Workload</h2>
            <button
              type="button"
              onClick={addLine}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium border border-slate-700"
            >
              + Add workload line
            </button>
          </div>

          {lines.map((line) => {
            const inferred = inferredMap[line.id] || [];
            const badge = (field: string) =>
              inferred.includes(field) ? (
                <span className="ml-1.5 text-[10px] uppercase bg-amber-900/60 text-amber-300 px-1.5 py-0.5 rounded">
                  inferred
                </span>
              ) : null;

            return (
              <div
                key={line.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <input
                    type="text"
                    aria-label="Workload label"
                    value={line.label}
                    onChange={(e) => updateLine(line.id, { label: e.target.value })}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm font-medium w-full max-w-xs"
                  />
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(line.id)}
                      className="text-xs text-rose-400 hover:text-rose-300"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                  <div>
                    <label className="block text-slate-400 mb-1">
                      Current Model {badge('modelId')}
                    </label>
                    <select
                      value={line.modelId}
                      onChange={(e) => updateLine(line.id, { modelId: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                    >
                      {MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.provider.toUpperCase()} — {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Requests / month {badge('requestsPerMonth')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(line.id, { requestsPerMonth: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Avg Input Tokens {badge('avgInputTokens')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(line.id, { avgInputTokens: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Avg Output Tokens {badge('avgOutputTokens')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(line.id, { avgOutputTokens: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Task Type {badge('taskType')}
                    </label>
                    <select
                      value={line.taskType}
                      onChange={(e) => updateLine(line.id, { taskType: e.target.value as TaskType })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                    >
                      <option value="chat">Chat</option>
                      <option value="classification_extraction">Classification / Extraction</option>
                      <option value="summarisation">Summarisation</option>
                      <option value="code_generation">Code Generation</option>
                      <option value="rag_qa">RAG / Q&amp;A</option>
                      <option value="agentic_multistep">Agentic / Multi-step</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Quality Requirement {badge('qualityRequirement')}
                    </label>
                    <select
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(line.id, {
                          qualityRequirement: e.target.value as QualityRequirement,
                        })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                    >
                      <option value="must_stay_frontier">Must stay frontier</option>
                      <option value="good_enough">Good enough is fine</option>
                      <option value="cheapest_that_works">Cheapest that works</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Repeated Prefix (%) {badge('repeatedPrefixShare')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.repeatedPrefixShare * 100)}
                      onChange={(e) =>
                        updateLine(line.id, {
                          repeatedPrefixShare: Math.min(100, Math.max(0, Number(e.target.value))) / 100,
                        })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Batch-Eligible 24h (%) {badge('batchEligibleShare')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.batchEligibleShare * 100)}
                      onChange={(e) =>
                        updateLine(line.id, {
                          batchEligibleShare: Math.min(100, Math.max(0, Number(e.target.value))) / 100,
                        })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                    />
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => setShowResults(true)}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-base transition"
          >
            Calculate My Savings
          </button>
        </section>

        {/* Results Section */}
        {showResults && (
          <section className="space-y-6 pt-4 border-t border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <p className="text-xs uppercase text-slate-400">Current Monthly Spend</p>
                <p className="text-3xl font-bold mt-1">{fmtUSD(results.totalCurrentMonthly)}</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <p className="text-xs uppercase text-slate-400">Optimized Monthly Spend</p>
                <p className="text-3xl font-bold text-emerald-400 mt-1">
                  {fmtUSD(results.totalOptimizedMonthly)}
                </p>
              </div>
              <div className="bg-emerald-950/40 border border-emerald-800 rounded-xl p-5">
                <p className="text-xs uppercase text-emerald-300">Estimated Annual Savings</p>
                <p className="text-3xl font-bold text-emerald-400 mt-1">
                  {fmtUSD(results.totalAnnualSavings)}
                </p>
              </div>
            </div>

            {results.totalMonthlySavings >= 1000 && (
              <div className="bg-emerald-950/50 border border-emerald-700 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-emerald-300">
                    You qualify for Meterline Committed Capacity (+20% extra off)
                  </h3>
                  <p className="text-sm text-slate-300">
                    With Meterline, your monthly bill drops further to{' '}
                    <strong>{fmtUSD(results.totalMeterlineMonthly)}/mo</strong>.
                  </p>
                </div>
                <a
                  href="#lead-capture"
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm whitespace-nowrap text-center"
                >
                  Book a Meterline Call
                </a>
              </div>
            )}

            {results.totalMonthlySavings < 50 && (
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-5">
                <h3 className="font-semibold text-slate-200">
                  Your setup is already quite efficient!
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  We won&apos;t invent fake savings. Leave your email below if you want us to notify
                  you when providers drop prices for your stack.
                </p>
              </div>
            )}

            {/* Lever Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-semibold">Savings by Optimization Lever (Monthly)</h3>
              {[
                ['Model Downgrade', results.totalLeverBreakdown.downgradeSavings],
                ['Smart Routing (40% easy)', results.totalLeverBreakdown.routingSavings],
                ['Prompt Caching', results.totalLeverBreakdown.cachingSavings],
                ['Batch Pricing (24h)', results.totalLeverBreakdown.batchSavings],
                ['Meterline 20% Committed', results.totalLeverBreakdown.meterlineAdditionalSavings],
              ].map(([name, val]) => (
                <div key={String(name)} className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>{name}</span>
                    <span>{fmtUSD(Number(val))}</span>
                  </div>
                  <div className="h-2.5 bg-slate-950 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${Math.min(100, (Number(val) / maxLever) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Per-line Breakdown */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Per-Line Breakdown</h3>
              {results.lines.map((line) => (
                <div
                  key={line.lineId}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold">{line.label}</h4>
                    <span className="text-sm text-emerald-400 font-semibold">
                      Save {fmtUSD(line.monthlySavings)}/mo
                    </span>
                  </div>
                  <p className="text-sm text-slate-300">
                    {line.currentModel.name} ({fmtUSD(line.currentMonthlyCost)}/mo) →{' '}
                    <strong>{line.recommendedModel.name}</strong> ({fmtUSD(line.optimizedMonthlyCost)}/mo)
                  </p>
                  <p className="text-xs text-slate-400">{line.reason}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {line.topThreeOptions.map((opt) => (
                      <div
                        key={opt.model.id}
                        className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs space-y-1"
                      >
                        <div className="font-semibold text-slate-200">{opt.model.name}</div>
                        <div className="text-emerald-400 font-bold">{fmtUSD(opt.monthlyCost)}/mo</div>
                        <div className="text-slate-400">{opt.tradeOff}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Lead Capture & Shareable Report */}
            <form
              id="lead-capture"
              onSubmit={handleSaveReport}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div>
                <h3 className="font-semibold text-lg">Save &amp; Share This Report</h3>
                <p className="text-xs text-slate-400">
                  Get a public shareable link (email &amp; company name are never shown publicly).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <input
                  type="email"
                  required
                  placeholder="Work email *"
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Company name (optional)"
                  value={leadCompany}
                  onChange={(e) => setLeadCompany(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Role (optional)"
                  value={leadRole}
                  onChange={(e) => setLeadRole(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                />
                <select
                  value={leadSpendBand}
                  onChange={(e) => setLeadSpendBand(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"
                >
                  <option value="">Monthly LLM spend (optional)</option>
                  <option value="under_500">Under $500/mo</option>
                  <option value="500_2000">$500 – $2,000/mo</option>
                  <option value="2000_10000">$2,000 – $10,000/mo</option>
                  <option value="over_10000">$10,000+/mo</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={savingReport}
                className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-sm"
              >
                {savingReport ? 'Saving...' : 'Email & Create Shareable Link'}
              </button>
              {leadError && <p className="text-sm text-rose-400">{leadError}</p>}
              {savedUrl && (
                <p className="text-sm text-emerald-400">
                  Saved! Public link:{' '}
                  <a href={savedUrl} className="underline font-semibold">
                    {savedUrl}
                  </a>
                </p>
              )}
            </form>
          </section>
        )}
      </div>
    </main>
  );
}
