#!/usr/bin/env bash
set -euo pipefail
kubectl delete namespace recipe-app --ignore-not-found
minikube image rm recipe-app:1.0.0 || true
