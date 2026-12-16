# Scoped recovery for the additional 50 sites

Baseline: `checkpoint/lowtraffic-next50-20261216` (8f95690). Implementation: `9db21282d22801834be7a153a2abd96c71d6a478`. Validation/test reproducibility: `9cbfcf58ed10b4f062a4c776fe8e3f6d97def78a`, tagged `release/lowtraffic-next50-verified-20261216`. Both commits are limited to this additional-50 task.

Exact source-code revert, including the task's test update:

```sh
git revert --no-edit 9cbfcf58ed10b4f062a4c776fe8e3f6d97def78a 9db21282d22801834be7a153a2abd96c71d6a478
```

This does not roll back SQL data or running containers. To restore the verified original online applications on each affected host without touching the prior 24 sites, the ad release or unrelated routes:

```sh
systemctl disable --now lowtraffic50-editorial-routes.timer
python3 /opt/brazil-site-group/lowtraffic50-20261216/routes.py rollback
```

The route tool merges only this batch's upstream values into the current gateway file. It restores the exact original per-site upstream, validates Nginx and reloads it. Original applications continue to provide legacy assets and remain available for recovery. Current and prior image identities are retained in `verification-summary.json`, `runtime-before.json` and the per-host release snapshots. All articles, article images, database and collection history are retained. Data rollback requires an explicit separate instruction.

