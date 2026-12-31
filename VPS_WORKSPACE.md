# CloudDroid VPS Workspace

This repository includes a GitHub Codespaces development environment. Use it as a remote editor and deployment terminal. Android containers must run on a compatible Linux VPS, not inside the Codespace.

## Open the Codespace

1. Open the CloudDroid repository on GitHub.
2. Select Code → Codespaces → Create codespace on main.
3. Wait for the environment to finish building.

## Connect to your VPS

1. Add your VPS SSH private key through a secure Codespaces secret/SSH-agent workflow. Never commit a private key.
2. Verify the VPS host key and add it to ~/.ssh/known_hosts. Do not disable host-key checking.
3. Confirm your SSH user can run Docker on the VPS.
4. Test with: ssh user@YOUR_VPS_IP

## Check VPS compatibility

SSH to the VPS and run:

    bash scripts/check-vps.sh

Clone the repository on the VPS first if the script is not present.

## Deploy from the Codespace

From the repository root, run:

    VPS_HOST=user@YOUR_VPS_IP bash scripts/deploy-vps.sh

The script creates a Docker SSH context and runs Docker Compose against the VPS. If .env does not exist, it creates one with a random API token. Keep .env private and never commit it.

## Important limitation

Codespaces is a development environment, not the Android host. redroid needs compatible host-kernel features and binder devices. Codespaces does not provide the required VPS kernel/device control. Android containers must run on the actual VPS, and some VPS providers may not support them.

## Security

- Keep SSH private keys and .env out of Git.
- Docker access is effectively root-level host access.
- Restrict dashboard port 8080 using a firewall or VPN.
- Keep ADB private; never expose port 5555 publicly.
