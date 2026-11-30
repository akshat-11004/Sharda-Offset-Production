# Sharda Offset Phase 4 production readiness

Audit and implementation on `feature/phase-4-production-readiness`, based on `884e51a`. Verification uses an isolated PostgreSQL 17 database, a local test owner and fixture images.

## Initial audit

- The homepage already used a three-card CSS showroom with a static fallback. The checkout contained no infinite gallery, Three.js or WebGL renderer. Lenis and original pointer effects provided the existing desktop motion.
- Product cards and sample details fetched original images. The shared fallback illustration was a 2.72 MB PNG. Several gallery routes selected every image even when displaying one image per card.
- The sample detail module queried site settings during import. This caused production route collection to fail when its database was unreachable. Settings were also duplicated across requests and were captured in that module for the lifetime of the process.
- Customer pages shared generic metadata. Canonicals, sitemap, robots and structured data were missing. The owner layout already used metadata noindex.
- Owner authentication used signed HTTP-only cookies and a current Prisma role check. The installed NextAuth package had no application references. Some admin APIs used a page redirect helper and could return an incorrect response for unauthenticated callers. Sample edits did less validation than creates and could expose internal error strings.
- Customer analytics used a missing ingestion route. The owner analytics endpoint read the entire requested event range into application memory. Enquiry submissions waited on an additional analytics write.
- The baseline npm audit reported eight entries, including a critical Next.js entry. The existing `next lint` script was incompatible with installed Next.js 16.

## Changes

- Added responsive Next.js images for local assets and supported Cloudinary upload URLs, reserved image space, and tested broken-image fallbacks. Sample detail previews retain the original proportions and provide a full-size link. The generic fallback WebP is 132,694 bytes, down from 2,721,707 bytes for its PNG source, a 95.1% reduction. Existing image URLs and storage remain supported.
- Split desktop cursor and Lenis modules behind the fine-pointer and motion preference check. Hidden tabs release desktop effects. Native mobile scrolling, shared pointer tracking, reveal effects and page transitions remain in place.
- Reduced catalogue relation payloads and eager link prefetching, render gallery results in batches, and paginate owner samples and enquiries. PostgreSQL now aggregates dashboard analytics, and the recent-event response is bounded to 50 rows.
- Added page-specific titles, descriptions, production canonicals, Open Graph and social cards. Dynamic sample and service routes use catalogue data. The sitemap publishes active public records. The customer layout supplies LocalBusiness and WebSite JSON-LD using settings, and detail pages supply breadcrumb and service markup where relevant. Phone and email links on the contact page use the same settings.
- Added cross-origin write checks, bounded JSON parsing, input validation, security and owner cache headers, and generic server-side failure responses. The public enquiry endpoint validates related records and preferred contact, rejects honeypot submissions, and returns success after the database write. The form blocks repeated simultaneous submits. Login and enquiry forms use POST semantics before hydration to keep field values out of URLs. Enquiry analytics runs after the response and excludes enquiry contact details.
- Restored customer analytics ingestion and deduplicated route views when an existing tracker rerenders. The analytics API drops URL query strings and free-text searches. Owner data still requires the active owner role.
- Added customer error and missing-page states, a keyboard skip link, stronger text contrast and corrected accessible names and semantics. React request-level caching deduplicates settings and catalogue detail reads shared by metadata and rendering. New requests read current values and protected responses remain private.

## Local performance comparison

Three runs per build on the same Chrome installation and database fixtures, with a fresh 390 × 844 mobile context, device scale factor 2, fourfold CPU slowdown, 150 ms simulated network latency and 1.6 Mbps download. Values below use medians unless shown as ranges. Navigation-tap timing is the maximum observed Event Timing duration for the two menu taps in each run. It is a lab interaction sample.

| Homepage measure | Before | After |
| --- | ---: | ---: |
| Largest Contentful Paint | 1,248 ms | 1,708 ms |
| LCP range | 1,180–1,712 ms | 1,224–2,244 ms |
| Cumulative layout shift observed | 0 | 0 |
| Transferred initial same-origin JavaScript | 158,704 bytes | 152,251 bytes |
| Document response start | 152 ms | 318 ms |
| Navigation tap duration | 96 ms | 64 ms |

