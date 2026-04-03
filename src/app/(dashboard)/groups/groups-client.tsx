"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Group = {
  ID: number;
  Nome: string;
  Outbound: string;
  Inbound: string;
};

export function GroupsClient() {
  const [groups, setGroups] = React.useState<Group[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [newNome, setNewNome] = React.useState("");
  const [edit, setEdit] = React.useState<Record<number, Partial<Group>>>({});

  async function load() {
    setLoading(true);
    try {
      const r = await fetch("/api/groups");
      const data = await r.json();
      setGroups(data.groups ?? []);
    } catch {
      setErr("Falha ao carregar grupos.");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function addGroup(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ Nome: newNome }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Erro");
      return;
    }
    setNewNome("");
    await load();
  }

  function field(
    g: Group,
    key: "Outbound" | "Inbound"
  ): string {
    return edit[g.ID]?.[key] ?? g[key];
  }

  function setField(
    g: Group,
    key: "Outbound" | "Inbound",
    value: string
  ) {
    setEdit((prev) => ({
      ...prev,
      [g.ID]: { ...prev[g.ID], [key]: value },
    }));
  }

  async function saveGroup(g: Group) {
    setErr(null);
    const patch = edit[g.ID];
    const res = await fetch("/api/groups/" + g.ID, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        Outbound: patch?.Outbound ?? g.Outbound,
        Inbound: patch?.Inbound ?? g.Inbound,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Erro ao salvar");
      return;
    }
    setEdit((e) => {
      const n = { ...e };
      delete n[g.ID];
      return n;
    });
    await load();
  }

  async function removeGroup(g: Group) {
    if (g.Nome === "Admin") return;
    if (!confirm(`Remover grupo "${g.Nome}"?`)) return;
    const res = await fetch("/api/groups/" + g.ID, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Erro");
      return;
    }
    await load();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Grupos</h1>
        <p className="text-muted-foreground mt-1">
          Regras no formato{" "}
          <code className="rounded bg-muted px-1">
            porta|proto|destino&lt;Host|Group&gt;
          </code>{" "}
          separadas por <code className="rounded bg-muted px-1">;</code>.
        </p>
      </div>

      {err && (
        <p className="text-destructive text-sm font-medium">{err}</p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Novo grupo</CardTitle>
          <CardDescription>
            Grupos padrão começam com <strong>any|any|any&lt;Host&gt;</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={addGroup} className="flex flex-wrap gap-2">
            <Input
              placeholder="Nome do grupo"
              value={newNome}
              onChange={(e) => setNewNome(e.target.value)}
              className="max-w-xs"
              required
            />
            <Button type="submit">Adicionar</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Firewall por grupo</CardTitle>
          <CardDescription>
            {loading ? "Carregando…" : `${groups.length} grupo(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {groups.map((g) => (
            <div
              key={g.ID}
              className="border-border space-y-3 rounded-lg border p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{g.Nome}</h3>
                {g.Nome !== "Admin" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={() => void removeGroup(g)}
                  >
                    <Trash2 className="mr-1 h-4 w-4" />
                    Excluir
                  </Button>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label>Inbound</Label>
                  <Textarea
                    value={field(g, "Inbound")}
                    onChange={(e) =>
                      setField(g, "Inbound", e.target.value)
                    }
                    className="font-mono text-xs"
                    rows={4}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Outbound</Label>
                  <Textarea
                    value={field(g, "Outbound")}
                    onChange={(e) =>
                      setField(g, "Outbound", e.target.value)
                    }
                    className="font-mono text-xs"
                    rows={4}
                  />
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => void saveGroup(g)}
              >
                Salvar alterações
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
