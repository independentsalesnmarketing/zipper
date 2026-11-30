# Internet 4 ALL — F1–F4 source checkpoint
November 30, 2026. Baseline 20322cfbb6a4ce195c0c681fea79ff4e087d2627. No build or deployment.

## F1: approved commercial rates
October 26 approved website commit 125cc5310724bdd03ed6312936ccf319fec1bfee (`src/data/providers.json`, `src/data/offer-details.ts`) and Michelle Nelson's October 22/26 correspondence are the controlling evidence. Original SharePoint white sheets were not independently retrieved. The approved catalog overrides imported price research. Kinetic $19.99/29.99/39.99/59.99/79.99; Brightspeed $59.99/79.99/89.99; Optimum fiber $35/45/55/65; Frontier $29.99/44.99/64.99/79.99/104.99/124.99. Preserve checkout labels and commercial territories. Optimum cable price unset rather than substituting fiber rates. Unconfirmed rewards and incompatible promotional prices suppressed; material approved billing and eligibility conditions preserved. Generated registry and ZIP lookup compile verified. Other providers' existing guide prices reviewed against official product pages; address-specific deals, eligibility and expiry still require confirmation, and no newly researched offer is treated as dealer authorization. Verizon wireless remains on hold.

## F2: extraction and independence
FIN snapshot tree 8ca0fd7066ba1451ee1fc50c136ec855f2288505; I4A baseline tree d1de6c0b55d2c75b4caa774f87fa6dfae9d21f29. Full Git tree comparison (402 I4A entries; 31,149 FIN entries, neither truncated): no identical src/ blob hashes; 30 identical public assets, all provider-logo files. Shared carrier logos are expected; not shared site branding. Ten representative FIN modules and ten I4A modules inspected, 154 extracted long literal prose phrases (87 + 67 across two batches), no normalized exact phrase hits in paired I4A sample. This is not an exhaustive near-duplicate HTML audit. FIN uses a React home-map presentation and concentric-ring logo; I4A retains original Astro storefront and map-pin logo. FIN's city source SEO incorporates imported ZIP-research sentences; I4A uses shopping-intent metadata independently. The I4A local editorial adapter previously passed source prose to templates; now extracts facts from nine supported evidence categories and writes new customer-oriented text. 6,122 city evidence records, 6,062 with eligible facts in source inventory. Raw source data preserved for provenance, not rendered through this adapter. Distinct I4A canonical domain and existing analytics identifier retained; FIN production analytics configuration not independently confirmed. Further near-duplicate, rendered appearance and analytics validation remain for final quality checks.

## F3: competitive search presentation
Observed search-result titles/snippets and landing-page content, not a geographically personalized Google ranking study or raw HTML head extraction. Examples and strategic response:
- BroadbandNow, https://broadbandnow.com/Ohio/Cincinnati : provider counts, rankings, date; I4A avoids repeating unsupported rankings and date stuffing.
- HighSpeedInternet, https://www.highspeedinternet.com/oh/cincinnati : best-provider list; I4A focuses on shopping plans.
- Allconnect, https://www.allconnect.com/local/oh/cincinnati : comparison, finding plans; I4A uses local shopping and address check.
- InMyArea, https://www.inmyarea.com/internet/45240/providers : ZIP plus price hook; I4A ties price to approved evidence and location.
- Reviews.org, https://www.reviews.org/internet-service/windstream-internet-review/ : product review/question; I4A focuses on plan-selection intent.
- WhistleOut, https://www.whistleout.com/Internet/Providers/T-Mobile/United-States/Ohio : provider/state plan comparisons; I4A uses concise named product and relevant location.
- Rural/small-market comparison: https://www.reviews.org/internet-near-me/oh/fayette/ : local plans and prices; use real local options, not invented provider counts.
- State research: https://broadbandnow.com/Ohio and https://www.allconnect.com/local/oh : distinguish state directories from city-level shopping.
Google guidance: https://developers.google.com/search/docs/appearance/title-link and https://developers.google.com/search/docs/appearance/snippet . Titles and snippets may be rewritten; no promise of rankings or CTR. Do not manufacture uniqueness, freshness, ratings, or superlatives. Use natural service and geography, verified pricing where useful, clear consumer benefits.

## F4: source metadata implementation
Central `src/lib/i4a-metadata.mjs` resolver integrated in Base. Applies to national, city, neighborhood, ZIP, state, provider, provider-city, provider-state, comparisons, deals, supporting content, articles and categories. Open Graph and Twitter consume the same title/description through Base. All 47,925 currently indexable paths evaluated: 47,920 distinct titles and descriptions; five remaining same-place neighborhood alias pairs intentionally not disguised by artificial wording. Phase 7 should reconcile exact identities, ZIP sets and historical signals before redirects or canonical decisions. No publication change here.
- TX: houston-northside-northline / northsidenorthline
- CA: baldwin-hillscrenshaw / los-angeles-baldwin-hills-crenshaw
- MD: baltimore-gwynns-falls-leakin-park / gwynns-fallsleakin-park
- MD: baltimore-ridgely-s-delight / ridgelys-delight
- WA: brownes-addition / spokane-browne-s-addition

Regression: 108 tests passed in full source suite, then 2 focused tests passed after minor final copy/metadata refinements. Build and live page rendering intentionally excluded. F2/F3 limitations and F4 duplicate identity findings remain explicitly documented, not marked fully resolved.
