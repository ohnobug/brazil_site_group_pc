set -eu
root=$PWD
cd /opt/brazil-site-group
old=brazil-site-group-pc:expand60-1214cadc
new=brazil-site-group-pc:expand60-08654707
pc=brazil-site-group-production-pc-1
test "$(docker inspect "$pc" --format '{{.Config.Image}}')" = "$old"
test "$(docker inspect "$pc" --format '{{.Image}}')" = "sha256:f92bf715a6e775ffe0bfc805bccf0e9587995099ccd5e94ca68aea71a271e476"
test "$(grep -c "^PC_IMAGE=$old$" images.env)" -eq 1
test "$(docker inspect preview-pc-expand60 --format '{{.Image}}')" = "$(docker image inspect "$new" --format '{{.Id}}')"
docker compose -p brazil-site-group-production --env-file images.env config --images |grep -Fx "$old"
set_image() {
  python3 - "$1" "$2" <<'PY'
from pathlib import Path
import sys,os,shutil
p=Path('images.env')
s=p.read_bytes()
a,b=[('PC_IMAGE='+q+'\n').encode() for q in sys.argv[1:]]
assert s.count(a)==1
n=p.with_name('images.env.tmp-expand60')
assert not n.exists()
shutil.copy2(p,n)
n.write_bytes(s.replace(a,b))
assert s==p.read_bytes()
os.replace(n,p)
PY
  docker compose -p brazil-site-group-production --env-file images.env up -d --wait --wait-timeout 75 --no-deps pc 
}
if set_image "$old" "$new" && python3 "$root/smoke60.py" "$pc"; then
 docker inspect "$pc" --format '{{.Config.Image}} {{.Image}} {{.State.Health.Status}}' |tee "$root/deployed2.txt"
 docker rm -f preview-pc-expand60
 cd "$root"
 (nohup env THREADS=4 python3 -u check.py main2 main,pixel >main2.log 2>&1 </dev/null & )
else
 if grep -q "^PC_IMAGE=$new$" images.env; then set_image "$new" "$old";fi
 exit 1
fi

