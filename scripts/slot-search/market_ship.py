"""Run from the dated report folder. No state or credentials are committed."""

import base64
import concurrent.futures
import gzip
import json
import sys
import time
from pathlib import Path

from access import remote
from market_plan import read, save


def prepare(k, stage):
    rows = {d: x for d, x in read("plan.json").items() if x["k"] == k}
    seen = set()
    for i, (d, x) in enumerate(rows.items()):
        family = (
            x["r"],
            x["iso"],
            x["og"],
            x["short"],
            "/permainan/" in x.get("lead", "") or "/jogos/" in x.get("lead", ""),
            x["local"],
        )
        x["active"] = (x["og"] or x["local"]) and (
            family not in seen or stage == 3 or (stage == 2 and i < len(rows) // 2)
        )
        seen.add(family)
    return rows


def release(k, action, stage):
    assert action in ["apply", "rollback", "verify", "dry"] and stage in [1, 2, 3]
    rows = prepare(k, stage)
    before = read(k + "-before.json")
    payload = base64.b64encode(
        gzip.compress(json.dumps([before, rows], ensure_ascii=False).encode())
    ).decode()
    src = f"ACTION={action!r}\nSTAGE={stage}\nDATA={payload!r}\n" + Path(
        __file__
    ).with_name("market_edge.py").read_text("utf-8-sig")
    print(k, stage, sum(x["active"] for x in rows.values()), flush=True)
    if action == "dry":
        env = dict(FOLDER=".")
        exec(src.split("print(json.dumps(deploy()))")[0], env)
        bundle = env["build"](Path(k + "-kw.txt").read_bytes())
        for p, b in bundle.items():
            Path(k + "-test-" + p.name).write_bytes(b)
        return
    result = json.loads(remote(k, src))
    save(f"{k}-{stage}-{action}-{time.time_ns()}.json", result)
    print(k, str(result)[:530], flush=True)
    assert result["ok"]


if __name__ == "__main__":
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        list(
            pool.map(
                lambda k: release(k, sys.argv[1], int(sys.argv[2])),
                sys.argv[3:] or ["br", "new", "asia"],
            )
        )
