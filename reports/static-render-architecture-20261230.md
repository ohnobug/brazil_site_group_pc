# Static render architecture

`compose.static-render.yaml` is a side-by-side rollout. It adds one renderer container and one Nginx static container to a host that already runs the API. The renderer reuses the existing EJS templates and the existing public API. Nginx serves the generated `current/<domain>/` directory and never renders a page on a public request.

The renderer publishes only after every configured domain has a successful sitemap and every sitemap URL returns HTTP 200. A failed run writes `.failed-render-manifest.json` and leaves the previous `current/` directory untouched. The generated directory is shared through a Docker volume. Site directories link to one shared `_assets` directory, so images and CSS are not duplicated for every domain.

Deployment order for each host is:

1. Build and start the side-by-side renderer and static Nginx on port 18088.
2. Generate a domain allowlist from the host's active Nginx `server_name` entries. Exclude `www.` aliases and internal admin/health hosts.
3. Compare a sample of domains through the existing HTTPS endpoint and `http://127.0.0.1:18088/` with the same Host header. Check status, language, canonical, sitemap, internal links and image responses.
4. Switch only the generic site `location /` blocks to the static upstream. Keep admin, API, media, chapter readers and special dynamic routes on their existing upstreams.
5. Monitor for one full refresh interval. Roll back by restoring the previous Nginx files and reloading Nginx. The old Node containers remain running until this check passes.

The initial implementation deliberately does not perform the Nginx cutover. It establishes a measurable, reversible shadow deployment first.
