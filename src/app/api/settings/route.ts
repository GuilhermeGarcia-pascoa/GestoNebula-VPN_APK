import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { cacheGet, cacheSet } from "@/lib/db";
import { looksLikeNebulaCert } from "@/lib/nebula";

export async function GET() {
  return NextResponse.json({
    nebulaCert: cacheGet("CaminhoNe"),
    caCrt: cacheGet("CaminhoCa"),
  });
}

export async function PUT(req: Request) {
  const body = (await req.json()) as {
    nebulaCert?: string | null;
    caCrt?: string | null;
  };

  if (body.nebulaCert != null && body.nebulaCert.trim() !== "") {
    const p = path.normalize(body.nebulaCert.trim());
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) {
      return NextResponse.json(
        { error: "Arquivo do nebula-cert não encontrado. Verifique o caminho." },
        { status: 400 }
      );
    }
    if (looksLikeNebulaCert(p)) {
      cacheSet("CaminhoNe", p);
    } else {
      const base = path.basename(p).toLowerCase();
      if (base === "nebula-cert.exe" || base === "nebula-cert") {
        cacheSet("CaminhoNe", p);
      } else {
        return NextResponse.json(
          {
            error:
              "Não foi possível confirmar o nebula-cert (saída de --help vazia ou inesperada). Renomeie o executável para nebula-cert.exe ou verifique permissões/antivírus.",
          },
          { status: 400 }
        );
      }
    }
  }

  if (body.caCrt != null && body.caCrt.trim() !== "") {
    const p = body.caCrt.trim();
    if (!fs.existsSync(p)) {
      return NextResponse.json(
        { error: "Arquivo da CA (.crt) não encontrado." },
        { status: 400 }
      );
    }
    cacheSet("CaminhoCa", p);
  }

  return NextResponse.json({
    nebulaCert: cacheGet("CaminhoNe"),
    caCrt: cacheGet("CaminhoCa"),
  });
}
