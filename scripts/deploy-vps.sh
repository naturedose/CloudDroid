#!/usr/bin/env bash
set -Eeuo pipefail
: "${VPS_HOST:?Set VPS_HOST, for example ubuntu@203.0.113.10}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ ! -f .env ]]; then
  cp .env.example .env
  TOKEN="$(openssl rand -hex 32)"
  sed -i "s|^CLOUDDROID_API_TOKEN=.*|CLOUDDROID_API_TOKEN=$TOKEN|" .env
  chmod 600 .env
  echo "Created .env with a new API token. Keep it secret."
fi

CONTEXT="clouddroid-vps"
docker context inspect "$CONTEXT" >/dev/null 2>&1 && docker context rm -f "$CONTEXT" >/dev/null || true
docker context create "$CONTEXT" --docker "host=ssh://$VPS_HOST" >/dev/null
export DOCKER_CONTEXT="$CONTEXT"
echo "Checking remote Docker connection..."
docker info >/dev/null
echo "Building and starting CloudDroid on $VPS_HOST ..."
docker compose up -d --build
echo "Deployment command completed. Dashboard: http://<VPS_PUBLIC_IP>:8080"
echo "Restrict port 8080 to trusted IPs/VPN. Never expose ADB port 5555 publicly."
