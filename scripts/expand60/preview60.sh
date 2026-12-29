set -eu
docker inspect brazil-site-group-production-pc-1 -f '{{.Image}}'|grep -Fx 'sha256:97f4e838f5db76545beed1ea34022328a57a37495d91bc061eb70a517198d7d7'
cd release
printf 'FROM brazil-site-group-pc:seo-41488495\nCOPY --chown=node:node patch/ /app/\n' > Dockerfile
docker build -t brazil-site-group-pc:expand60-1214cadc . >build.log 2>&1
docker run -d --name preview-pc-expand60 --network brazil-production --memory=1350m -e NUXT_API_BASE=http://api:8000 -e NITRO_HOST=0.0.0.0 -e NITRO_PORT=3000 brazil-site-group-pc:expand60-1214cadc
sleep 4
cd ..
python3 smoke60.py
