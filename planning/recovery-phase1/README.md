# Recovery Phase 1 — Source reconciliation checkpoint (2026-12-01)

Status: **PARTIAL, not a phase-completion certificate.** This recovers the source inventory and priority restoration ledger after the earlier audit package was lost at branch-update approval. No frontend, pricing, or deployment edits in this commit.

## Pinned source evidence
- Original production: 84c2a6da6110a2ef16335482216917f15701b0ff
- Redevelopment PR #16: 1cb6bdd2f04e8decbaf8a55227c47bce28263727
- FIN pricing main: 8ca0fd7066ba1451ee1fc50c136ec855f2288505
- FIN national static pilot / Xfinity territory: b3f34ec7ebaa96b0c085d39c1e3e11f36cc7362e
- Recovery branch base: cf1d4605927d3ef727a1d3c13e44adb539667754

## Inventory totals
- original_files: 125
- preview_files: 191
- identical: 8
- modified: 113
- absent: 4
- original_pages: 60
- original_components: 13
- fin_frontend_files: 30353
- dataset_groups: 73

Exact original path, blob and byte-size comparison is in original-source-inventory.json; FIN asset family inventory and intended destinations are in fin-dataset-destinations.json. A matching filename is NOT functional parity. Changed files require semantic verification. Raw FIN source archive and map assets are not to be copied wholesale to public hosting.

## Priority original section restoration (direct source inspection)
- ZIP: original 89,519 bytes vs preview 17,434; restore prominent location hero, original local provider search, provider cards, technology and value/fastest/cheapest/activity comparisons, all plans, complete buying/switching/saving guide, assistance, nearby ZIPs/areas, city/state links and FAQ. Shared replacement components need explicit section parity, not merely file presence. Preserve new on-demand objective network report and commercial gates.
- City: 75,320 vs 53,965; original City Broadband Snapshot, exact-address search, provider categories, technologies, plan comparison, coverage and value, speed/budget/activity, full plan list, local guide, assistance, ZIP table, nearby cities and neighborhoods, FAQ. Preview has many of these headings; add all ZIP-level evidence, comprehensive local research, objective networks distinct from partner coverage, restore exact-address workflow. Do not imply lost sections solely based on source size.
- Neighborhood: 64,434 vs 14,491; restore neighborhood snapshot, original provider-search experience, comparison, connection types, state context, speed guidance, budget, moving checklist, ZIP coverage table, best ZIP lookup, nearby neighborhoods, related areas and FAQ; verified geography only.
- State: 68,234 vs 9,963; restore address search, category winners, connection types, landscape, provider catalog and comparison, coverage/value, fastest/cheapest/activity, plan list, broadband report card, connectivity and demographics, availability and savings guide, assistance, major cities, adjacent states and FAQ.
- Provider: 52,850 vs 43,431; original plan/overview/technology/features/pros-cons/coverage/service cities/customer experience/address search/pricing/deals/gaming-streaming/FAQ/resources and comparisons mostly still represented; verify substantive content and plan-selection parity; retain current approved pricing and nonpartner price evidence.
- Directory: 68,850 vs 33,886; original ZIP search, results, maps, filters, all-provider overview, partner recommendations, comparison and discovery links. Restore objective informational discovery and separate commerce; do not make nonpartners orderable.
- Home: 25,608 vs 25,389; original situation-based pathways, ZIP lookup, provider discovery, three-step customer journey, resource and state links, FAQ. Preserve corrected truthful claims and the original shopping experience, not unsupported marketing claims.
- Check availability: 19,482 vs 14,802; original address input, service results, map, technology explanation, providers, alternative address handling, state links and FAQ. Preserve distinct address-verification purpose; ZIP coverage alone is not exact-address service qualification.
- Shared components: Assistant and GeoNudge absent at same path; determine equivalent customer assistance/location prompting. ProviderSearch, CoverageMap, SearchBar are substantially smaller; verify interaction, filters, map and location propagation. Preserve lead submission/checkout contract; don't restore obsolete paid API, secrets or metered infrastructure.
- Supporting pages: business-internet, cable-tv, internet-and-phone, internet-for/audience, internet-types/type, switch, switch/provider, tv-providers reduced to generic wrappers; preserve useful original editorial depth and relevant customer actions, with commercial eligibility guard. Monopoly report and low-income guide substantially shortened; preserve evidence-based content, do not restore unsupported or expired claims. provider-programs redirect requires preservation of legitimate assistance content at maintained destination. Remaining original pages and components have individually listed destinations in inventory; semantic audit outstanding.

## Transfer evidence and constraints
Previous audit reported 41,209 ZIPs, 6,125 cities, 13,742 neighborhoods, 15,565 ZIP-city associations, 23,202 ZIP-neighborhood associations and 24,477 editorial findings across 26 categories, 7,891 ZIPs and 6,122 cities. Counts carried forward from supplied prior audit, not independently recomputed here. Current source-manifest independently confirms 41,209 ZIPs, 17,628 positive ZIPs, 26,283 pairs, 6,125 cities, 13,742 areas, 6,122 city editorial sources and 36 plans. FIN city research manifest separately lists 26,702 cities (26,365 with research), 33,415 city-local ZIP previews and 30,458 network ZIP profiles: different scope, do not subtract city counts as if identical. FIN national pilot manifest reports 41,730 ZIP rows and 918 raw-market shards; separate from I4A's registry. Source local-editorial.mjs explicitly permits 9 categories, requires local ZIP, date 2025-12-31 and refs, and stops at 2 facts per city. Prior audit calculated max 11,456 displayable findings; 8,499 city, 2,392 independent ZIP, zero neighborhood and 30,318 unassigned primary postal destinations. Preserve approved provider priorities, full Xfinity footprint without priority change, existing contract territory restrictions for others, objective vs commercial distinction, no invented rates, no new database/API/hosting, static deploy and approved geographic SEO gates; no blanket ZIP-to-address-checker redirects. Do not copy unsupported original claims. No production deployment until comparative acceptance.

## Remaining Phase 1 closure gates
1. Full semantic section, control, route and data-contract comparison for every changed original page/component and supporting feature, including removed files and equivalents.
2. Enumerate and reconcile all 26 editorial research categories and source field/record equivalence, document missing and intentionally excluded evidence with rationale; validate FIN maps and supporting research datasets against actual consumers.
3. Match approved governing specs and exact commercial/SEO configuration against source; verify Google Drive backup and checkpoint readback. No Phase 2 or production promotion before closure.
