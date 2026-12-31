# Scheduled homepage cover screenshots

Date: 2026-12-31 UTC

## Behavior

- Captures all 20 domains sequentially in one Playwright browser job.
- Waits for `networkidle`, document fonts, every image to complete and decode, two animation frames, and a short settle period.
- Refuses to mark a site successful when a visible image is broken.
- Writes each PNG atomically and records the complete result in `/opt/slots-news-20-screenshots/last-run.json`.
- Runs every six hours with `slots-news-20-capture.timer`.
- Uses `/?capture=1` while taking the screenshot so the screenshot cover never captures itself recursively.

## Git checkpoints

- Before-change baseline tag: `checkpoint/br-slots-news-20-screenshot-before-20261231`
- Before-change baseline commit: `b2282a07`
- Code commit: `2969d6b35e2bec1c5ee92dec3a3956d41384ac1b`
- Exact code-only revert command: `git revert 2969d6b35e2bec1c5ee92dec3a3956d41384ac1b`

The baseline tag was pushed before editing. The change branch is `codex/slots-news-20-content-distinct-20261231`.

## Published versions

- Website image: `slots-news-20:20261231090832`
- Capture image: `slots-news-20-cover-capture:20261231`
- Screenshot directory: `/opt/slots-news-20-screenshots`
- Current container: `slots-news-20`
- Previous container retained as `slots-news-20-old-20261231090832`

The first scheduled run completed with `total=20`, `succeeded=20`, and `failed=0`. The 20 PNG files are mounted read-only into the website container and used as each site's homepage hero cover.

## Container rollback

Run on host `217.216.112.216` to restore the previous website image:

```sh
docker stop slots-news-20
docker rename slots-news-20 slots-news-20-bad-20261231090832
docker rename slots-news-20-old-20261231090832 slots-news-20
docker exec br-id100-edge nginx -t
docker exec br-id100-edge nginx -s reload
```

The screenshot timer can be disabled independently with:

```sh
systemctl disable --now slots-news-20-capture.timer
```

This rollback keeps article content, screenshot files and database records unchanged.
