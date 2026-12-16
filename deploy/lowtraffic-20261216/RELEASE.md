# Low-traffic sites: append-only editorial and frontend release

First batch: 24 sites, six per country, selected from the 2026-12-15 completed report by ascending measured PV, requiring two observed nonzero days. Current-day launches and disabled sites were excluded. These are established sites served by the existing production host 216.128.173.106. This release does not relocate them.

48 new articles, two per site, use the internal Qwen4-35B-A3B model at the existing internal endpoint. Drafts retain source article identities/hashes and prompts in the private local report folder. Structured output, language/script, source-number and duplicate checks precede a separate source-grounded model review. The content is additional educational analysis, not a claim that archived services are current. `article-manifest.json` identifies the exact new records and URLs.

Four editorial layout families, six palettes and 24 country-language headings replace the selected sites' home, library, topic and native article presentation. Article pages gain a reading column, table of contents, related reading and genuine modification dates. Legacy routes remain served by the existing application, wrapped in the new presentation when a main content element is available; redirects, binary assets and routes without that element retain their existing responses. No article, media, collection or historical record is deleted.

Each selected site has an isolated, read-only frontend Docker container on the existing production network, reading only the public API of the unified backend. No additional administration service is introduced. Existing analytics and country advertising remain integrated. A scoped timer maintains only the 24 upstream values after managed gateway regeneration, serialized with the existing promotion keeper lock.

Baselines: `checkpoint/lowtraffic-editorial-20261216` (51b6373e), `checkpoint/lowtraffic-runtime-20261216` (bae066aa). Prior running image identities: `runtime-before.json`. Live configuration, image and sitemap snapshots are additionally retained at `/opt/brazil-site-group/lowtraffic-20261216/` before activation.

Pre-release checks: 24 homepages and 48 article routes, four languages, unique draft titles and no excessive 10-word overlap between new articles. Twelve real Chrome screenshots at 1440px and 390px verified no horizontal overflow and no broken loaded images. Full artifacts are in `E:/brazil_site_group/reports/lowtraffic-editorial-20261216/`.

Scoped live style rollback, preserving all articles and data:

```sh
systemctl disable --now lowtraffic-editorial-routes.timer
python3 /opt/brazil-site-group/lowtraffic-20261216/routes.py rollback
```

This restores only the selected 24 upstream values to the still-running, previously verified `pc:3000` application, validates Nginx, and reloads it. It does not restore the whole managed configuration or revert unrelated releases. New articles remain published in the unified backend.

Data rollback is not part of code/style rollback and requires an explicit user instruction. Code revert command and final online checks are recorded after implementation commit.
