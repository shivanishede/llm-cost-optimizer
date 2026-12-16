# TokenTrim by Meterline

TokenTrim is a free, no-login LLM cost optimizer that turns a plain-English workload description into a deterministic savings breakdown across 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq). Built for engineering leads and founders who want to cut their AI API bill without sacrificing quality.

**Live URL:** `https://llm-cost-optimizer-p8q1-qceqzq4iv-shivanishede69-1207s-projects.vercel.app` *(update if you add a custom domain)*

## Screenshots & Demo Video
- **Demo Video:** `<Add your Loom/YouTube link here>`
- **Screenshots:** `<Add 3+ screenshots here>`

## Quick Start

### 1. Install & Run Locally
```bash
npm install --legacy-peer-deps
npm run dev
```

### 2. Environment Variables (`.env.local`)
```env
GEMINI_API_KEY=your_gemini_api_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
RESEND_API_KEY=your_resend_api_key
```

### 3. Run Tests
```bash
npm test
```

### 4. Deploy
Push to `main` and import the repository in Vercel with the 4 environment variables above.

## Decisions (5 Trade-offs)
1. **Deterministic cost engine, AI only for intake**: Kept all pricing math in `src/lib/cost-engine.ts` so numbers are 100% reproducible and auditable; Gemini is only used to parse plain English into Zod-validated JSON.
2. **Sequential lever ordering**: Applied Downgrade → Routing → Caching → Batch → Meterline 20% in order on the *remaining* cost to guarantee zero double-counting.
3. **Next.js App Router + `next/og`**: Chose Next.js so UI, `/api/intake`, `/api/reports`, and dynamic `/api/og` images live in one TypeScript repo.
4. **In-memory + Supabase hybrid store**: Used a clean REST wrapper in `src/lib/report-store.ts` with RLS enabled (`service_role` only) instead of heavy ORMs.
5. **Graceful manual fallback**: If `GEMINI_API_KEY` is missing, rate-limited, or returns invalid JSON, `/api/intake` returns `fallback: true` so the manual calculator always works.
