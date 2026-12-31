# Cover capture moved to the admin host

Date: 2026-12-31 UTC

## Runtime placement

- Playwright capture container runs on the admin host `216.128.173.106`.
- The scheduler is `slots-news-20-capture.timer` on that host.
- The timer runs every six hours and captures all 20 domains sequentially.
- The screenshot viewport is 1920 by 1080. Full-page output is allowed, so the resulting PNG height follows the rendered page.
- The admin host serves the files from `/opt/slots-news-20-screenshots` through the origin-only path `http://216.128.173.106/slots-news-20-covers/`.
- The website container on `217.216.112.216` reads that origin through `LIVE_COVER_BASE_URL`.
- The previous capture timer on the website host is disabled.

## Git checkpoints

- Before-change baseline tag: `checkpoint/br-slots-news-20-capture-admin-host-before-20261231`
- Before-change baseline commit: `f6844628`
- Remote-cover code commit: `057a5309eca7ef1ee664b6b4470ec04572d898d4`
- Admin-host service commit: `14baac9a8f6f6108e4075109283f844f0aa94caf`
- Exact code-only revert command: `git revert 14baac9a8f6f6108e4075109283f844f0aa94caf 057a5309eca7ef1ee664b6b4470ec04572d898d4`

The baseline tag was pushed before the migration. The change branch is `codex/slots-news-20-content-distinct-20261231`.

## Validation

- The admin-host first run completed with `total=20`, `succeeded=20`, and `failed=0`.
- The admin-host screenshot is 1920 pixels wide.
- The website host returned the remote cover through `/live-covers/girodoslots777.png` with HTTP 200.
- All 20 website domains still returned HTTP 200 through the edge after the migration.

## Published versions

- Website image: `slots-news-20:20261231-admin-covers`
- Capture image on the admin host: `slots-news-20-cover-capture:20261231-admin`
- Website environment: `LIVE_COVER_BASE_URL=http://216.128.173.106/slots-news-20-covers`
- Website rollback container: `slots-news-20-old-20261231-admin-covers`

The capture job is now located with the admin backend as requested. Article content, database records and the website host's previous cover directory remain unchanged.
