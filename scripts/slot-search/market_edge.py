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
tag = "local-edition-20261218"
state = root.parent / "backups" / tag
kw = root / "00-slot-search-20261216.conf"
mp = root / ("03-" + tag + ".conf")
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

    def rule(scope, key, idx, search, repl):
        for flag, value in [("s", search), ("t", repl)]:
            tables.setdefault((scope, idx, flag), []).append(
                " " + lit(key) + " " + lit(value) + ";"
            )

    changes = {}
    for d, x in rows.items():
        assert re.fullmatch("[a-z0-9.-]+", d) and "telamundo" not in d
        assert x["iso"] in ["id-ID", "pt-BR", "en-PH", "fil-PH", "bn-BD"]
        if not x["active"]:
            continue
        if x["og"]:
            char = '<meta charset="utf-8">'
            rule(
                "$host$uri",
                d + "/",
                0,
                char,
                char
                + '<meta property="og:locale" content="'
                + x["iso"].replace("-", "_")
                + '">',
            )
        if x["short"]:
            rule("$host", d, 1, '<html lang="id">', '<html lang="id-ID">')
            for idx, sep in enumerate([":", ": "], 2):
                rule(
                    "$host",
                    d,
                    idx,
                    '"inLanguage"' + sep + '"id"',
                    '"inLanguage"' + sep + '"id-ID"',
                )
            source, target = x["intro"]
            rule("$host$uri", d + "/", 4, source.replace("$", "\u0001"), target)
        for a, b in x["replace"].items():
            if a == b:
                continue
            if a.startswith("<section "):
                suffix = "<footer" if x["k"] == "asia" else "</main>"
                a += suffix
                b += suffix
            changes[lit(d + "/") + " " + lit(a)] = lit(d + "/") + " " + lit(b)
    updates = []
    for line in base.decode().splitlines(keepends=True):
        key = line.strip().removesuffix(";")
        if key in changes:
            assert line.endswith(";\n")
            line = " " + changes.pop(key) + ";\n"
        updates.append(line)
    assert not changes, list(changes)[:1]
    maps = []
    filters = []
    if any("\x01" in v for lines in tables.values() for v in lines):
        maps.append('geo $loc18_dollar { default "$"; }')
    for (scope, idx, f), lines in tables.items():
        name = "$loc18_" + f + str(idx)
        maps.append(
            'map "'
            + scope
            + '" '
            + name
            + ' {\n default "__local_no_match_18__";\n'
            + "\n".join(lines).replace("\x01", "${loc18_dollar}")
            + "\n}"
        )
        if f == "s":
            filters.append("sub_filter " + name + " $loc18_t" + str(idx) + ";")
    out = {
        kw: "".join(updates).encode(),
        mp: ("\n".join(maps) + "\n").encode(),
        inc: ("\n".join(filters) + "\n").encode(),
    }
    return out


def check(task):
    d, u, kind = task
    x = rows[d]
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
    errors = []
    if status != "200":
        return [d, u, status]
    active = x["active"] and ACTION != "rollback"
    lang = "id" if x["short"] and not active else x["iso"]
    if '<html lang="' + lang + '"' not in h:
        errors.append("lang")
    if x["short"] and active and re.search(r'"inLanguage":\s*"id"', h):
        errors.append("json")
    if kind == 2:
        if "noindex" in h[:2000] or "<h1" not in h:
            errors.append("lead")
    else:
        if h.count("data-website-id=") != x["stats"][kind]:
            errors.append("analytics")
        if h.count("data-country-promotion=") != 1:
            errors.append("ad")
        if re.findall('<link[^>]*rel="canonical"[^>]*href="([^"]+)', h) != [
            "https://" + d + u
        ]:
            errors.append("canonical")
        if kind == 0:
            title = x["title"] if active else x["old"]
            if "<title>" + title + "</title>" not in h:
                errors.append("title")
            if h.count("data-local-edition=") != int(active and x["local"]):
                errors.append("body")
            if active and x.get("desc") and x["desc"] not in h:
                errors.append("description")
            if active and x["short"] and x["intro"][1] not in h:
                errors.append("intro")
            if h.count('property="og:locale"') != int(active or not x["og"]):
                errors.append("og")
        elif "data-local-edition=" in h:
            errors.append("scope")
    if errors:
        return [d, u, errors]


def verify():
    tasks = [
        (d, u, idx)
        for d, x in rows.items()
        for idx, u in enumerate(["/", x["u"], x.get("lead")])
        if u and (x["active"] or STAGE == 3)
    ]
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        bad = [v for v in pool.map(check, tasks) if v]
    return dict(ok=not bad, checks=len(tasks), errors=bad[:25], failed=len(bad))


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
        owners = sorted({x["r"] for x in rows.values() if x["og"] or x["short"]})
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
                out[p] = orig[p] + ("\n" + mark + "\n").encode()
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
