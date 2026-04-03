import { DatabaseSync } from "node:sqlite";
import fs from "fs";
import path from "path";
import { parse as yamlParse, stringify as yamlStringify } from "yaml";
import { getBundledNebulaCertPath } from "./nebula-path";
import { ensureDirs, getDbPath } from "./paths";

let _db: DatabaseSync | null = null;

/** SQLite via módulo nativo do Node (`node:sqlite`) — sem dependência nativa npm. */
export function getDb(): DatabaseSync {
  if (_db) return _db;
  ensureDirs();
  const dbPath = getDbPath();
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  initSchema(db);
  seedBundledNebulaIfUnset(db);
  _db = db;
  return db;
}

/** Primeira execução: usa nebula-cert empacotado se ainda não houver CaminhoNe. */
function seedBundledNebulaIfUnset(db: DatabaseSync): void {
  const row = db
    .prepare("SELECT Valor FROM Cache WHERE Nome = 'CaminhoNe'")
    .get() as { Valor: string } | undefined;
  if (row && String(row.Valor).trim()) return;
  const bundled = getBundledNebulaCertPath();
  if (!bundled || !fs.existsSync(bundled)) return;
  if (row) {
    db.prepare("UPDATE Cache SET Valor = ? WHERE Nome = 'CaminhoNe'").run(
      bundled
    );
  } else {
    db.prepare("INSERT INTO Cache (Nome, Valor) VALUES ('CaminhoNe', ?)").run(
      bundled
    );
  }
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Hosts (
      ID INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      ip TEXT NOT NULL,
      ipPublico TEXT NOT NULL DEFAULT '',
      validade TEXT NOT NULL,
      Descricao TEXT NOT NULL DEFAULT '',
      Certificado_Value TEXT NOT NULL,
      CertificadoAutoridade_Value TEXT NOT NULL,
      PublicKey_Value TEXT NOT NULL,
      PrivateKey_Value TEXT,
      IsLighthouse INTEGER NOT NULL CHECK (IsLighthouse IN (0, 1)),
      Notbefore DATETIME NOT NULL DEFAULT (datetime('now')),
      Apagado INTEGER NOT NULL DEFAULT 0 CHECK (Apagado IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS Groups (
      ID INTEGER PRIMARY KEY AUTOINCREMENT,
      Nome TEXT NOT NULL UNIQUE,
      Outbound TEXT NOT NULL,
      Inbound TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Hosts_groups (
      ID INTEGER PRIMARY KEY AUTOINCREMENT,
      ID_Host INTEGER NOT NULL,
      ID_Group INTEGER NOT NULL,
      FOREIGN KEY (ID_Host) REFERENCES Hosts(ID),
      FOREIGN KEY (ID_Group) REFERENCES Groups(ID)
    );

    CREATE TABLE IF NOT EXISTS Cache (
      ID INTEGER PRIMARY KEY AUTOINCREMENT,
      Nome TEXT NOT NULL UNIQUE,
      Valor TEXT NOT NULL
    );
  `);

  const row = db
    .prepare("SELECT COUNT(*) AS c FROM Groups")
    .get() as { c: number } | undefined;
  if (row && row.c === 0) {
    db.prepare(
      `INSERT INTO Groups (Nome, Outbound, Inbound) VALUES (?, ?, ?)`
    ).run("Admin", "any|any|any<Host>", "any|any|any<Host>");
  }
}

export type HostRow = {
  ID: number;
  nome: string;
  ip: string;
  ipPublico: string;
  validade: string;
  Descricao: string;
  Certificado_Value: string;
  CertificadoAutoridade_Value: string;
  PublicKey_Value: string;
  PrivateKey_Value: string | null;
  IsLighthouse: number;
  Apagado: number;
};

export type GroupRow = {
  ID: number;
  Nome: string;
  Outbound: string;
  Inbound: string;
};

export function cacheGet(name: string): string | null {
  const r = getDb().prepare("SELECT Valor FROM Cache WHERE Nome = ?").get(name) as
    | { Valor: string }
    | undefined;
  return r?.Valor ?? null;
}

export function cacheSet(name: string, value: string): void {
  const db = getDb();
  const exists = db.prepare("SELECT 1 FROM Cache WHERE Nome = ?").get(name);
  if (exists) {
    db.prepare("UPDATE Cache SET Valor = ? WHERE Nome = ?").run(value, name);
  } else {
    db.prepare("INSERT INTO Cache (Nome, Valor) VALUES (?, ?)").run(name, value);
  }
}

export function loadLighthouseMap(): Map<string, string> {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ip, ipPublico FROM Hosts WHERE IsLighthouse = 1 AND Apagado = 0`
    )
    .all() as { ip: string; ipPublico: string }[];

  const map = new Map<string, string>();
  for (const r of rows) {
    const nebulaIp = r.ip.split("/")[0]?.trim() ?? "";
    const pub = r.ipPublico.trim();
    if (nebulaIp) map.set(nebulaIp, pub);
  }
  return map;
}

export function countActiveLighthouses(): number {
  const r = getDb()
    .prepare(
      `SELECT COUNT(*) AS c FROM Hosts WHERE IsLighthouse = 1 AND Apagado = 0`
    )
    .get() as { c: number };
  return r.c;
}

/** Remove referências a um IP Nebula dos YAMLs em ConfDir (espelha RemoverLighthouseHosts). */
export function removeLighthouseFromAllConfigs(nebulaIpNoCidr: string, configsDir: string): void {
  if (!fs.existsSync(configsDir)) return;
  const files = fs.readdirSync(configsDir).filter((f) => f.endsWith(".yml"));
  for (const file of files) {
    const full = path.join(configsDir, file);
    let text = fs.readFileSync(full, "utf8");
    const root = yamlParse(text) as Record<string, unknown> | null;
    if (!root || typeof root !== "object") continue;
    let changed = false;

    const shm = root.static_host_map as Record<string, unknown> | undefined;
    if (shm && nebulaIpNoCidr in shm) {
      delete shm[nebulaIpNoCidr];
      changed = true;
      if (Object.keys(shm).length === 0) delete root.static_host_map;
    }

    const lh = root.lighthouse as Record<string, unknown> | undefined;
    if (lh) {
      const hosts = lh.hosts as string[] | undefined;
      if (hosts && Array.isArray(hosts)) {
        const next = hosts.filter((h) => h !== nebulaIpNoCidr);
        if (next.length !== hosts.length) {
          lh.hosts = next;
          changed = true;
          if (next.length === 0) delete lh.hosts;
        }
      }
    }

    if (changed) {
      text = yamlStringify(root, {
        lineWidth: 120,
        defaultStringType: "BLOCK_LITERAL",
      });
      fs.writeFileSync(full, text, "utf8");
    }
  }
}
