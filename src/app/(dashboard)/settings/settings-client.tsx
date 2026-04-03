"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function SettingsClient() {
  const [nebulaCert, setNebulaCert] = React.useState("");
  const [caCrt, setCaCrt] = React.useState("");
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const [caName, setCaName] = React.useState("nebula-ca");
  const [caHours, setCaHours] = React.useState(87600);

  React.useEffect(() => {
    void fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        setNebulaCert(d.nebulaCert ?? "");
        setCaCrt(d.caCrt ?? "");
      })
      .catch(() => setErr("Não foi possível carregar configurações."));
  }, []);

  async function savePaths(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nebulaCert, caCrt }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Erro ao salvar");
      return;
    }
    setNebulaCert(data.nebulaCert ?? "");
    setCaCrt(data.caCrt ?? "");
    setMsg("Caminhos salvos.");
  }

  async function createCa(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);

    if (nebulaCert.trim()) {
      const saveRes = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nebulaCert, caCrt }),
      });
      const saveData = await saveRes.json().catch(() => ({}));
      if (!saveRes.ok) {
        setErr(
          saveData.error ??
            "Confira o caminho do nebula-cert e clique em Salvar no cartão Caminhos."
        );
        return;
      }
      setNebulaCert(saveData.nebulaCert ?? nebulaCert);
      setCaCrt(saveData.caCrt ?? caCrt);
    }

    const res = await fetch("/api/ca", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: caName,
        durationHours: caHours,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Erro ao criar CA");
      return;
    }
    setCaCrt(data.caCrt ?? "");
    setMsg(`CA criada: ${data.caCrt}`);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground mt-1">
          Caminhos absolutos para o <code>nebula-cert</code> e para o{" "}
          <code>.crt</code> da CA (o <code>.key</code> deve estar no mesmo nome
          ao lado).
        </p>
      </div>

      {err && (
        <p className="text-destructive text-sm font-medium">{err}</p>
      )}
      {msg && (
        <p className="text-emerald-600 dark:text-emerald-400 text-sm font-medium">
          {msg}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Caminhos</CardTitle>
          <CardDescription>
            Cole o caminho completo do executável e clique em{" "}
            <strong>Salvar</strong> (ou use <strong>Gerar CA</strong>, que grava o
            caminho automaticamente). Ex.:{" "}
            <code className="rounded bg-muted px-1">
              C:\...\nebula-cert.exe
            </code>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={savePaths} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="ne">nebula-cert (executável)</Label>
              <Input
                id="ne"
                value={nebulaCert}
                onChange={(e) => setNebulaCert(e.target.value)}
                placeholder="C:\caminho\nebula-cert.exe"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ca">Certificado da CA (.crt)</Label>
              <Input
                id="ca"
                value={caCrt}
                onChange={(e) => setCaCrt(e.target.value)}
                placeholder="C:\caminho\ca.crt"
              />
            </div>
            <Button type="submit">Salvar</Button>
          </form>
        </CardContent>
      </Card>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle>Criar nova CA</CardTitle>
          <CardDescription>
            Executa{" "}
            <code className="rounded bg-muted px-1">nebula-cert ca</code> e grava
            em <code className="rounded bg-muted px-1">data/ca/</code> por
            padrão; atualiza o caminho do .crt automaticamente.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={createCa} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="can">Nome da CA</Label>
              <Input
                id="can"
                value={caName}
                onChange={(e) => setCaName(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hours">Validade (horas, mín. 72)</Label>
              <Input
                id="hours"
                type="number"
                min={72}
                value={caHours}
                onChange={(e) => setCaHours(Number(e.target.value))}
              />
            </div>
            <Button type="submit" variant="secondary">
              Gerar CA
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
