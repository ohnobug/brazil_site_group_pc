set -eu
mkdir -p check
cp inspect.cjs plan.json check/
mkdir -p check/test-render
cp test-render/* check/test-render/
chmod 755 check check/test-render
chmod 644 check/*.cjs check/plan.json check/test-render/*
docker run --rm --network none --cpus=2 --memory=1350m --pids-limit=340 -v "$PWD/check:/study:ro" -v "$PWD/../media/res:/res:ro" -e NODE_PATH=/usr/src/app/node_modules --entrypoint node sha256:c6b12b56731ace76f35de778ca93b12a1fb9c2ad0925f2b14e8423c056a9b62c /study/inspect.cjs
