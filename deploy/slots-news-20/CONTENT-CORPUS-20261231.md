# Slots News 20 independent content corpus

Date: 2026-12-31 UTC

## Scope

This release replaces the shared topic corpus with a separate editorial subject set for every domain.

- Each domain has five original subject areas and 50 articles built from that site's subjects.
- Article titles, examples, headings and checklists are generated from the site's own corpus.
- The 20 editorial directions cover mechanics, Brazilian Portuguese localization, round flow, accessibility, prize tables, casino context, mathematics, machine architecture, mobile UX, review method, art direction, probability, responsible entertainment, news, comparisons, data reporting, roulette vocabulary, international terminology, localization workflows and editorial quality.

## Git checkpoints

- Before-change baseline tag: `checkpoint/br-slots-news-20-content-distinct-before-20261231-v2`
- Before-change baseline commit: `b8ba0b43`
- Substantive corpus change commit: `d4f4624aafa2c00c6d41c08ed84d41386f7e63b6`
- Exact code-only revert command: `git revert d4f4624aafa2c00c6d41c08ed84d41386f7e63b6`

The baseline tag was pushed before this rewrite. The branch is `codex/slots-news-20-content-distinct-20261231`.

## Validation

- 20 profiles found, with 50 articles per profile.
- 1,000 titles are unique across the network.
- 1,000 normalized article bodies are unique after removing the site name.
- Each site has five distinct subject seeds expanded into ten article formats.
- 1,000 SVG cover files are present.
- Replacement container checks passed before cutover.
- All 20 domains returned HTTP 200 through the edge after cutover.
- Live first-article body hashes were unique across all 20 domains.

## Published versions

- Previous image: `slots-news-20:20261231074045`
- Current image: `slots-news-20:20261231080657`
- Previous container retained for rollback as `slots-news-20-old-20261231080657`.

The first edge probe during Nginx reload returned a transient 502. A second probe after reload returned 200 for all 20 domains.

## Container rollback

Run on host `217.216.112.216` if this corpus needs to be restored:

```sh
docker stop slots-news-20
docker rename slots-news-20 slots-news-20-bad-20261231080657
docker rename slots-news-20-old-20261231080657 slots-news-20
docker exec br-id100-edge nginx -t
docker exec br-id100-edge nginx -s reload
```

This rollback keeps article content and database records unchanged.
