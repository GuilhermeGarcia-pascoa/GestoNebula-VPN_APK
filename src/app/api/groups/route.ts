import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(`SELECT ID, Nome, Outbound, Inbound FROM Groups ORDER BY ID`)
    .all() as { ID: number; Nome: string; Outbound: string; Inbound: string }[];

  return NextResponse.json({ groups: rows });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    Nome: string;
    Outbound?: string;
    Inbound?: string;
  };

  const nome = body.Nome?.trim() ?? "";
  if (nome === "") {
    return NextResponse.json({ error: "Nome obrigatório" }, { status: 400 });
  }

  const db = getDb();
  const dup = db
    .prepare(`SELECT COUNT(*) AS c FROM Groups WHERE Nome = ?`)
    .get(nome) as { c: number };
  if (dup.c > 0) {
    return NextResponse.json({ error: "Grupo já existe" }, { status: 400 });
  }

  const out = body.Outbound?.trim() || "any|any|any<Host>";
  const inn = body.Inbound?.trim() || "any|any|any<Host>";

  const r = db
    .prepare(`INSERT INTO Groups (Nome, Outbound, Inbound) VALUES (?, ?, ?)`)
    .run(nome, out, inn);

  return NextResponse.json({
    ok: true,
    id: Number(r.lastInsertRowid),
  });
}
