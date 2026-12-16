# Retrospective

## 1. Hardest Bug & How I Found It
The hardest bug was getting a `404` on `/report/[id]` even after the email was sent. At first I suspected the dynamic route or Next.js caching. I added `console.error` logging in `src/lib/report-store.ts` and checked the server terminal, which revealed Supabase was returning `403 permission denied for table reports` (`42501`). Running `GRANT ALL ON public.reports TO service_role;` in the Supabase SQL Editor fixed it immediately.

## 2. Decision Reversed
Initially I set `export const runtime = 'edge'` on `/api/og/route.tsx` for faster image generation. When deploying to Vercel with Next.js 16 (`cacheComponents` enabled), the build failed because `runtime = 'edge'` is incompatible with `cacheComponents`. I removed the edge runtime export and the production build succeeded.

## 3. How the Intake Prompt Evolved
Early testing showed Gemini sometimes wrapped JSON in markdown fences (````json ... ````) or returned model names that didn't match `models.ts`. I added `parseIntakeResponse()` to strip markdown fences, injected the exact list of 18 `modelId` values into the system prompt, and added `inferredFields` so the UI highlights estimated values.

## 4. How I Used AI Coding Tools
I used Antigravity (Gemini) to scaffold the Next.js project, write the initial `cost-engine.ts` and Vitest tests, and debug Vercel/Supabase errors. I did not trust it blindly with pricing numbers or Supabase permissions—I verified every test locally with `npm test` and caught a peer-dependency issue with `vitest` and `@types/node` that required `.npmrc` (`legacy-peer-deps=true`).

## 5. Self-Rating (1–10)
- **Discipline (8/10):** Shipped the full end-to-end MVP, CI, and deployment, though I need to keep daily commits spread across the week.
- **Code quality (8/10):** Clean TypeScript, Zod validation, and 8 passing unit tests with zero double-counting.
- **Design sense (8/10):** Clean dark UI with clear savings hierarchy and `INFERRED` badges.
- **Problem-solving (9/10):** Debugged Next.js 16 build errors, Gemini model deprecation, and Supabase RLS permissions systematically.
- **Product thinking (8/10):** No-login flow, honest low-savings messaging, and clear Meterline lead-gen funnel.
