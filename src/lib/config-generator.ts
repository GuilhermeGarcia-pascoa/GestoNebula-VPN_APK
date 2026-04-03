import fs from "fs";
import path from "path";
import { parse as yamlParse, stringify } from "yaml";
import type { DatabaseSync } from "node:sqlite";
import { parseRules } from "./firewall-parser";

function getOrCreate(
  parent: Record<string, unknown>,
  key: string
): Record<string, unknown> {
  const cur = parent[key];
  if (cur && typeof cur === "object" && !Array.isArray(cur)) {
    return cur as Record<string, unknown>;
  }
  const next: Record<string, unknown> = {};
  parent[key] = next;
  return next;
}

export function gerarConfigHost(params: {
  db: DatabaseSync;
  templatePath: string;
  confDir: string;
  hostName: string;
  caPem: string;
  certPem: string;
  keyPem: string;
  nebulaIpWithCidr: string;
  isLighthouse: boolean;
  /** IP público com porta, ex: 203.0.113.1:4242 */
  publicEndpoint: string;
  lighthouseMap: Map<string, string>;
}): string {
  const {
    db,
    templatePath,
    confDir,
    hostName,
    caPem,
    certPem,
    keyPem,
    nebulaIpWithCidr,
    isLighthouse,
    publicEndpoint,
    lighthouseMap,
  } = params;

  if (isLighthouse && (!publicEndpoint || publicEndpoint.trim() === "")) {
    throw new Error("publicEndpoint é obrigatório para lighthouse");
  }

  const raw = fs.readFileSync(templatePath, "utf8");
  let root = yamlParse(raw) as Record<string, unknown> | null;
  if (!root || typeof root !== "object") root = {};

  const nebulaIp = nebulaIpWithCidr.split("/")[0]?.trim() ?? "";

  const pki = getOrCreate(root, "pki");
  pki.ca = caPem.trim();
  pki.cert = certPem.trim();
  if (keyPem && keyPem.trim() !== "") {
    pki.key = keyPem.trim();
  } else {
    delete pki.key;
  }

  const shm = getOrCreate(root, "static_host_map");
  for (const [neb, pub] of lighthouseMap) {
    (shm as Record<string, unknown>)[neb] = [pub];
  }

  const lighthouse = getOrCreate(root, "lighthouse");
  lighthouse.am_lighthouse = isLighthouse;
  if (lighthouse.interval == null) lighthouse.interval = 60;

  if (isLighthouse) {
    delete lighthouse.hosts;
  } else {
    const hosts = Array.from(lighthouseMap.keys()).filter((h) => h !== nebulaIp);
    lighthouse.hosts = hosts;
  }

  const tun = getOrCreate(root, "tun");
  if (tun.routes == null) delete tun.routes;

  const rows = db
    .prepare(
      `SELECT g.Inbound AS inbound, g.Outbound AS outbound
       FROM Groups g
       JOIN Hosts_groups hg ON g.ID = hg.ID_Group
       JOIN Hosts h ON h.ID = hg.ID_Host
       WHERE lower(h.nome) = lower(?) AND h.Apagado = 0`
    )
    .all(hostName.trim()) as { inbound: string; outbound: string }[];

  const inboundRules: Record<string, unknown>[] = [];
  const outboundRules: Record<string, unknown>[] = [];
  for (const r of rows) {
    inboundRules.push(...parseRules(r.inbound));
    outboundRules.push(...parseRules(r.outbound));
  }

  if (inboundRules.length === 0) {
    inboundRules.push({ port: "any", proto: "any", host: "any" });
  }
  if (outboundRules.length === 0) {
    outboundRules.push({ port: "any", proto: "any", host: "any" });
  }

  const firewall = getOrCreate(root, "firewall");
  firewall.inbound = inboundRules;
  firewall.outbound = outboundRules;

  fs.mkdirSync(confDir, { recursive: true });
  const outPath = path.join(confDir, `Config_${hostName}.yml`);
  const body = stringify(root, {
    lineWidth: 120,
    defaultStringType: "BLOCK_LITERAL",
  });
  fs.writeFileSync(outPath, body, "utf8");
  return outPath;
}
