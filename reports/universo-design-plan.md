# Universo Giro — basketball portal

Reference: https://china.nba.cn/index, direct HTTP capture on 2026-11-30 without system/environment proxies. Source HTML, compiled CSS and component markup establish the layout: 52px navy navigation, 1280px desktop container, 123px scoreboard with 10px vertical padding, 640:303 cinematic rotation, 948px/308px editorial columns separated by 24px, four portrait cards per section, compact sidebar, and league footer. Original typography uses system sans-serif; primary #132851 and link #0268d6.

Audience: Brazilian Portuguese basketball readers browsing news, teams, players and game results. Preserve the reference geometry and basketball photography; use Universo Giro branding and clearly identify independent editorial coverage.

Implementation: add domain-only `src/universo-giro.ts`, `views/universo/` partials, `public/universo/site.css`, `site.js`, local images and provenance, plus `src/generated/universo-home.json`. Register middleware in `src/main.ts`. Keep NestJS/EJS, ContentService host resolution, ads and analytics. No new runtime dependency. Existing unrelated worktree changes are excluded.

Data: local editorial reference calls link to source-identified detail pages; full operator-published articles remain SSR from the site's API. Download dated official NBA score/news snapshots for truthful scoreboard content. Search covers both collections. Team and player directories have local detail routes; standings and statistics link to official sources when a verified snapshot is unavailable. Do not invent scores, rankings, live status or reporting.

Responsive: same desktop grid and 821px breakpoint as reference, then fluid hero, horizontally scrollable score strip, 2-column cards, single reading column and accessible collapsible navigation. Add visible keyboard focus, named buttons, reduced motion, no-JS readable content and meaningful empty/404/503 states.

Validation: TypeScript, existing integration suite plus domain-specific HTTP regression coverage for navigation/assets, search, article rendering, canonical/schema, ads/analytics and cross-domain isolation. Browser reference/visual QA was interrupted by physical Escape; do not claim screenshot or pixel-diff validation. Publish using existing Jenkins PC pipeline, verify UAT then promote only that immutable PC image while preserving production API/admin images. Existing server hosting takes precedence over creating unrelated Sites hosting.