The hero headline was the LCP element in every run. The updated build transferred less JavaScript and responded faster to menu taps. Median LCP was 460 ms slower and varied with document response time. An earlier run of Phase 4 also showed slower responses, including a 3.78 s LCP. These runs used local image fixtures. Production image-host latency and real-user p75 LCP, INP and CLS remain unverified.

One Lighthouse 13.6 mobile audit per build used default throttling and local image fixtures.

| Lighthouse homepage result | Before | After |
| --- | ---: | ---: |
| Performance | 98 | 68 |
| Accessibility | 96 | 100 |
| Best practices | 96 | 100 |
| SEO | 100 | 100 |
| Simulated total blocking time | 157 ms | 4,413 ms |

The after trace includes 15 long tasks, up from four. Lighthouse attributed part of the reduction in performance to JavaScript execution and reported several long tasks without attribution, including the longest one. These results warrant another trace on a production-like host. Raw Lighthouse reports are saved as `build/phase4-qa/lighthouse-before.html` and `build/phase4-qa/lighthouse-after.html`.

## Verification

- Production build, TypeScript and ESLint pass. Baseline compiles with the isolated database but fails route collection with an unreachable database. Phase 4 builds with the unreachable database URL and serves normally against the isolated test database.
- Chromium checked all requested viewport sizes from 320 × 568 through 1920 × 1080 across the homepage, gallery, sample and service details, About, Contact and owner login. Checks covered gallery search and filtering, product jump, desktop cursor and Lenis, mobile navigation, browser history, a preselected sample enquiry, submission, owner sign-in, owner screens, reduced motion and broken-image fallback. The final run found zero horizontal overflow or uncaught page errors.
- Axe WCAG A/AA checks identified contrast, accessible-name and definition-list issues. The retest reported zero violations across the homepage, gallery, About, Contact, owner login and signed-in dashboard.
- Parsed canonical URLs, social image metadata and JSON-LD on six public routes. Local checks also verified sitemap exclusions and the owner login's noindex and no-store headers.
- All 37 isolated HTTP smoke checks passed. The suite exercises owner redirects and API authentication, invalid JSON, sample/category/service creation, sample editing, sitemap and missing samples, enquiry persistence and status, analytics, settings freshness and logout. The final build also rendered the login and enquiry forms with POST semantics.
- npm audit now reports zero critical and four high entries, which trace to two advisories under Prisma configuration. No production migration, environment change or deployment was performed.

Chromium captures are in the local `build/phase4-qa/screenshots/` directory.

## Remaining release work

