# Slots News 20 content release

Date: 2026-12-31 UTC

## Scope

- Added a separate editorial voice for each of the 20 domains.
- Deterministically reordered the 50 topics per domain.
- Made every article title, summary and body site-specific while keeping the same factual topic coverage.
- Generated 1,000 SVG covers so every article has a matching asset.

## Git checkpoints

- Before-change baseline tag: `checkpoint/br-slots-news-20-content-before-20261231`
- Before-change baseline commit: `6ec68fc8`
- Content change commit: `820e820d56848cc798cdcab7c50b86ea30450a5a`
- Exact code-only revert command: `git revert 820e820d56848cc798cdcab7c50b86ea30450a5a`

The baseline tag was pushed before editing. The change branch is `codex/slots-news-20-content-distinct-20261231`.

## Validation

- 20 profiles found, with 50 articles per profile.
- 1,000 normalized article bodies are unique after removing the site name.
- 1,000 SVG cover files are present.
- The generated server and generator both pass `node --check`.
- A replacement container passed the same 1,000-body uniqueness check before cutover.
- All 20 domains returned HTTP 200 through the edge after cutover.
- Live first-article body hashes were unique across all 20 domains.

## Published versions

- Previous image: `slots-news-20:20261230203000`
- Current image: `slots-news-20:20261231074045`
- Previous container retained for rollback as `slots-news-20-old-20261231074045`.

## Container rollback

Run on host `217.216.112.216` if the published container needs to be restored:

```sh
docker stop slots-news-20
docker rename slots-news-20 slots-news-20-bad-20261231074045
docker rename slots-news-20-old-20261231074045 slots-news-20
docker exec br-id100-edge nginx -t
docker exec br-id100-edge nginx -s reload
```

This rollback keeps article content and database records unchanged.
