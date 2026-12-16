# Destination-branded advertising refresh

Observed before refresh on 2026-12-16: 2,704 promotion exposure events across 1,864 visits and 465 sites, with no recorded promotion clicks. These are placement events, not unique people. US-classified exposure events were 2,159 (about 80%); testing, proxy use and automated visits have not been separated. No causal CTR improvement is claimed.

All four affiliate links were opened in a real browser. Their channel parameters remained intact after redirection: Indonesia → K234.TOP, Philippines → A45.APP, Bangladesh → 600VIP.COM, Brazil → H456.COM. The Brazilian destination returned a regional restriction from the local proxy and loaded normally through the existing Brazilian host's network. Landing-page licensing, bonus amounts and earnings assertions were not adopted as advertising claims.

Four new 2172×724 banners were generated with the built-in imagegen tool using destination screenshots as visual references. Exact prompts and references are saved in `public/promotions-20261216/prompts-brand-refresh.json`. Workspace assets include the generated PNG files and WebP copies encoded at quality 92. Each creative uses the actual destination brand, matching language, a clear game-catalog CTA and an external-ad label.

This release preserves the number of concurrently displayed ads. The existing article banner moves beneath the article heading where available, or after the first substantial paragraph; homepage banners stay after the first feature section. Header and existing limited side/shine variants remain. No new popup, forced redirect or disguised login is added.

Analytics now includes the creative version and brand, queues early impressions until Umami is ready, and handles clicks in capture phase so a page's bubbling click handler does not hide them. Twenty-four local browser cases covered four countries, homepage/article layouts, all three existing variants, delayed analytics, two clicks per case and mobile overflow. Tests used a mock tracker and sent zero live analytics events.

Baseline: `checkpoint/promotion-brand-refresh-20261216` at 3441bfa. Each host saves the prior ad files and live Nginx image identity under its task backup directory. Deployment changes only 14 advertisement files and requires the current gateway configuration to remain byte-identical. Rollback refuses to overwrite later promotion changes. Article data, images belonging to articles, databases and the separate site-redesign releases are outside this rollback.

Live deployment results and the precise implementation revert command are recorded after publication.
