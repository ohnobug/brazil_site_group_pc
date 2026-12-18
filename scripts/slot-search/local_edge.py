"""Nginx transaction. Preserve origin content and detect competing releases."""

import base64
import concurrent.futures
import gzip
import hashlib
import json
import os
import re
import subprocess
import tempfile
import time
from pathlib import Path

# The SSH launcher sets these values before evaluating this script.
EDGE: str = globals().get("EDGE")
FOLDER: str = globals().get("FOLDER")
DATA: str = globals().get("DATA")
STAGE: int = globals().get("STAGE")
ACTION: str = globals().get("ACTION")
before, rows = json.loads(gzip.decompress(base64.b64decode(DATA)))
root = Path(FOLDER)
tag = "local-search-20261218"
state = root.parent / "backups" / tag
kw = root / "00-slot-search-20261216.conf"
mp = root / ("04-" + tag + ".conf")
inc = root / (tag + ".inc")
mark = "include /etc/nginx/conf.d/" + inc.name + "; # " + tag


def digest(b):
    return hashlib.sha256(b).hexdigest()


def cmd(*a):
    return subprocess.check_output(a, timeout=35).decode().strip()


def atomic(p, b):
    if b is None:
        p.unlink()
        return
    with tempfile.NamedTemporaryFile(dir=p.parent, delete=False) as f:
        f.write(b)
        os.fchmod(f.fileno(), 0o644)
    os.replace(f.name, p)


def cur(p):
    return p.read_bytes() if p.exists() else None


def nginx(*args):
    cmd("docker", "exec", EDGE, "nginx", *args)


def reload():
    nginx("-t")
    nginx("-s", "reload")
    time.sleep(1.6)


def lit(s):
    assert len(s.encode()) < 3100 and not re.search(r"[\n\r\\$]", s), s[:50]
    return "'" + s.replace("'", "\\'") + "'"


