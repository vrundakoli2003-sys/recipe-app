#!/usr/bin/env bash
set -euo pipefail

IMAGE="recipe-app:1.0.0"
cd "$(dirname "$0")/.."

# Start minikube if it isn't running
minikube status >/dev/null 2>&1 || minikube start

echo "==> Building image inside minikube"
minikube image build -t "$IMAGE" .

echo "==> Applying manifests"
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/deployment.yaml -f k8s/service.yaml

kubectl -n recipe-app rollout status deployment/recipe-app --timeout=120s

echo "==> Done. Opening the app..."
minikube service recipe-app -n recipe-app
