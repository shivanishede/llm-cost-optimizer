# Architecture

## System Diagram
```mermaid
flowchart LR
  U[User Browser] -->|Plain English| API1["/api/intake (Rate Limit + Daily Cap)"]
  API1 -->|JSON| G[Gemini 3.5 Flash-Lite]
  G -->|Zod Validated| U
  U -->|Workload Lines| CE[Deterministic Cost Engine]
  U -->|Save Lead| API2["/api/reports"]
  API2 --> DB[(Supabase Postgres)]
  API2 --> EM[Resend Email]
  U -->|Share URL| R["/report/[id]"]
  R --> DB
  R --> OG["/api/og (Open Graph Image)"]
```

## Data Flow
1. **Plain-English Intake**: User types a description → `/api/intake` enforces IP rate limit (10/min), input length (1,000 chars), and daily cap (500/day) → calls Gemini → validates with `IntakeResultSchema` (Zod) → returns structured lines with `inferredFields` for user review.
2. **Deterministic Cost Engine**: `optimizeWorkload()` in `src/lib/cost-engine.ts` calculates current spend and applies levers sequentially (Downgrade → Routing → Caching → Batch → Meterline 20%) with zero AI involvement.
3. **Lead Capture & Public Report**: `/api/reports` stores the lead + result in Supabase, emails the link via Resend, and serves a stripped public view at `/report/[id]` with a dynamic `/api/og` image.

## Stack Choice
- **Next.js (App Router) + TypeScript + Tailwind CSS**: Single codebase for UI, API routes, and dynamic OG images (`next/og`), with zero-config Vercel deployment.
- **Supabase + Resend**: Free-tier Postgres and transactional email with minimal setup.

## Bounding LLM Cost & Latency
- 8-second `AbortController` timeout on Gemini calls.
- Max 1,000-character input, 10 req/min per IP, and 500 req/day hard cap (<$0.10/day on Flash-Lite, well under the $5/day limit).

## Scaling to 10,000 Reports/Day
- Move rate limiting and daily caps from in-memory `Map` to Upstash Redis.
- Add edge caching on `/report/[id]` and `/api/og`.
- Queue Resend emails via a background worker (e.g., Inngest/QStash) so `/api/reports` responds in <50ms.
