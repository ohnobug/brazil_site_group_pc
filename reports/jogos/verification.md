# Jogos Radar verification — 2026-11-30

Implementation is integrated into the shared NestJS MVC runtime. Only jogosradar.com is selected by `registerJogosRadar`; all other hosts pass through. No Vue/React bundle is served by this renderer.

All execution and browser checks used dedicated Docker containers under `/opt/codex-sandboxes/jogosradar-20261130` on UAT. Runtime/browser/mock-content containers are attached to an internal network, without production volumes, credentials or database access. Application mounts are read-only. Browser execution did not operate the user's desktop.

Passed: TypeScript, build, 16 combined root integration tests, and 14 Playwright check groups. The browser journey covers SSR homepage and published article, local search with/without JavaScript, accent matching, category filter, book detail, save/remove bookshelf, escaped search input, empty results, 404, robots/sitemap, ads, one-time home analytics and all other public host identities.

At 1440, 1160, 768, 390 and 320px, document scroll width equals viewport width. Fixed-width reference layout and Portuguese label collisions were repaired. At 1440/390px all requested homepage images loaded successfully. Screenshots were inspected for the homepage header, hero, category tiles and rankings. No numerical pixel-difference comparison against the original was computed.

Artifacts: `qa.json`, `visual-final.json`, `jogosradar.com-1440-final.jpg`, `jogosradar.com-390-final.jpg`; obsolete initial PNGs are diagnostic only and should not be shipped. The illustrations and original cover art are retained; the title/synopsis/interface text is localized into Brazilian Portuguese. Book pages are catalog introductions, not unlicensed claims to complete Portuguese translations.

Publication is owned by the shared BrasilGiro release task. Final image must include the current Jogos CSS and home template as well as Central's latest responsive/data fixes. Only PC should change; API and admin images must remain the live production versions.

## Production result

Published successfully at https://jogosradar.com/. Shared release owner confirmed production health, Nginx and TLS checks passed. Public verification independently confirmed a 200 homepage with 174,868 bytes of server-rendered HTML, `pt-BR`, correct canonical and one localized H1, no Chinese text nodes, and 65 working local homepage assets. Search, category, book detail, robots and sitemap return 200; an unknown book returns 404. Served CSS matches the final checked-in CSS after CRLF/LF normalization. Details are in `production.json`.
