set -eu
docker inspect brazil-site-group-production-pc-1 -f '{{.Image}}'|grep -Fx 'sha256:9649efc3d71ad875975d1727c103161fec49a4eb6e1c0c481d132279665b6c01'
cd release
printf 'FROM brazil-site-group-pc:expand60-08654707\nCOPY --chown=node:node patch/ /app/\n' > Dockerfile
docker build -t brazil-site-group-pc:slottopics-e42d608f . >build.log 2>&1
docker run -d --name preview-pc-slottopics --network brazil-production --memory=3400m -e NODE_ENV=production -e NODE_OPTIONS=--max-old-space-size=2700 -e NUXT_API_BASE=http://api:8000 -e NITRO_HOST=0.0.0.0 -e NITRO_PORT=3000 brazil-site-group-pc:slottopics-e42d608f
sleep 4
cd ..
python3 smoke60.py
