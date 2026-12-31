# Full 615-site cover capture

Date: 2026-12-31 UTC

The capture service now reads `capture/full615-domains.txt` and processes the 615-site inventory one domain at a time. It keeps the 1920 by 1080 viewport, waits for network idle, fonts, image completion and image decoding, then writes each full-page PNG atomically. The six-hour systemd timer remains the scheduler on the admin host.

Homepage article cards use the current site screenshot whenever the screenshot is available. `?capture=1` keeps the source article images during capture so the screenshot does not recursively load its own cover.

## Git checkpoint

- Before-change baseline tag: `checkpoint/br-full615-capture-and-card-cover-before-20261231`
- Before-change baseline commit: `9aaff67689815cac3344d9c0bc97ba6f61e76252`
- Exact code-only revert command after release: `git revert <release-commit>`

The full 615-domain list comes from `reports/expand60-20261229/full615/hosts.json`.
