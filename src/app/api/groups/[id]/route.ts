import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const groupId = parseInt(id, 10);
  if (Number.isNaN(groupId)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const body = (await req.json()) as {
    Nome?: string;
    Outbound?: string;
    Inbound?: string;
  };

  const db = getDb();
  const row = db
    .prepare(`SELECT ID FROM Groups WHERE ID = ?`)
    .get(groupId) as { ID: number } | undefined;
  if (!row) {
    return NextResponse.json({ error: "Grupo não encontrado" }, { status: 404 });
  }

  const cur = db
    .prepare(`SELECT Nome, Outbound, Inbound FROM Groups WHERE ID = ?`)
    .get(groupId) as { Nome: string; Outbound: string; Inbound: string };

  const Nome = body.Nome?.trim() ?? cur.Nome;
  const Outbound = body.Outbound?.trim() ?? cur.Outbound;
  const Inbound = body.Inbound?.trim() ?? cur.Inbound;

  db.prepare(
    `UPDATE Groups SET Nome = ?, Outbound = ?, Inbound = ? WHERE ID = ?`
  ).run(Nome, Outbound, Inbound, groupId);

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const groupId = parseInt(id, 10);
  if (Number.isNaN(groupId)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const db = getDb();
  const row = db
    .prepare(`SELECT Nome FROM Groups WHERE ID = ?`)
    .get(groupId) as { Nome: string } | undefined;
  if (!row) {
    return NextResponse.json({ error: "Grupo não encontrado" }, { status: 404 });
  }

  if (row.Nome === "Admin") {
    return NextResponse.json(
      { error: "O grupo Admin não pode ser removido." },
      { status: 400 }
    );
  }

  const inUse = db
    .prepare(`SELECT COUNT(*) AS c FROM Hosts_groups WHERE ID_Group = ?`)
    .get(groupId) as { c: number };
  if (inUse.c > 0) {
    return NextResponse.json(
      { error: "Grupo em uso por hosts; remova as associações antes." },
      { status: 400 }
    );
  }

  db.prepare(`DELETE FROM Groups WHERE ID = ?`).run(groupId);
  return NextResponse.json({ ok: true });
}
