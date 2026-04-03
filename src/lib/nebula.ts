import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";

export function getCaKeyPath(caCrtPath: string): string {
  if (!caCrtPath.toLowerCase().endsWith(".crt")) {
    throw new Error("O caminho da CA deve terminar com .crt");
  }
  return caCrtPath.slice(0, -4) + ".key";
}

export type RunResult = {
  ok: boolean;
  stdout: string;
  stderr: string;
  code: number | null;
};

export function runNebulaCert(
  nebulaCertPath: string,
  args: string[]
): RunResult {
  const r = spawnSync(nebulaCertPath, args, {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    windowsHide: true,
  });
  return {
    ok: r.status === 0,
    stdout: r.stdout ?? "",
    stderr: r.stderr ?? "",
    code: r.status,
  };
}

/** Valida se o binário responde como nebula-cert (espelha GerirCa.VerificaCaminho). */
export function looksLikeNebulaCert(nebulaCertPath: string): boolean {
  const normalized = path.normalize(nebulaCertPath.trim());
  if (!fs.existsSync(normalized)) return false;
  if (!fs.statSync(normalized).isFile()) return false;
  try {
    fs.accessSync(normalized, fs.constants.R_OK);
  } catch {
    return false;
  }
  if (process.platform !== "win32") {
    try {
      fs.accessSync(normalized, fs.constants.X_OK);
    } catch {
      return false;
    }
  }

  const helpText = (args: string[]) => {
    const r = runNebulaCert(normalized, args);
    return (r.stdout + r.stderr).toLowerCase();
  };

  let out = helpText(["--help"]);
  if (!out.trim()) out = helpText(["-h"]);

  const hasKeygen = out.includes("keygen");
  const hasSign = out.includes("sign");
  if (hasKeygen && hasSign) return true;

  const base = path.basename(normalized).toLowerCase();
  const nameOk = base === "nebula-cert.exe" || base === "nebula-cert";
  if (nameOk && out.length > 40 && (hasKeygen || hasSign)) return true;

  return false;
}

export function emptyDir(dir: string): void {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    fs.rmSync(path.join(dir, name), { recursive: true, force: true });
  }
}
