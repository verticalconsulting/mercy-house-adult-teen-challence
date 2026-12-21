# SEO / AEO / GEO onboarding — baseline audit

**Site:** https://mercyhouseatc.com · **Audited:** 2026-12-17 · **Last publish:** 2026-12-14
**Stack:** Base44 (Vite + React SPA) behind HadoSEO prerendering. No SSR.
**Scope:** Phase 0 of `site-seo-aeo-geo-onboarding` — intake, baseline, rendering gate.

> **Update 2026-12-18 (track 1):** `/thrift-store` is now `noindex` in the canonical map and out of `public/sitemap.xml` (regenerated: 30 URLs, `/refer` included, pending testimony URLs excluded). `docs/hado-redirects.csv` was rewritten in HadoSEO's import format (`source,destination,type,status_code,notes`, 32 rules); the previous `source,destination,type` file was not importable. Remaining owner steps: import the CSV, publish, resubmit the sitemap.

---

## 1. Rendering gate: PASS

HadoSEO serves a rendered snapshot to non-JS clients. Verified with a plain `curl` (no JS):

| Check | Result |
|---|---|
| Per-route `<title>` in raw HTML | Pass — e.g. `/programs-locations/mens-campus` → "Men's Recovery Program \| Mercy House Adult & Teen Challenge" |
| Self-referencing canonical in raw HTML | Pass on 30 of 31 sitemap URLs |
| `<h1>` present, exactly one | Pass on all 31 URLs |
| JSON-LD in raw HTML | Pass — Organization / NonprofitOrganization / LocalBusiness / WebSite / BreadcrumbList / WebPage / BlogPosting / FAQPage |
| Body copy | Pass — no page under 300 words (range 474–1,904) |

Inner pages are visible to social and AI crawlers. No dynamic-rendering blocker.

## 2. Baseline numbers

| Metric | Value | Source |
|---|---|---|
| Clicks (28 d) | 518 | Search Console, snapshot 2026-12-16 |
| Impressions (28 d) | 8,221 | same |
| CTR | 6.3 % | same |
| Average position | 11.6 | same |
| Top queries | "mercy house", "mercy house adult and teen challenge", "mercy house jackson ms", "mercy house teen challenge", "mercy house georgetown ms" | same — **all brand** |
| Sitemap submitted / indexed | 37 submitted, 0 indexed from that file | Search Console sitemaps API |
| Platform SEO score | 60/100 (grade D): 1 failing check, 5 warnings | Base44 SEO & GEO |
| GA4 snapshots | all zeros since 2026-12-14 | AnalyticsSnapshot records |
| Default OG image weight | 893 KB | `family-hero.webp` |

**Read:** traffic is essentially brand-only. Position 11.6 on brand terms with 6.3 % CTR means the non-brand queries this ministry should own ("Christian recovery program Mississippi", "drug rehab Georgetown MS") are not producing clicks yet. That is the growth target, not the brand terms.

## 3. Already in place (do not rebuild)

- `src/lib/canonical-map.js` — single source of truth for 40 canonical routes, legacy aliases, `noindex` and `pendingContent` flags.
- `src/lib/seo.js` — per-route title/description/`noindex`, unmapped-path fallback that self-canonicalises and noindexes.
- `src/hooks/useDocumentMeta.js` — writes title, description, robots, OG/Twitter, canonical, og:url, twitter:url from one URL value.
- `src/components/SeoManager.jsx` mounted once in Layout; detail pages override via `useShareMeta`.
- `scripts/generate-sitemap.mjs` (prebuild) + `public/sitemap.xml`.
- Breadcrumbs + BreadcrumbList, FAQPage on `/faq`, BlogPosting on `/news/:slug`, `public/robots.txt`, `npm run verify:seo`.
- No react-helmet — the existing meta system is equivalent; migrating to Helmet would run two systems. **Skip skill module 1 as written.**

## 4. Defects found (with evidence)

### P1 — deployed build is behind the repo
The live sitemap is a superset of the repo's: it still contains `/donate/monthly`, `/news/ministry-updates` and the five `pendingContent` testimony URLs, and it is missing `/refer`.
Live robots meta also contradicts `canonical-map.js`:

