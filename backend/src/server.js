import express from "express";
import helmet from "helmet";
import cors from "cors";
import Docker from "dockerode";
import crypto from "node:crypto";

const app = express();
const docker = new Docker({ socketPath: "/var/run/docker.sock" });
const PORT = Number(process.env.PORT || 3001);
const TOKEN = process.env.CLOUDDROID_API_TOKEN || "";
const IMAGE = process.env.REDROID_IMAGE || "redroid/redroid:14.0.0-latest";
const ADB_BIND_ADDRESS = process.env.ADB_BIND_ADDRESS || "127.0.0.1";
const LABEL = "io.clouddroid.managed";

app.use(helmet());
app.use(cors({ origin: false }));
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "clouddroid-api" }));

app.use("/api", (req, res, next) => {
  if (!TOKEN) return res.status(503).json({ error: "API token is not configured." });
  const supplied = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(supplied);
  const b = Buffer.from(TOKEN);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
});

function safeName(value) {
  const name = String(value || "").toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  if (!name) throw new Error("Enter a device name containing letters or numbers.");
  return name;
}

function validateConfig(body = {}) {
  const versions = new Set(["11", "12", "13", "14", "15", "16"]);
  const androidVersion = String(body.androidVersion || "14");
  if (!versions.has(androidVersion)) throw new Error("Unsupported Android version selection.");
  const memoryMb = Number(body.memoryMb ?? 2048);
  const cpuLimit = Number(body.cpuLimit ?? 2);
  if (!Number.isInteger(memoryMb) || memoryMb < 1024 || memoryMb > 8192) throw new Error("RAM must be between 1024 and 8192 MB.");
  if (!Number.isFinite(cpuLimit) || cpuLimit < 1 || cpuLimit > 8) throw new Error("CPU limit must be between 1 and 8.");
  return { androidVersion, memoryMb, cpuLimit };
}

async function pullImage(image) {
  const stream = await docker.pull(image);
  await new Promise((resolve, reject) => docker.modem.followProgress(stream, (err) => err ? reject(err) : resolve()));
}

async function managedContainer(id) {
  const container = docker.getContainer(id);
  const info = await container.inspect();
  if (info.Config.Labels?.[LABEL] !== "true") throw new Error("Container is not managed by CloudDroid.");
  return container;
}

async function listManaged() {
  const containers = await docker.listContainers({ all: true, filters: { label: [LABEL + "=true"] } });
  return containers.map((c) => ({
    id: c.Id,
    name: (c.Names?.[0] || "").replace(/^\//, ""),
    image: c.Image,
    state: c.State,
    status: c.Status,
    ports: c.Ports || [],
    created: c.Created
  }));
}

app.get("/api/devices", async (_req, res) => {
  try { res.json({ devices: await listManaged() }); }
  catch (error) { res.status(500).json({ error: error.message }); }
});

app.post("/api/devices", async (req, res) => {
  try {
    const name = safeName(req.body.name);
    const { androidVersion, memoryMb, cpuLimit } = validateConfig(req.body);
    const existing = (await listManaged()).some((d) => d.name === name);
    if (existing) return res.status(409).json({ error: "A device with that name already exists." });

    const image = IMAGE.replace(/:14\.0\.0-latest$/, `:${androidVersion}.0.0-latest`);
    await docker.pull(image);
    const volumeName = `clouddroid-${name}-data`;
    await docker.createVolume({ Name: volumeName, Labels: { [LABEL]: "true" } });

    const container = await docker.createContainer({
      name: `clouddroid-${name}`,
      Image: image,
      Labels: { [LABEL]: "true", "io.clouddroid.name": name, "io.clouddroid.android": androidVersion },
      HostConfig: {
        Privileged: true,
        Memory: memoryMb * 1024 * 1024,
        NanoCpus: Math.floor(cpuLimit * 1e9),
        RestartPolicy: { Name: "unless-stopped" },
        Binds: [`${volumeName}:/data`],
        PortBindings: { "5555/tcp": [{ HostIp: ADB_BIND_ADDRESS, HostPort: "" }] }
      },
      ExposedPorts: { "5555/tcp": {} },
      Cmd: ["androidboot.redroid_gpu_mode=host"]
    });
    await container.start();
    const info = await container.inspect();
    const adb = info.NetworkSettings.Ports?.["5555/tcp"]?.[0];
    res.status(201).json({
      device: { id: container.id, name, state: "running", androidVersion, memoryMb, cpuLimit },
      adb: adb ? { host: adb.HostIp, port: Number(adb.HostPort) } : null,
      note: "Android boot can take time. ADB becomes available after the instance finishes booting."
    });
  } catch (error) {
    res.status(400).json({ error: error.message || "Unable to create Android instance." });
  }
});

app.post("/api/devices/:id/start", async (req, res) => {
  try { await (await managedContainer(req.params.id)).start(); res.json({ ok: true }); }
  catch (error) { res.status(400).json({ error: error.message }); }
});

app.post("/api/devices/:id/stop", async (req, res) => {
  try { await (await managedContainer(req.params.id)).stop({ t: 10 }); res.json({ ok: true }); }
  catch (error) { res.status(400).json({ error: error.message }); }
});

app.delete("/api/devices/:id", async (req, res) => {
  try {
    const container = docker.getContainer(req.params.id);
    const info = await container.inspect();
    if (info.Config.Labels?.[LABEL] !== "true") return res.status(403).json({ error: "Not a CloudDroid-managed container." });
    const name = info.Config.Labels["io.clouddroid.name"];
    await container.remove({ force: true });
    if (req.query.removeData === "true" && name) {
      try { await docker.getVolume(`clouddroid-${name}-data`).remove(); } catch {}
    }
    res.json({ ok: true, dataRemoved: req.query.removeData === "true" });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.listen(PORT, "0.0.0.0", () => console.log(`CloudDroid API listening on ${PORT}`));
