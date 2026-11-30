# Internet-4-All — relaunch deployment contract

## Source and build

Use only the isolated `internet4all-relaunch-2026-11-29` branch until the owner authorizes promotion. Astro is static; `npm ci` then `npm run build` compiles the local market/ZIP shards, generates HTML, validates the authoritative publication ledger, and writes the sitemap and redirect files in `dist/`. The existing Netlify project and domain remain unchanged. No new backend, coverage database, paid coverage API, SSR or prefetch is required.

## Preview and release

- Do not perform production deployment or enable `I4A_RELEASE_AUTHORIZED` until all source and rendered QA, live lead receipt, and billing/control gates pass. The default build is noindex/nofollow with an empty sitemap. Authorized output includes only approved ledger routes and exact redirects.
- Use `node --test tests/*.test.mjs` after `node scripts/compile-static-lookup.mjs` for source regressions; this does not replace the Phase 10 full Astro build and browser tests. The generated ledger, not a fixed page count, controls sitemap eligibility. Sitemaps are split into groups of up to 10,000 URLs. Validate actual HTTP, canonical URLs, redirects, links and content before Search Console submission.
- Confirm Netlify team credit headroom and project-specific bot/rate controls; preserve legitimate Google/Bing traffic. The 3,000-credit monthly budget is a shared-team target, not a guarantee. Validate initial shopping transfer <=300 KB compressed and <=15 requests, additional lookup <=50 KB, maps on demand; review actual traffic and usage. Do not decommission the existing database before verified no-database release and recoverable backup.
- Existing `PUBLIC_LEAD_WEBHOOK_URL` remains the only intake endpoint. Keep its value private. Default browser delivery retains the original single no-CORS POST, but reports receipt pending, not success. `PUBLIC_LEAD_ACKNOWLEDGEMENT=true` is an opt-in for a readable JSON acknowledgement from the same endpoint, only after a controlled test proves CORS/receiver behavior. No automatic retry when delivery is ambiguous. Confirm exact reference in the receiver and notification separately. Do not send synthetic customer identity information, rotate/revoke the exposed historical credential, and verify actual script properties and data-handling procedures before release. The repository Apps Script reference copy is not a deployment instruction.

## Provider branding (Logo.dev)

All 9 wired programs and the 2 enabled supplemental programs use bundled WebP artwork first. An optional `PUBLIC_LOGO_DEV_PUBLISHABLE_KEY` (publishable `pk_` key only) enables the reviewed domain-matched CDN fallback if a local image fails; otherwise branded initials appear. No runtime search API, secret key, additional backend, or remote fetch is required for healthy bundled assets. Set the publishable key in the existing build environment if CDN fallback is wanted; the footer attribution appears when configured. Do not use a REST API secret or change the provider eligibility/ranking for artwork. Validate the fallback and live CDN at final browser testing.
