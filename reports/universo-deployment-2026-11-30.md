# Universo Giro production release

- Public URL: https://universogiro.com.br/
- Feature commit: `38a7b5278b89dca47bbcab248af0b6249dd13663`.
- Deployed source: `494336fab32ff721ef9f546eb6e94c5956340e9d` (feature commit plus the concurrent Rota verification documentation; no additional runtime changes).
- PC image digest: `sha256:0c130fc59a9aab12810e39f19420983d0f9816673a9a622144ffa118ba05de16`.
- Jenkins PC #10 and production #13: SUCCESS.
- Preserved production API `ae599f277ea55279f73690abee84ef6692c60a1f` and admin `34f1be7ad6cca23404679c614c25aa033b4f7e9d`.
- Database backup before promotion: `20261130T111928077825Z.sql.gz`.
- TypeScript/build passed, 32 Node integration checks passed, 14 deployment checks passed. Nginx config/reload, container health, production TLS and public site checks passed.
- UAT and public production each passed 139 internal page/resource checks. All eight public business-domain homepages returned 200. Detailed HTTP evidence: `universo-uat-2026-11-30.json` and `universo-production-2026-11-30.json`.

The Portuguese portal follows the captured NBA China geometry: 52px navy navigation, 1280px content, 640:303 hero, 948px/308px columns, portrait media cards and compact league sidebar. It includes 21 dated editorial summaries, 10 official-video source links, 10 game results, 30 team pages, 8 player profiles, search, API-published articles, ads, analytics and local SEO. Media consists of 73 local resources with source provenance.

Game results are the dated 29 November 2026 snapshot, not a live feed. Editorial calls identify the official publication and link to the specific complete article/video. Current standings and expanded statistics open the official NBA sources. New administrator-published articles continue to render from the site's existing API.

Visual limitation: browser automation was initially stopped with physical Escape. After the user requested continuation, the retry was stopped by the Windows browser URL-confidence policy. No screenshot comparison, pixel-diff verification or measured mobile browser QA is claimed. Direct HTTP used no environment/system proxy; system proxy settings were not changed. The owned local preview server was stopped after the production URL became available.
