"""Run in the API container. Insert only the five new draft sites, under its revision lock."""
import copy
import json
import os
import sys
from sqlalchemy import func, insert, select, update
from app.storage import Database, sites, categories, articles, state
from app.schemas import Workspace, Site, Category, Article
from app.site_modules import check_module_changes

packet = json.load(sys.stdin)
seed = packet['seed']
allowed = {'bench_b1_nexo', 'bench_b1_arco', 'bench_b1_vela', 'bench_b1_pulso', 'bench_b1_brisa'}
if {s['id'] for s in seed['sites']} != allowed or len(seed['articles']) != 30 or len(seed['categories']) != 15:
    raise ValueError('Unexpected batch scope')
if any(s['enabled'] or not s['domain'].endswith('.test') for s in seed['sites']):
    raise ValueError('New sites must remain disabled pending real domain binding')
if any(a['siteId'] not in allowed or a['status'] != 'draft' for a in seed['articles']):
    raise ValueError('Only the new sites may receive initial drafts')

database = Database(os.environ['DATABASE_URL'])
models = {'sites': Site, 'categories': Category, 'articles': Article}
tables = {'sites': sites, 'categories': categories, 'articles': articles}
with database.connect() as connection:
    revision = database.lock(connection)
    if revision != packet['expectedRevision']:
        raise RuntimeError('WORKSPACE_REVISION_CHANGED')
    before = database.read(connection)['workspace']
    desired = copy.deepcopy(before)
    additions = {}
    for name, model in models.items():
        existing_ids = {row['id'] for row in before[name]}
        additions[name] = [model.model_validate(row).model_dump() for row in seed[name] if row['id'] not in existing_ids]
        desired[name].extend(additions[name])
    Workspace.model_validate(desired)
    check_module_changes(before, desired)
    for name, table in tables.items():
        ordinal = (connection.execute(select(func.max(table.c.ordinal))).scalar() or 0) + 1
        for offset, row in enumerate(additions[name]):
            values = {'id': row['id'], 'ordinal': ordinal + offset, 'data': row}
            if name == 'sites':
                values.update(domain=row['domain'], enabled=row['enabled'])
            else:
                values['site_id'] = row['siteId']
                if name == 'articles':
                    values['slug'] = row['slug']
            connection.execute(insert(table).values(**values))
    changed = any(additions.values())
    if changed:
        connection.execute(update(state).where(state.c.id == 1).values(revision=revision + 1))
    after = database.read(connection)['workspace']
    for name, rows in before.items():
        if not isinstance(rows, list):
            continue
        after_by_id = {row['id']: row for row in after[name]}
        if any(after_by_id.get(row['id']) != row for row in rows):
            raise RuntimeError('Existing record changed; transaction will be rolled back')
    result = {'revisionBefore': revision, 'revisionAfter': revision + int(changed), 'created': {name: len(rows) for name, rows in additions.items()}, 'existingRecordsUnchanged': True, 'sites': [s for s in after['sites'] if s['id'] in allowed]}
print(json.dumps(result, ensure_ascii=False))