| Priority | Item | Release check |
| --- | --- | --- |
| Critical if applicable | Vercel plan eligibility | The account plan could not be verified. Vercel restricts Hobby to personal, non-commercial use. Confirm that the existing deployment uses an eligible plan before a business release. Verify image-optimization usage and plan limits. [Vercel Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines) · [Image optimization limits](https://vercel.com/docs/image-optimization/limits-and-pricing) |
| High | Prisma configuration advisories | npm proposes a Prisma 7 upgrade to fix the remaining findings. The affected dependencies are under Prisma configuration. The current owner and customer request handlers do not pass public input to those libraries. Evaluate the supported upgrade separately with regression tests. [DeepmergeTS advisory](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) · [Effect advisory](https://github.com/advisories/GHSA-7589-6fvf-x4pw) |
| High | Durable rate limiting | Bounded JSON, same-origin checks and the enquiry honeypot handle common malformed submissions. Login, enquiry and analytics requests remain unthrottled across instances. Choose a limit supported by existing infrastructure before relying on these endpoints under abusive traffic. |
| High | Mobile Lighthouse regression | Repeat the mobile trace on a production-like host. Investigate the framework JavaScript and unattributed long tasks, and compare document response latency with the baseline. |
| Medium | Real-device and production QA | Run the representative workflows on a physical Android device and iPhone, Firefox and Safari, then check field Core Web Vitals and Lighthouse on an approved deployment. Validate live social previews, sitemap and rich results with public URLs. |
| Medium | Image origin coverage | HTTP(S) origins outside the configured optimizer use browser-native source delivery. Confirm that real photographs load in the deployed environment and review image size and transformation usage. |
| Medium | Growth and caching | Large portfolios still load searchable card data for all active samples on the gallery route. Profile production-scale queries before adding indexes such as `Sample(isActive, createdAt)`, `SampleImage(sampleId, sortOrder)` or `AnalyticsEvent(event, createdAt)`. Each index requires a separately approved migration. |
| Medium | Browser security policy | Enforced CSP covers frames, objects and base URLs. Plan and test a nonce-based script/style policy separately. Check platform HTTPS and HSTS behavior on the approved production host. |
| Low | Analytics sessions | Existing historical session IDs still contribute to the admin count. The customer tracker does not assign new visitor identifiers, so the session count should not be used as a unique-visitor measure. |

Release assessment pending plan confirmation, the security items above, and deployment verification. Verify canonical and preview configuration, existing database connectivity and owner access, and a representative set of public images before release.

## Dependency changes

- Updated Next.js from 16.3.8 to 16.4.6 and Zod from 3.25.76 to 4.6.7.
- Added ESLint 9 and the matching Next.js ESLint configuration as development dependencies.
- Removed the unused NextAuth package. Owner login still uses the existing cookie and password implementation.
- Prisma and the schema stay on their existing versions. Playwright and axe are local verification tools outside the application dependency tree.

## File inventory

### Modified

- `ASSET_LICENSES.md`
- `README.md`
- `app/(customer)/about/page.tsx`
- `app/(customer)/contact/page.tsx`
- `app/(customer)/layout.tsx`
- `app/(customer)/page.tsx`
- `app/(customer)/samples/[slug]/page.tsx`
- `app/(customer)/samples/page.tsx`
- `app/(customer)/services/[slug]/page.tsx`
- `app/admin/(protected)/enquiries/page.tsx`
- `app/admin/(protected)/page.tsx`
- `app/admin/(protected)/samples/page.tsx`
- `app/api/admin/analytics/route.ts`
- `app/api/admin/categories/[id]/route.ts`
- `app/api/admin/categories/route.ts`
- `app/api/admin/enquiries/[id]/route.ts`
- `app/api/admin/samples/[id]/duplicate/route.ts`
- `app/api/admin/samples/[id]/route.ts`
- `app/api/admin/samples/[id]/toggle/route.ts`
- `app/api/admin/samples/route.ts`
- `app/api/admin/services/[id]/route.ts`
- `app/api/admin/services/route.ts`
- `app/api/admin/settings/route.ts`
- `app/api/auth/login/route.ts`
- `app/api/enquiries/route.ts`
- `app/api/samples/route.ts`
- `app/globals.css`
- `app/layout.tsx`
- `components/admin/AdminImage.tsx`
- `components/admin/AdminUI.tsx`
- `components/admin/LoginForm.tsx`
- `components/customer/EnquiryCta.tsx`
- `components/customer/EnquiryForm.tsx`
- `components/customer/Hero.tsx`
- `components/customer/Navbar.tsx`
- `components/customer/PageViewTracker.tsx`
- `components/customer/SampleCard.tsx`
- `components/customer/SampleGallery.tsx`
- `components/customer/SampleImageGallery.tsx`
- `components/customer/SampleViewTracker.tsx`
- `components/customer/ServiceGrid.tsx`
- `components/customer/ServiceViewTracker.tsx`
- `components/customer/motion/CustomerMotion.tsx`
- `lib/auth/require-owner-api.ts`
- `lib/auth/require-owner.ts`
- `lib/site-settings.ts`
- `next.config.ts`
- `package-lock.json`
- `package.json`
- `postcss.config.mjs`
- `scripts/create-owner.mjs`

### Added

- `PRODUCTION_READINESS.md`
- `app/(customer)/error.tsx`
- `app/(customer)/not-found.tsx`
- `app/api/analytics/route.ts`
- `app/robots.ts`
- `app/sitemap.ts`
- `components/ResponsiveImage.tsx`
- `components/customer/JsonLd.tsx`
- `eslint.config.mjs`
- `lib/analytics-ingest.ts`
- `lib/auth/owner.ts`
- `lib/catalogue.ts`
- `lib/image-source.ts`
- `lib/request-json.ts`
- `lib/sample-input.ts`
- `lib/seo.ts`
- `proxy.ts`
- `public/images/product-placeholder.webp`
- `scripts/production-smoke.mjs`
