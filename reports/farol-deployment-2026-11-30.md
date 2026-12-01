# Farol dos Slots deployment verification

- Production: https://faroldoslots.com.br/
- Reference: https://zamsino.com/br/brazil/
- Deployed source: `5ffc01b2675921a45dd5b1aa5aafd5dd3be708fe`.
- Shared release: Jenkins PC #6 and production #10 succeeded. Only PC was replaced; live API/admin were preserved by the release owner.
- Local and Linux CI: 21 tests passed, including 5 Farol HTTP regression checks. TypeScript and production build passed.
- Independent public HTTPS verification: homepage 200, 50 comparison rows, all 209 homepage internal page/resource URLs returned 200. Local offer details, search, /br/brazil/ root canonical, sitemap and response security headers passed.
- JOGAR opens local offer explanations, as explicitly selected by the owner. Affiliate destinations remain to be supplied.
- Visual implementation follows the imported reference stylesheet cascade and local images. The header/editor/footer use Farol identity and original editorial descriptions. Promotional raster artwork retains embedded source branding. Runtime does not load reference scripts, CSS, images or redirects from zamsino.com.
- Browser limitation: CUA stopped because it could not verify the Windows browser URL confidently. No browser screenshots, rendered interaction test, visual comparison or zero-pixel-difference claim has been made. Desktop/mobile rules were preserved and inspected in source, with HTTP/static resource checks completed.
- Machine-readable public verification: `E:/brazil_site_group/reports/farol-reference/production-verification.json`.
