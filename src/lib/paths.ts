import fs from "fs";
import path from "path";
import { getProjectRootResolved } from "./nebula-path";

/** Diretório raiz do projeto ou do pacote Electron (config/, vendor/). */
export function getProjectRoot(): string {
  return getProjectRootResolved();
}

export function getDataDir(): string {
  const fromEnv = process.env.NEBULA_DATA_DIR;
  if (fromEnv && fromEnv.trim()) {
    return path.resolve(fromEnv.trim());
  }
  return path.join(getProjectRoot(), "data");
}

export function getDbPath(): string {
  return path.join(getDataDir(), "gestor-nebula.db");
}

export function getTempDir(): string {
  return path.join(getDataDir(), "temp");
}

export function getConfigsDir(): string {
  return path.join(getDataDir(), "configs");
}

export function getTemplatePath(): string {
  return path.join(getProjectRoot(), "config", "ConfigHost.yml");
}

export function ensureDirs(): void {
  for (const d of [getDataDir(), getTempDir(), getConfigsDir()]) {
    fs.mkdirSync(d, { recursive: true });
  }
}
