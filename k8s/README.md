# Deploying Hearth (recipe-app) on Minikube

The app is a static React + Vite site. The `Dockerfile` in the project root builds it
and serves it with nginx; the manifests in this folder run it on Kubernetes.

## Files

| File | Purpose |
|------|---------|
| `namespace.yaml` | `recipe-app` namespace |
| `deployment.yaml` | 2 replicas of the nginx container, with health probes |
| `service.yaml` | NodePort service (port 30080) |
| `ingress.yaml` | Optional ingress at `recipe.local` |
| `deploy.sh` | One-shot build + deploy + open in browser |
| `cleanup.sh` | Remove everything |

## Prerequisites

`minikube` and `kubectl` installed, plus a driver (Docker, etc.).

## Quick start

```bash
./k8s/deploy.sh
```

## Manual steps

```bash
minikube start

# Build the image inside minikube (no registry needed)
minikube image build -t recipe-app:1.0.0 .

kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/deployment.yaml -f k8s/service.yaml

kubectl -n recipe-app get pods
minikube service recipe-app -n recipe-app      # opens the app / prints the URL
```

Alternative to `minikube image build`:

```bash
eval $(minikube docker-env)
docker build -t recipe-app:1.0.0 .
```

## Optional: Ingress

```bash
minikube addons enable ingress
kubectl apply -f k8s/ingress.yaml
echo "$(minikube ip) recipe.local" | sudo tee -a /etc/hosts
# open http://recipe.local
```
(With the Docker driver on macOS/Windows, run `minikube tunnel` and use `127.0.0.1 recipe.local`.)

## Updating after code changes

Bump the tag (e.g. `1.0.1`) in `deploy.sh` and `deployment.yaml`, then re-run `./k8s/deploy.sh`.
`imagePullPolicy: Never` means a re-used tag will not be refreshed.

## Cleanup

```bash
./k8s/cleanup.sh
```

## Note

Favorites, ratings, reviews, custom recipes, and language are stored in each
visitor's browser `localStorage`, so no database or persistent volume is needed.
