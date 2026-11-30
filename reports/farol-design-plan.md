# Farol dos Slots implementation

Reference: https://zamsino.com/br/brazil/, retrieved 2026-11-30. The live HTML and stylesheet cascade are the design reference, not a design-system export. Browser inspection was stopped by CUA because the Windows URL could not be established confidently. No screenshot/pixel-difference verification may be claimed.

Reuse the root NestJS/EJS runtime, ContentService Host validation/cache, public article snapshots, operator ads, and analytics. Add only src/farol-slots.ts, views/farol/, public/farol/, scripts/prepare-farol-reference.py, tests/farol-slots.test.mjs, and one middleware registration in src/main.ts. Preserve the three existing specialized portals and generic sites.

Design: retain the actual GeneratePress stylesheet order, 1060px container, navy #05052d header/navigation, 32px heading, system fonts, red ribbons, green ranking buttons, 50 comparison rows, 3-column editorial previews, long-form sections and footer. Use Farol dos Slots identity and original editorial copy instead of impersonating the reference site's editor/company. Package visual assets locally with provenance. Keep the reference responsive rules and add only narrowly scoped accessibility/overflow fixes. Known brand adaptation: reference promotional artwork remains identifiable as reference imagery.

Interaction: mobile menu and nested navigation, Read More, local offer detail pages, topic sections, search, published articles, privacy/about pages, robots/sitemap. JOGAR opens a local informational offer page until the owner supplies affiliate URLs. No signup, payment or gambling flow is implemented.

Data flow: validated Host -> ContentService snapshot -> domain-specific middleware -> EJS HTML. Unknown routes 404; disabled sites and unavailable API preserve existing 404/503 behavior. Preview/dev mapping follows the existing runtime. Root and /br/brazil/ resolve to the same homepage with root canonical. Only the PC image is promoted; use current production API/admin image identities at promotion time.

Validation: TypeScript, complete existing test suite, new HTTP/domain/resource/SEO/interaction-contract regression checks, then immutable Jenkins build and production HTTP/TLS verification. Pixel parity remains unverified without a working browser screenshot channel.
