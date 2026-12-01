# Mapa magazine redesign — 2026-12-01

The existing gaming portal now uses an editorial layout: a compact dark masthead, five linked cover stories, independent news columns, reviews and hardware modules, a full game catalog, mobile games, online games, galleries and rankings. Category, search, article and policy pages share the same responsive design.

The imported geometry styles and carousel scripts are no longer loaded. The new `magazine.css` and `magazine.js` provide the site layout and accessible progressive enhancement. No framework, remote font, tracking service or new package was introduced.

## Content preservation

The source of the comparison is the complete translated source edition deployed at `379862a26f52e91ad8eab4b1c2e90ab4fd3d0752`, including both `home.ejs` and the original header's game directory. `content-baseline.json` records its unique link destinations and labels, image paths and text nodes. It is not a comparison against later changes on the external source website.

`content-comparison.json` records **zero missing text nodes, link identities or original image paths**. All eight original sections and all 120 news items remain server rendered. The original directory is now a named, expandable browse area; content panels use keyboard-operable tabs. Only duplicate carousel thumbnail controls were removed, while every original image remains represented. No long headline was shortened or clamped.

The published Monster Hunter article was also checked separately: the complete body text is unchanged from the public backend response, both original images load, the original `/conteudo/fb667641f6f815d5` address stays canonical, and the Ali213 source credit remains visible. The collection, translation, mitmproxy image capture, publication, media proxy and sitemap implementation are unchanged.

## Validation

- TypeScript check and all 62 project tests passed.
- Local headless Playwright Chrome: 45 checks, 18 screenshots, no page errors.
- Home/menu/search/directory checked at 320, 375, 768, 1080 and 1440 px with no horizontal overflow.
- All four main news subjects, three original news selections and ten featured-game tabs checked, including keyboard navigation.
- Category, search results, empty search, published article, source attribution and no-JavaScript fallback checked.
- Ads, analytics, Portuguese language metadata, indexing rules, canonical paths and domain isolation remain covered by the project tests.

Run the interactive checks only against a local preview with the public Mapa content fixture (including the published Ali213 article ending in `1057981.html`):

```powershell
$env:PLAYWRIGHT_MODULE='E:/brazil_site_group/admin/node_modules/playwright'
node scripts/verify-mapa-magazine.cjs
```

The verifier uses an independent headless Chrome session. It does not open or control the user's browser. Local article-media requests are fulfilled from the existing public production media endpoint for visual QA.
