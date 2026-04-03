import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createHost, getSettingsPaths } from "@/lib/host-actions";
import fs from "fs";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT nome, ip, validade, Descricao, IsLighthouse
       FROM Hosts WHERE Apagado = 0 ORDER BY ID`
    )
    .all() as {
    nome: string;
    ip: string;
    validade: string;
    Descricao: string;
    IsLighthouse: number;
  }[];

  return NextResponse.json({ hosts: rows });
}

export async function POST(req: Request) {
  const body = (await req.json()) as Record<string, unknown>;
  const paths = getSettingsPaths();
  if (!paths.nebulaCert || !fs.existsSync(paths.nebulaCert)) {
    return NextResponse.json(
      { error: "Configure o caminho válido do nebula-cert em Configurações." },
      { status: 400 }
    );
  }
  if (!paths.caCrt || !fs.existsSync(paths.caCrt)) {
    return NextResponse.json(
      { error: "Configure o caminho válido do certificado da CA (.crt) em Configurações." },
      { status: 400 }
    );
  }

  const result = await createHost(paths.nebulaCert, paths.caCrt, {
    nome: String(body.nome ?? ""),
    ip: String(body.ip ?? ""),
    isLighthouse: Boolean(body.isLighthouse),
    groupName: String(body.groupName ?? "Admin"),
    duration: String(body.duration ?? "8760h"),
    descricao: String(body.descricao ?? ""),
    ipPublico: String(body.ipPublico ?? ""),
    publicKeyPem:
      typeof body.publicKeyPem === "string" ? body.publicKeyPem : undefined,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