| Path | Should be | Live now |
|---|---|---|
| `/get-help-now` | noindex | `index, follow` |
| `/vehicle-donation-program/form` | noindex | `index, follow` |
| `/files` | noindex | `index, follow` (+ homepage title) |
| `/home` | noindex | `index, follow` |

One Publish clears all of these, provided the sitemap is regenerated at build time (prebuild does this).

### P1 — `/thrift-store` is in the sitemap but Hado snapshots a different domain
`src/pages/ThriftStore.jsx` is a client-side redirect (`window.location.href = 'https://mercyhouseatc.superthriftdeals.org'`). The prerenderer follows it, so `mercyhouseatc.com/thrift-store` returns **200 with SuperThrift's page**, its title, and **no canonical and no robots meta** — a cross-domain duplicate submitted in the sitemap. Fix: 301 it in Hado and drop it from `INDEXABLE_PATHS`.

### P1 — legacy 301s are not live
`/about`, `/volunteer`, `/programs`, `/team`, `/testimonials`, `/vehicle-donation`, `/micro-businesses` and ~23 more return **200** with the homepage title and homepage canonical. `docs/hado-redirects.csv` (30 rows, 301) has never been imported. They are being treated as duplicates of `/`, not as redirects.

### P2 — dynamic content missing from the sitemap
10 published blog posts, 2 published events and the testimony pages are absent. Platform docs give the supported pattern: backend functions that return sitemap XML, listed in a sitemap index at `public/sitemap.xml`, combined by Base44 at `/sitemap.xml`.

### P2 — `llms.txt` points at the staging host
`/llms.txt` is platform-generated and lists `https://mercy-house-hope.base44.app/...` URLs plus duplicate/legacy entries (`/Careers`, `/Programs`, `/VehicleDonation`, `/donate/monthly`). AI crawlers are handed staging URLs. Fix path: SEO & GEO → Site files (own `llms.txt`), or turn off generated llms.txt and deploy our own.

### P2 — soft 404s and trailing-slash duplicates
`/nonexistent-page-xyz` → **200** with homepage title + canonical. `/programs-locations/mens-campus/` → **200**, no redirect. Both should be 404 / 301 respectively.

### P3 — performance and housekeeping
- OG image 893 KB (target ≤ 300 KB, 1200×630).
- PageSpeed API quota exhausted at audit time — rerun before quoting CWV numbers.
- Search Console still holds 8 legacy WordPress sitemaps from 2019, all with errors, still crawled daily.
- GA4 snapshot records are all zero — sync or property wiring needs checking before using them in reports.

## 5. Plan, mapped to the skill's modules

| Priority | Work | Skill module |
|---|---|---|
| 1 | Publish current code; re-run `npm run verify:seo` | Phase 4 |
| 1 | `/thrift-store`: drop from sitemap, 301 in Hado | 4, 9 |
| 1 | Import `docs/hado-redirects.csv`; purge prerender cache | 2, 9 |
| 2 | Dynamic sitemap functions (posts, events, testimonies) + index | 4 |
| 2 | Own `llms.txt` on the canonical domain | 5 |
| 2 | Real 404 status + trailing-slash 301 | 9 |
| 3 | AEO answer blocks (question-led H2s, 40–60 word answers) on Help for Dependency, Men's, Women's, FAQ | Phase 3 |
| 3 | OG image weight, CWV pass | 6, 8 |
| 4 | Monthly: GSC coverage, top 404s → redirects, AI visibility panel | Phase 4 |

## 6. What only the site owner can do

- **Publish** (Publish button, top of the editor) — nothing above reaches Google until the current build ships.
- **Hado dashboard:** import the redirect CSV, set trailing-slash handling, purge the prerender cache.
- **Search Console:** delete the 8 legacy WordPress sitemaps; resubmit `/sitemap.xml` after publishing.
- **Bing Webmaster Tools:** not connected yet; submit the sitemap there for AI-answer visibility.

## 7. Not promised

No rankings, rich results or AI citations are guaranteed by any item above. FAQ and HowTo rich results are heavily restricted by Google; the schema is for machine understanding, not for stars.
