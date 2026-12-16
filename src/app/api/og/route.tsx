import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const savings = searchParams.get('savings') || '$0';
  const current = searchParams.get('current') || '$0';
  const optimized = searchParams.get('optimized') || '$0';

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#020617',
          color: '#f8fafc',
          padding: '60px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 24, color: '#34d399', fontWeight: 700 }}>
          TOKENTRIM BY METERLINE
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 32, color: '#94a3b8' }}>Estimated Annual LLM Savings</div>
          <div style={{ fontSize: 96, fontWeight: 800, color: '#34d399' }}>{savings}/yr</div>
          <div style={{ fontSize: 28, color: '#cbd5e1' }}>
            {current}/mo → {optimized}/mo
          </div>
        </div>
        <div style={{ fontSize: 22, color: '#64748b' }}>
          Free deterministic LLM cost audit — no login required
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
