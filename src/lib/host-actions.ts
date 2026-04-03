import fs from "fs";
import path from "path";
import { getDb, cacheGet, loadLighthouseMap, countActiveLighthouses, removeLighthouseFromAllConfigs } from "./db";
import { gerarConfigHost } from "./config-generator";
import { getCaKeyPath, runNebulaCert, emptyDir } from "./nebula";
import { getConfigsDir, getTempDir, getTemplatePath, ensureDirs } from "./paths";

const NAME_RE = /^[A-Za-z0-9\-_]+$/;

export type CreateHostInput = {
  nome: string;
  /** ex: 10.0.0.5/24 */
  ip: string;
  isLighthouse: boolean;
  groupName: string;
  /** ex: 720h */
  duration: string;
  descricao: string;
  /** Lighthouse: IP:porta acessível publicamente */
  ipPublico: string;
  /** Se preenchido, não gera keygen — usa esta chave pública */
  publicKeyPem?: string;
};

function readFileSafe(p: string): string {
  return fs.readFileSync(p, "utf8");
}

export async function createHost(
  nebulaCertPath: string,
  caCrtPath: string,
  input: CreateHostInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  ensureDirs();
  const nome = input.nome.trim();
  if (!NAME_RE.test(nome)) {
    return { ok: false, error: "Nome inválido: use apenas letras, números, - e _" };
  }

  const db = getDb();
  const exists = db
    .prepare("SELECT COUNT(*) AS c FROM Hosts WHERE nome = ? AND Apagado = 0")
    .get(nome) as { c: number };
  if (exists.c > 0) {
    return { ok: false, error: "Já existe um host com este nome" };
  }

  const ip = input.ip.trim();
  const ipDup = db
    .prepare("SELECT COUNT(*) AS c FROM Hosts WHERE ip = ? AND Apagado = 0")
    .get(ip) as { c: number };
  if (ipDup.c > 0) {
    return { ok: false, error: "Já existe um host com este IP/CIDR" };
  }

  const group = db
    .prepare("SELECT ID FROM Groups WHERE Nome = ?")
    .get(input.groupName.trim()) as { ID: number } | undefined;
  if (!group) {
    return { ok: false, error: "Grupo não encontrado" };
  }

  const isLh = input.isLighthouse;
  if (isLh && !input.ipPublico.trim()) {
    return {
      ok: false,
      error: "Informe o IP público:porta para hosts Lighthouse.",
    };
  }

  if (!isLh && countActiveLighthouses() === 0) {
    return {
      ok: false,
      error:
        "Ainda não existe nenhum host Lighthouse. Crie um Lighthouse primeiro ou marque este host como Lighthouse.",
    };
  }

  const tempDir = getTempDir();
  emptyDir(tempDir);

  const crtFile = path.join(tempDir, `${nome}.crt`);
  const keyFile = path.join(tempDir, `${nome}.key`);
  const pubFile = path.join(tempDir, `${nome}.pub`);

  let keyPath: string | null = keyFile;
  let pubContent: string;

  if (input.publicKeyPem && input.publicKeyPem.trim() !== "") {
    pubContent = input.publicKeyPem.trim();
    fs.writeFileSync(pubFile, pubContent, "utf8");
    keyPath = null;
  } else {
    const kg = runNebulaCert(nebulaCertPath, [
      "keygen",
      "-out-key",
      keyFile,
      "-out-pub",
      pubFile,
    ]);
    if (!kg.ok) {
      return {
        ok: false,
        error: `keygen falhou: ${kg.stderr || kg.stdout || "erro desconhecido"}`,
      };
    }
    pubContent = readFileSafe(pubFile);
  }

  const caKey = getCaKeyPath(caCrtPath);
  const sign = runNebulaCert(nebulaCertPath, [
    "sign",
    "-name",
    nome,
    "-ip",
    ip,
    "-duration",
    input.duration.trim(),
    "-groups",
    input.groupName.trim(),
    "-out-crt",
    crtFile,
    "-in-pub",
    pubFile,
    "-ca-crt",
    caCrtPath,
    "-ca-key",
    caKey,
  ]);

  const errText = sign.stderr || sign.stdout;
  if (!sign.ok || errText.includes("certificate expires after signing certificate")) {
    emptyDir(tempDir);
    return {
      ok: false,
      error:
        errText.includes("certificate expires after signing certificate")
          ? "A validade do host excede a validade do certificado de autoridade (CA)."
          : `sign falhou: ${errText || "código " + sign.code}`,
    };
  }

  const certPem = readFileSafe(crtFile);
  const caPem = readFileSafe(caCrtPath);
  let privPem = "";
  if (keyPath && fs.existsSync(keyPath)) {
    privPem = readFileSafe(keyPath);
  }

  const ipPub =
    isLh && input.ipPublico.trim()
      ? input.ipPublico.trim()
      : input.ipPublico.trim() === "" || input.ipPublico === ":"
        ? ""
        : input.ipPublico.trim();

  const validadeLabel = `${new Date().toLocaleDateString("pt-BR")}(${input.duration})`;

  const ins = db.prepare(`
    INSERT INTO Hosts (
      nome, ip, ipPublico, validade, Descricao,
      Certificado_Value, CertificadoAutoridade_Value,
      PublicKey_Value, PrivateKey_Value, IsLighthouse, Apagado
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);

  const inserted = ins.run(
    nome,
    ip,
    ipPub,
    validadeLabel,
    input.descricao.trim(),
    certPem,
    caPem,
    pubContent,
    privPem || null,
    isLh ? 1 : 0
  );

  const hostId = Number(inserted.lastInsertRowid);

  db.prepare(
    "INSERT INTO Hosts_groups (ID_Host, ID_Group) VALUES (?, ?)"
  ).run(hostId, group.ID);

  const lhMap = loadLighthouseMap();
  const templatePath = getTemplatePath();
  const confDir = getConfigsDir();

  try {
    gerarConfigHost({
      db,
      templatePath,
      confDir,
      hostName: nome,
      caPem,
      certPem,
      keyPem: privPem,
      nebulaIpWithCidr: ip,
      isLighthouse: isLh,
      publicEndpoint: ipPub,
      lighthouseMap: lhMap,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: `Config YAML: ${msg}` };
  }

  emptyDir(tempDir);
  return { ok: true };
}

export async function deleteHost(nome: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT ID, IsLighthouse, ip FROM Hosts WHERE nome = ? AND Apagado = 0"
    )
    .get(nome.trim()) as
    | { ID: number; IsLighthouse: number; ip: string }
    | undefined;

  if (!row) {
    return { ok: false, error: "Host não encontrado" };
  }

  if (row.IsLighthouse === 1) {
    const c = countActiveLighthouses();
    if (c <= 1) {
      return {
        ok: false,
        error: "Este é o único Lighthouse; não pode ser removido.",
      };
    }
    const neb = row.ip.split("/")[0]?.trim() ?? "";
    removeLighthouseFromAllConfigs(neb, getConfigsDir());
  }

  db.prepare("UPDATE Hosts SET Apagado = 1 WHERE ID = ?").run(row.ID);
  const cfg = path.join(getConfigsDir(), `Config_${nome}.yml`);
  if (fs.existsSync(cfg)) {
    fs.unlinkSync(cfg);
  }
  return { ok: true };
}

export function getSettingsPaths(): { nebulaCert: string | null; caCrt: string | null } {
  return {
    nebulaCert: cacheGet("CaminhoNe"),
    caCrt: cacheGet("CaminhoCa"),
  };
}
