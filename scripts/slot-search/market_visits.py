"""Read only. Export daily domain aggregates, never visitor identifiers."""

import datetime
import sys

from access import remote
from market_plan import read, save

day = datetime.date.fromisoformat(sys.argv[1])
end = day + datetime.timedelta(days=1)
src = r'''
import subprocess,json
sql=f"""
BEGIN READ ONLY;
SET LOCAL statement_timeout='40s';
SET LOCAL TIME ZONE 'Asia/Shanghai';
COPY (
WITH e AS (
 SELECT w.domain,s.country,e.visit_id,e.session_id,e.referrer_domain
 FROM website w JOIN website_event e USING(website_id)
 LEFT JOIN session s ON s.session_id=e.session_id
 WHERE e.event_type=1 AND e.created_at>='{day}' AND e.created_at<'{end}'
 AND w.deleted_at is null AND (w.reset_at IS NULL OR w.reset_at<=e.created_at)
),v AS (
 SELECT domain,country,visit_id,session_id,count(*) pv,
 bool_or(lower(referrer_domain) ~ '(^|[.])google[.](com|com[.]br|com[.]ph|co[.]id|com[.]bd|[a-z]{{2}})$') g
 FROM e GROUP BY 1,2,3,4
)
SELECT domain,CASE WHEN country in ('BR','ID','PH','BD') THEN country ELSE 'other' END,
count(*),sum(pv),count(*) filter(where g),count(*) filter(where pv>1)
FROM v GROUP BY 1,2
) TO STDOUT;
COMMIT;
"""
cmd=['docker','exec','-i','brazil-analytics-db-1','sh','-c','exec psql -X -A -t -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"']
print(subprocess.run(cmd,input=sql,text=True,capture_output=True,check=True).stdout)
'''
rows = read("plan.json")
out = {d: [0] * 6 for d in rows}
for line in remote("asia", f'day="{day}"\nend="{end}"\n' + src).decode().splitlines():
    if not line:
        continue
    d, region, n, p, g, m = line.split()
    if d not in out:
        continue
    vals = [int(n), int(p)] + (
        [int(n), int(p), int(g), int(m)] if region == rows[d]["r"] else [0] * 4
    )
    out[d] = [a + b for a, b in zip(out[d], vals)]
save("visits-" + str(day) + ".json", out)
for r in ("BR", "ID", "PH", "BD", "all"):
    print(
        day,
        r,
        [
            sum(z)
            for z in zip(*(v for d, v in out.items() if r in ("all", rows[d]["r"])))
        ],
    )
