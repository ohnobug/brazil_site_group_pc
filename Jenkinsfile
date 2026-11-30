pipeline {
  agent { label 'docker-deploy' }
  options { disableConcurrentBuilds(); timestamps(); timeout(time: 30, unit: 'MINUTES') }
  parameters { booleanParam(name: 'DEPLOY', defaultValue: true, description: '构建、推送 Harbor 后发布到 UAT') }
  environment { REGISTRY = '46.250.237.49:8443'; PROJECT = 'brazil-site-group'; SERVICE = 'pc' }
  stages {
    stage('Checkout') { steps { checkout scm } }
    stage('Test') { steps { sh '''set -eu
docker run --rm -v "$WORKSPACE:/app" -v brazil-npm-cache:/root/.npm -w /app node:22.22.3-bookworm sh -c "npm ci --no-audit --no-fund && npm run typecheck && npm test"
''' } }
    stage('Build and push') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'brazil-harbor', usernameVariable: 'REGISTRY_USER', passwordVariable: 'REGISTRY_PASSWORD')]) {
          sh '''set +x
set -eu
umask 077
DOCKER_CONFIG=$(mktemp -d)
export DOCKER_CONFIG
trap 'rm -f "$DOCKER_CONFIG/config.json"; rmdir "$DOCKER_CONFIG" 2>/dev/null || true' EXIT
printf '%s' "$REGISTRY_PASSWORD" | docker login "$REGISTRY" -u "$REGISTRY_USER" --password-stdin
IMAGE="$REGISTRY/$PROJECT/brazil-site-group-$SERVICE:$GIT_COMMIT"
docker build -t "$IMAGE" .
docker push "$IMAGE"
'''
        }
      }
    }
    stage('Deploy UAT') {
      when { expression { params.DEPLOY } }
      steps { sh '''set -eu
python3 deploy/release.py "$SERVICE" "$REGISTRY/$PROJECT/brazil-site-group-$SERVICE:$GIT_COMMIT"
''' }
    }
  }
}

