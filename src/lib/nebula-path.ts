import fs from "fs";
import path from "path";

/**
 * Caminho do nebula-cert empacotado (definido pelo Electron em produção)
 * ou vendor/nebula-cert.exe em desenvolvimento.
 */
export function getBundledNebulaCertPath(): string | null {
  const fromEnv = process.env.NEBULA_CERT_PATH?.trim();
  if (fromEnv && fs.existsSync(fromEnv)) {
    return path.normalize(fromEnv);
  }

  const root = getProjectRootResolved();
  const vendorWin = path.join(root, "vendor", "nebula-cert.exe");
  if (fs.existsSync(vendorWin)) return path.normalize(vendorWin);

  const vendorUnix = path.join(root, "vendor", "nebula-cert");
  if (fs.existsSync(vendorUnix)) return path.normalize(vendorUnix);

  return null;
}

/** Raiz do app (pasta com config/, vendor/) — em produção vem de GESTOR_APP_ROOT. */
export function getProjectRootResolved(): string {
  const fromEnv = process.env.GESTOR_APP_ROOT?.trim();
  if (fromEnv) return path.resolve(fromEnv);
  return process.cwd();
}