def build(base):
    tables = {}

    def rule(key, idx, a, b):
        for f, v in [("s", a), ("t", b)]:
            tables.setdefault((idx, f), []).append(" " + lit(key) + " " + lit(v) + ";")

    duplicates = set()
    for d, x in rows.items():
        assert re.fullmatch("[a-z0-9.-]+", d) and "telamundo" not in d
        if not x["active"]:
            continue
        for u, y in x["pages"].items():
            assert re.fullmatch("/[A-Za-z0-9._/-]+", u)
            key = d + u
            if y.get("xml"):
                if y.get("add"):
                    rule(
                        key,
                        3,
                        "</urlset>",
                        "<url><loc>https://" + d + "/games</loc></url></urlset>",
                    )
                    continue
                assert d == "pulsopg.com.br" and u == "/sitemap.xml"
                rule(key, 3, "<url><loc>https://pulsopg.com.br/sobre</loc></url>", " ")
                continue
            if y["oldcount"] > 1:
                duplicates.add(key)
            if y["old"] != y["title"]:
                rule(
                    key,
                    7 if y.get("hub") else 0,
                    "<title>" + y["old"] + "</title>",
                    "<title>" + y["title"] + "</title>",
                )
                if y["og"]:
                    og = '<meta property="og:title" content="'
                    rule(
                        key,
                        8 if y.get("hub") else 1,
                        og + y["old"] + '">',
                        og + y["title"] + '">',
                    )
            if y.get("hub"):
                head, title, oldmeta, desc, items = y["hub"]
                block = (
                    head.split("<h1>")[0]
                    + "<h1>"
                    + title
                    + "</h1><p>"
                    + desc
                    + "</p></header>"
                )
                block += '<section data-selection="18" style="display:block;max-width:68ch;margin:1rem auto 2rem;width:95%;grid-column:1/-1;overflow-wrap:anywhere">'
                for path, name, text in items:
                    block += (
                        '<p style="line-height:1.65;margin:0 0 1em"><a style="color:inherit;text-decoration:underline;font-weight:700" href="'
                        + path
                        + '">'
                        + name
                        + "</a> · "
                        + text
                        + "</p>"
                    )
                rule(key, 4, head, block + "</section>")
                for j, tag in enumerate(
                    [
                        '<meta name="description" content="',
                        '<meta property="og:description" content="',
                    ],
                    5,
                ):
                    rule(key, j, tag + oldmeta + '">', tag + desc + '">')
            if y["links"]:
                assert all(re.fullmatch("/[A-Za-z0-9._/-]+", q) for q, t in y["links"])
                links = "".join(
                    '<li style="margin:.45em 0"><a style="font:inherit;color:inherit;text-decoration:underline;text-underline-offset:.2em" href="'
                    + q
                    + '">'
                    + t
                    + "</a></li>"
                    for q, t in y["links"]
                )
                box = (
                    '<nav data-local-reading="18" style="display:block;grid-column:1/-1;box-sizing:border-box;margin:1.75rem auto;padding:1.1rem 0;border-block-start:1px solid currentColor;line-height:1.6;width:94%;max-width:70ch;color:inherit;overflow-wrap:anywhere;text-align:start"><strong>'
                    + y["heading"]
                    + '</strong><ul style="display:block;margin:.75em 0;padding-inline-start:1.25em">'
                    + links
                    + "</ul></nav>"
                )
                rule(key, 2, "</main>", box + "</main>")
    # Only the main article ends immediately before an aside on these audited pages.
    seen = set()
    new = []
    for line in base.decode().splitlines(keepends=True):
        key = line.split("'")[1] if line.startswith(" '") else ""
        if key in duplicates and line.endswith("</article>';\n"):
            line = line[:-3] + "<aside';\n"
            seen.add(key)
        new.append(line)
    assert seen == duplicates
    maps = []
    filters = []
    for (idx, f), lines in tables.items():
        name = "$search18_" + f + str(idx)
        scope = "$host$uri$arg_page" if idx >= 4 else "$host$uri"
        maps.append(
            'map "'
            + scope
            + '" '
            + name
            + ' {\n default "__no_search18__";\n'
            + "\n".join(lines)
            + "\n}"
        )
        if f == "s":
            filters.append("sub_filter " + name + " $search18_t" + str(idx) + ";")
    return {
        kw: "".join(new).encode(),
        mp: ("\n".join(maps) + "\n").encode(),
        inc: ("\n".join(filters) + "\n").encode(),
    }


def check(task):
    d, u, y = task
    p = subprocess.run(
        [
            "curl",
            "--noproxy",
            "*",
            "-ksS",
            "--resolve",
            d + ":443:127.0.0.1",
            "--max-time",
            "18",
            "-w",
            "\n%{http_code}",
            "https://" + d + u,
        ],
        capture_output=True,
    )
    h, _, status = p.stdout.decode("utf8", "replace").rpartition("\n")
    if status != "200":
        return [d, u, status]
    x = rows[d]
    on = ACTION != "rollback"
    errors = []
    if y.get("xml"):
        if y.get("add"):
            if h.count("<loc>https://" + d + "/games</loc>") != int(on):
                return [d, u, "missing games"]
            return
        if (
            h.count("<loc>https://pulsopg.com.br/sobre</loc>") != int(not on)
            or h.count("<loc>https://pulsopg.com.br/sobre/</loc>") != 1
        ):
            return [d, u, "canonical list"]
        return
    if (
        h.count("data-website-id=") != y["stats"]
        or h.count("data-country-promotion=") != 1
    ):
        errors.append("integrations")
    if '<html lang="' + x["iso"] + '"' not in h or "noindex" in h[:2500]:
        errors.append("lang/index")
    if re.findall('<link[^>]*rel="canonical"[^>]*href="([^"]+)', h) != [
        "https://" + d + u
    ]:
        errors.append("canonical")
    if h.count("data-slot-reading=") != (
        min(1, y["oldcount"]) if on else y["oldcount"]
    ):
        errors.append("copies")
    title = y["title"] if on else y["old"]
    if h.count("<title>" + title + "</title>") != 1:
        errors.append("title")
    if (
        y["og"]
        and y["old"] != y["title"]
        and '<meta property="og:title" content="' + title + '">' not in h
    ):
        errors.append("og")
    if h.count('data-local-reading="18"') != int(bool(y["links"]) and on):
        errors.append("nav")
    if (
        on
        and y["links"]
        and any('href="' + v + '">' + s + "</a>" not in h for v, s in y["links"])
    ):
        errors.append("links")
    if (
        y.get("hub")
        and on
        and (h.count('data-selection="18"') != 1 or y["hub"][3] not in h)
    ):
        errors.append("hub")
    if errors:
        return [d, u, errors]


