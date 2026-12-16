import { WorkloadOptimizationResult } from './cost-engine';

export interface StoredReport {
  id: string;
  createdAt: string;
  email?: string;
  companyName?: string;
  role?: string;
  spendBand?: string;
  result: WorkloadOptimizationResult;
}

const memoryStore = new Map<string, StoredReport>();

export async function saveReport(report: StoredReport): Promise<void> {
  memoryStore.set(report.id, report);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !supabaseKey) return;

  const res = await fetch(`${supabaseUrl}/rest/v1/reports`, {
    method: 'POST',
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      id: report.id,
      created_at: report.createdAt,
      email: report.email ?? null,
      company_name: report.companyName ?? null,
      role: report.role ?? null,
      spend_band: report.spendBand ?? null,
      result: report.result,
    }),
  });
  if (!res.ok) {
    console.error('Supabase save error:', res.status, await res.text());
  }
}

export async function getPublicReport(id: string): Promise<Omit<StoredReport, 'email' | 'companyName'> | null> {
  const mem = memoryStore.get(id);
  if (mem) {
    return {
      id: mem.id,
      createdAt: mem.createdAt,
      result: mem.result,
    };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !supabaseKey) return null;

  const res = await fetch(
    `${supabaseUrl}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=id,created_at,result`,
    {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      cache: 'no-store',
    }
  );
  if (!res.ok) return null;
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return {
    id: rows[0].id,
    createdAt: rows[0].created_at,
    result: rows[0].result,
  };
}
