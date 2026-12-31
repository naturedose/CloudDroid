# CloudDroid

CloudDroid is a self-hosted cloud Android management platform. This repository starts with a working management dashboard and a Docker-backed Android instance API.

## Current MVP

- React dashboard for listing, creating, starting, stopping and deleting Android instances.
- Node.js API backed by Docker Engine.
- Per-instance Android container configuration, labels and persistent Docker volumes.
- ADB port publication for authorized development access.
- Docker Compose deployment.

## Architecture

```
Browser -> Nginx/React -> Node API -> Docker Engine -> redroid containers
                                      |
                                      +-> persistent Docker volumes
```

## Requirements

- Linux host (Ubuntu 22.04/24.04 recommended).
- Docker Engine + Docker Compose plugin.
- A kernel compatible with redroid and its binder requirements.
- For usable graphics/performance, a supported GPU and matching host drivers.
- Open ports only for the web UI. Keep ADB bound to localhost or behind a private VPN.

> **Important:** redroid requires host-kernel support and privileged container access. A generic VPS may not provide the required kernel modules/devices. Verify the redroid host requirements before provisioning a server. Do not expose ADB (normally TCP 5555) directly to the public internet.

## Run

1. On a compatible Linux server, clone this repository.
2. Copy `.env.example` to `.env` and set a strong `CLOUDDROID_API_TOKEN`.
3. Run `docker compose up -d --build`.
4. Open `http://SERVER_IP:8080`.
5. Enter the API token in the dashboard.

The API mounts the Docker socket. Anyone who can access the API with its token effectively has root-equivalent control over the Docker host. Restrict network access and protect the token.

## API

All API routes except `/api/health` require `Authorization: Bearer <token>`.

- `GET /api/devices`
- `POST /api/devices` — body: `{ "name": "android-01", "androidVersion": "14", "memoryMb": 2048, "cpuLimit": 2 }`
- `POST /api/devices/:id/start`
- `POST /api/devices/:id/stop`
- `DELETE /api/devices/:id`

The initial release is infrastructure scaffolding, not a production multi-tenant service. Browser screen streaming, user accounts, quotas, billing and stronger isolation are planned next. Android container startup depends on host compatibility.

## License

Choose and add a license before distributing the project.
