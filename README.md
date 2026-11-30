# Sharda Offset

Printing portfolio and enquiry site for Sharda Offset in Nadiad, Gujarat. The customer site runs on Next.js App Router, React 19 and Tailwind CSS. Prisma and PostgreSQL store the catalogue, settings, enquiries, owner account and analytics.

## Local development

Use Node.js 22 and a dedicated local PostgreSQL database. Create an untracked `.env` file with the following variables.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Use a dedicated development or test database locally. |
| `AUTH_SECRET` | Random server-only secret of at least 32 characters used to sign owner sessions. |
| `SITE_URL` | Optional canonical HTTPS production origin. Defaults to the existing Sharda Offset Vercel URL. |
| `VERCEL_ENV` | Supplied by Vercel. Preview and development deployments receive noindex directives. |

```bash
npm ci
npm run db:push
npm run db:seed
node scripts/create-owner.mjs
npm run dev
```

`npm ci` generates Prisma Client through `postinstall`. Run `npm run db:generate` after schema changes. The push, seed and owner commands write to the configured database. Use a dedicated local database for the walkthrough. Open `http://localhost:3000` for the customer site and `/admin/login` for the owner workspace.

## Owner workflow

Sign in with the owner account. Create categories and services before adding samples. On each sample, add the image URLs in display order and use the active and featured controls to set visibility. Review incoming requests in **Enquiries** and update their status after follow-up. **Website settings** controls public contact details and the logo. **Website activity** on the dashboard uses first-party events.

Public settings, and the detail queries used by both page metadata and rendering, are deduplicated within each server render. New requests read current catalogue and settings data. Owner data uses authenticated reads and private, no-store responses.

## Images and motion

Keep the existing image store. Use direct, publicly accessible image URLs. Next.js optimizes local `/images/` assets and standard Cloudinary image-upload URLs. Other existing HTTP(S) image sources load directly in the browser and may transfer the full original. Sample details preserve aspect ratio and link to the original image. Broken sources show a visible fallback.

The homepage uses CSS paper layers, the three-card product hero and CSS scroll effects. One customer-layout controller handles entrance animations and page transitions. Fine-pointer desktop devices load the shared cursor effects and Lenis on demand. Touch devices use native scrolling. Reduced-motion preferences and document visibility are respected.

## Verify and build

```bash
npx next typegen
npx tsc --noEmit
npm run lint
npm run build
npm audit
```

Use `npm start` with your test database to verify a production build. The HTTP smoke suite needs a separate local database, an owner account, and a website settings address containing `Local QA fixture`. It creates sample, category, service and enquiry records and temporarily updates the fixture business hours. Set `SMOKE_ISOLATED=1`, `SMOKE_OWNER_EMAIL`, `SMOKE_OWNER_PASSWORD` and optionally `SMOKE_BASE_URL` (default `http://127.0.0.1:3406`), then run `npm run test:smoke`.

## Deployment

Use the existing Node.js Vercel deployment and PostgreSQL connection. Verify the production settings, canonical URL, preview noindex behavior, hosting plan eligibility, and image transformation usage with the account owner. Runtime database access is required for dynamic public pages, enquiries and the owner workspace. The build generates Prisma Client without querying the database during route collection. See the release checks and remaining items in [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md).
