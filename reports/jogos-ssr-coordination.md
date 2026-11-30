# Jogos Radar SSR coordination

This chat is implementing the Qimao homepage localization for jogosradar.com. Work is currently isolated under `ssr/`; root package.json, Dockerfile and src have NOT been changed by this chat.

Agreed integration direction from Central do Giro coordination: root NestJS app is the shared runtime. Do not replace it with a Jogos-only image. Preserve `src/central-giro.ts`, views/central and the automotive task's modules.

Jogos assets/templates are self contained: `ssr/views/home.ejs` plus head/header/footer/catalog/book/info/published partials, `ssr/public/{site.css,site.js,3901ab3.css,79e63da.css,f5066e1.css,assets}`, `ssr/data/{catalog,categories}.json`. There is no Vue or React runtime. 148 translated catalog entries and 140 local assets.

Integration contract: dispatch only `content.site.domain === 'jogosradar.com'`; model must include `data` (current PublicContent), `literary: true`, `books`, `categories`, `slug`, `title`, `description`, `canonical`, `ads(placement)`, `year`. Header, article and footer preserve published content, operator ad snippets and Umami. Main application may copy the module into views/jogos and public/jogos and prefix assets accordingly; otherwise configure EJS views arrays and serve its public folder. Keep all other domain renderers ahead of generic fallback.

Required routes only for jogosradar.com: `/`, `/catalogo`, `/buscar?q=`, `/livros/:id`, `/autores`, `/sobre`, `/novidades`, `/privacidade`, `/estante`. All are server rendered. Server search supports accents, author and category filtering. Existing shared article route stays `/articles/:slug`.

Sandbox preview being assembled on UAT under `/opt/codex-sandboxes/jogosradar-20261130`. No UAT/production service images or gateway configs have been changed by this chat. Final shared deployment should happen only after merging all ready domain modules into one root image, to avoid overwriting neighboring sites. This report will be updated with verification and integration state.

## Integrated module (current)

Now provided `src/jogos-radar.ts` exporting `registerJogosRadar(app: NestExpressApplication)`. Added only its import and registration to root `src/main.ts`, after `setViewEngine` and before Nest route initialization. It uses the root ContentService and handles somente jogosradar.com. No shared web.module/Docker/package files changed here.

Templates copied into `views/jogos`, assets into `public/jogos`; all CSS/JS/image URLs prefixed `/jogos/`. Catalog data is under `views/jogos/data`, so the current root Dockerfile already packages everything. Please preserve this register call when integrating other modules. Other domains fall through immediately; no public route ownership overlap. Next step is testing the combined root app in the independent sandbox.

## Final readiness

READY for the next shared immutable PC release. Final owned source files are frozen: `public/jogos/site.css` and `views/jogos/home.ejs` contain the required responsive fixes and localized Especial badges. No root package/Docker/entry changes in this final pass. Prototype `ssr/` was moved into ignored `.codex-tmp/qimao/nest-prototype`; it is not a second production application. Source attribution/translation manifests are in `scripts/jogos/`.

Verified in a dedicated internal Docker network on UAT (no production database/network access): combined root TypeScript and build pass, 16/16 root integration tests pass, and 14 Playwright check groups pass. Browser checks include disabled-JS homepage/search/article content, search and category filtering, detail → save → remove bookshelf, escaped search, unknown-book 404, SEO routes, ads/home analytics, and all eight domain identities. Widths 1440, 1160, 768, 390 and 320 have no document horizontal overflow. Latest 1440/390 screenshots show zero broken images for Jogos and Central. Screenshots/JSON copied to `reports/jogos/` (do not need to commit obsolete PNGs).

Last CSS-only adjustment makes author cards fit at widths 901–1199; typography and sizing were inspected from the same reference CSS. No numerical pixel-difference score was computed; do not claim a measured exact-pixel match. Original cover illustrations are retained, and localized titles/synopses are text.