def verify():
    tasks = [
        (d, u, y) for d, x in rows.items() if x["active"] for u, y in x["pages"].items()
    ]
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        bad = [a for a in pool.map(check, tasks) if a]
    return dict(ok=not bad, checks=len(tasks), errors=bad[:24], failed=len(bad))


def deploy():
    import fcntl

    assert cmd("docker", "inspect", "-f", "{{.Id}}", EDGE) == before["container"]
    if ACTION == "verify":
        return verify()
    with (root / "promotions-20261216/keeper.lock").open("a") as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        nginx("-t")
        state.mkdir(parents=True, exist_ok=True, mode=0o700)
        active = state / "active.json"
        prev = json.loads(active.read_text()) if active.exists() else None
        owners = sorted({x["r"] for x in rows.values()})
        shared = [root / "promotions-20261216" / (r + ".inc") for r in owners]
        files = [mp, inc, kw] + shared
        old = {p: cur(p) for p in files}
        if prev:
            assert all(digest(old[p]) == prev["hash"][p.name] for p in files), (
                "changed since deployment"
            )
            assert STAGE in [prev["stage"], prev["stage"] + 1] or ACTION == "rollback"
            base = Path(prev["base"])
        else:
            assert (
                old[mp] is None
                and old[inc] is None
                and ACTION == "apply"
                and STAGE == 1
            )
            for p in [kw] + shared:
                assert digest(old[p]) == before["sha256"][str(p.relative_to(root))], (
                    p.name
                )
        backup = state / (str(time.time_ns()) + "-" + ACTION + "-" + str(STAGE))
        backup.mkdir(mode=0o700)
        for p, b in old.items():
            if b is not None:
                (backup / p.name).write_bytes(b)
        if not prev:
            base = backup
        orig = {p: cur(base / p.name) for p in files}
        for p in [kw] + shared:
            assert digest(orig[p]) == before["sha256"][str(p.relative_to(root))]
        off = ACTION == "rollback"
        out = orig if off else build(orig[kw])
        if not off:
            for p in shared:
                assert mark.encode() not in orig[p]
                types = (
                    "sub_filter_types application/xml text/xml;\n"
                    if p.stem != "BR"
                    and any(
                        x["r"] == p.stem
                        and "/games" in x["pages"]
                        and x["pages"]["/games"].get("hub")
                        for x in rows.values()
                    )
                    else ""
                )
                out[p] = orig[p] + ("\n" + types + mark + "\n").encode()
        changed = []
        keep = False
        try:
            for p, b in out.items():
                if old[p] == b:
                    continue
                assert cur(p) == old[p]
                atomic(p, b)
                changed.append(p)
            reload()
            res = verify()
            if res["ok"]:
                if off:
                    active.unlink()
                else:
                    atomic(
                        active,
                        json.dumps(
                            dict(
                                base=str(base),
                                stage=STAGE,
                                hash={p.name: digest(b) for p, b in out.items()},
                            )
                        ).encode(),
                    )
                keep = True
            return {**res, "restored": not keep, "backup": str(backup)}
        finally:
            if not keep:
                for p in reversed(changed):
                    assert cur(p) == out[p]
                    atomic(p, old[p])
                reload()


print(json.dumps(deploy()))
