import { NextResponse } from "next/server";
import { deleteHost } from "@/lib/host-actions";
import { getDb } from "@/lib/db";
import fs from "fs";
import path from "path";
import { getConfigsDir } from "@/lib/paths";

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ name: string }> }
) {
  const { name } = await ctx.params;
  const decoded = decodeURIComponent(name);
  const result = await deleteHost(decoded);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ name: string }> }
) {
  const { name } = await ctx.params;
  const decoded = decodeURIComponent(name);
  const db = getDb();
  const row = db
    .prepare(
      `SELECT nome, ip, ipPublico, validade, Descricao, IsLighthouse,
              PublicKey_Value, Certificado_Value, CertificadoAutoridade_Value,
              PrivateKey_Value
       FROM Hosts WHERE nome = ? AND Apagado = 0`
    )
    .get(decoded) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "Host não encontrado" }, { status: 404 });
  }

  const confDir = getConfigsDir();
  const ymlPath = path.join(confDir, `Config_${decoded}.yml`);
  let yamlText: string | null = null;
  if (fs.existsSync(ymlPath)) {
    yamlText = fs.readFileSync(ymlPath, "utf8");
  }

  return NextResponse.json({ host: row, configYaml: yamlText });
}
