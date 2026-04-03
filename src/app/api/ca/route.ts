import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { cacheGet, cacheSet } from "@/lib/db";
import { ensureDirs, getDataDir } from "@/lib/paths";
import { runNebulaCert } from "@/lib/nebula";

const NAME_RE = /^[A-Za-z0-9\-_]+$/;

export async function POST(req: Request) {
  const body = (await req.json()) as {
    name: string;
    /** Horas até expirar (mín. 72 como no app Java) */
    durationHours: number;
    /** Pasta opcional; padrão: data/ca dentro do projeto */
    outputDir?: string;
  };

  const name = body.name?.trim() ?? "";
  if (!NAME_RE.test(name)) {
    return NextResponse.json(
      { error: "Nome inválido: apenas letras, números, - e _" },
      { status: 400 }
    );
  }

  const hours = body.durationHours;
  if (typeof hours !== "number" || hours < 72) {
    return NextResponse.json(
      { error: "A validade deve ser de pelo menos 72 horas (3 dias)." },
      { status: 400 }
    );
  }

  const nebulaCert = cacheGet("CaminhoNe");
  if (!nebulaCert) {
    return NextResponse.json(
      { error: "Configure o caminho do nebula-cert em Configurações primeiro." },
      { status: 400 }
    );
  }

  ensureDirs();
  const baseDir = body.outputDir?.trim()
    ? path.resolve(body.outputDir.trim())
    : path.join(getDataDir(), "ca");
  fs.mkdirSync(baseDir, { recursive: true });

  const outCrt = path.join(baseDir, `${name}.crt`);
  const outKey = path.join(baseDir, `${name}.key`);

  const r = runNebulaCert(nebulaCert, [
    "ca",
    "-name",
    name,
    "-out-crt",
    outCrt,
    "-out-key",
    outKey,
    "-duration",
    `${hours}h`,
  ]);

  if (!r.ok) {
    return NextResponse.json(
      { error: r.stderr || r.stdout || `Falha (código ${r.code})` },
      { status: 500 }
    );
  }

  cacheSet("CaminhoCa", outCrt);

  return NextResponse.json({
    ok: true,
    caCrt: outCrt,
    caKey: outKey,
  });
}
