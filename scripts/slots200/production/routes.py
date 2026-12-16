from pathlib import Path
import json, sys, secrets, concurrent.futures as cf, urllib.request, urllib.error, ssl, time, subprocess, os, collections

R = Path("/opt/slots200")
os.chdir(R)
ds = Path("domains.txt").read_text().split()
assert len(ds) == len(set(ds)) == 200


def check():
    marker = "origin-" + secrets.token_hex(16)
    path = "/.well-known/acme-challenge/" + marker
    f = Path("/opt/br-id100/acme" + path)
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(marker)

    def probe(h):
        for proto in ["http", "https"]:
            try:
                with urllib.request.urlopen(
                    urllib.request.Request(
                        proto + "://" + h + path,
                        headers={
                            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"
                        },
                    ),
                    timeout=12,
                ) as resp:
                    if resp.read(120).decode() == marker:
                        return [h, True, resp.url.split(":")[0]]
                    fail = "unexpected"
            except Exception as err:
                fail = str(err)[:90]
        return [h, False, fail]

    try:
        with cf.ThreadPoolExecutor(18) as pool:
            results = list(pool.map(probe, [h for d in ds for h in [d, "www." + d]]))
        Path("routes.json").write_text(json.dumps(results))
        print(
            collections.Counter((v[1], v[2]) for v in results).most_common(8),
            flush=True,
        )
        print([r for r in results if not r[1]][:6], flush=True)
    finally:
        f.unlink(missing_ok=True)


if __name__ == "__main__":
    check()
