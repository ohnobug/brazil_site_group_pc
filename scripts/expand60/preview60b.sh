set -eu
docker inspect brazil-site-group-production-pc-1 -f '{{.Image}}'|grep -Fx 'sha256:f92bf715a6e775ffe0bfc805bccf0e9587995099ccd5e94ca68aea71a271e476'
cd release2
printf 'FROM brazil-site-group-pc:expand60-1214cadc\nCOPY --chown=node:node patch/ /app/\n' > Dockerfile
docker build -t brazil-site-group-pc:expand60-08654707 . >build.log 2>&1
docker run -d --name preview-pc-expand60 --network brazil-production --memory=3400m -e NODE_ENV=production -e NODE_OPTIONS=--max-old-space-size=2700 -e NUXT_API_BASE=http://api:8000 -e NITRO_HOST=0.0.0.0 -e NITRO_PORT=3000 brazil-site-group-pc:expand60-08654707
sleep 4
cd ..
python3 smoke60.py
