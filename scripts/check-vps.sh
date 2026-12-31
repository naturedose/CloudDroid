#!/usr/bin/env bash
set -Eeuo pipefail
echo "=== OS ==="; cat /etc/os-release
echo; echo "=== CPU ==="; lscpu | grep -E 'Architecture|CPU\\(s\\)|Model name' || true
echo; echo "=== RAM ==="; free -h
echo; echo "=== STORAGE ==="; df -h /
echo; echo "=== KERNEL ==="; uname -r
echo; echo "=== BINDER DEVICES ==="; ls -la /dev/binder* /dev/*binder* 2>/dev/null || echo "No binder device nodes found"
echo; echo "=== GPU DEVICES ==="; ls -la /dev/dri 2>/dev/null || echo "No /dev/dri devices found"
echo; echo "=== DOCKER ==="
if command -v docker >/dev/null 2>&1; then
  docker version --format 'Client: {{.Client.Version}} / Server: {{.Server.Version}}' 2>/dev/null || docker --version
  docker compose version 2>/dev/null || true
else
  echo "Docker is not installed"
fi
