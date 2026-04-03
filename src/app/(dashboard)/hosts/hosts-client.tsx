"use client";

import * as React from "react";
import { Plus, Trash2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type HostRow = {
  nome: string;
  ip: string;
  validade: string;
  Descricao: string;
  IsLighthouse: number;
};

export function HostsClient() {
  const [hosts, setHosts] = React.useState<HostRow[]>([]);
  const [groups, setGroups] = React.useState<{ ID: number; Nome: string }[]>(
    []
  );
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [detailName, setDetailName] = React.useState("");
  const [detailYaml, setDetailYaml] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    nome: "",
    ip: "",
    duration: "8760h",
    descricao: "",
    groupName: "",
    isLighthouse: false,
    ipPublico: "",
    publicKeyPem: "",
  });

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const [h, g] = await Promise.all([
        fetch("/api/hosts").then((r) => r.json()),
        fetch("/api/groups").then((r) => r.json()),
      ]);
      setHosts(h.hosts ?? []);
      const gl = g.groups ?? [];
      setGroups(gl);
      setForm((f) => ({
        ...f,
        groupName: f.groupName || gl[0]?.Nome || "",
      }));
    } catch {
      setErr("Falha ao carregar dados.");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/hosts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: form.nome,
        ip: form.ip,
        duration: form.duration,
        descricao: form.descricao,
        groupName: form.groupName,
        isLighthouse: form.isLighthouse,
        ipPublico: form.ipPublico,
        publicKeyPem: form.publicKeyPem || undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Erro ao criar host");
      return;
    }
    setOpen(false);
    setForm({
      nome: "",
      ip: "",
      duration: "8760h",
      descricao: "",
      groupName: form.groupName,
      isLighthouse: false,
      ipPublico: "",
      publicKeyPem: "",
    });
    await load();
  }

  async function onDelete(nome: string) {
    if (!confirm(`Remover o host "${nome}"?`)) return;
    const res = await fetch(
      "/api/hosts/" + encodeURIComponent(nome),
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data.error ?? "Erro ao remover");
      return;
    }
    await load();
  }

  async function openDetail(nome: string) {
    setDetailName(nome);
    setDetailYaml(null);
    setDetailOpen(true);
    const res = await fetch("/api/hosts/" + encodeURIComponent(nome));
    const data = await res.json();
    setDetailYaml(data.configYaml ?? "(sem arquivo Config_*.yml)");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Hosts</h1>
          <p className="text-muted-foreground mt-1">
            Nós da rede Nebula: certificados, grupos e YAML gerado em{" "}
            <code className="rounded bg-muted px-1">data/configs/</code>.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" />
              Novo host
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <form onSubmit={onCreate}>
              <DialogHeader>
                <DialogTitle>Criar host</DialogTitle>
                <DialogDescription>
                  Gera chave (ou usa .pub), assina com a CA e grava no banco +
                  YAML.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="nome">Nome (DNS do certificado)</Label>
                  <Input
                    id="nome"
                    required
                    placeholder="servidor-01"
                    value={form.nome}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, nome: e.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="ip">IP Nebula (CIDR)</Label>
                  <Input
                    id="ip"
                    required
                    placeholder="10.0.0.5/24"
                    value={form.ip}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, ip: e.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Grupo</Label>
                  <Select
                    value={form.groupName}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, groupName: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {groups.map((g) => (
                        <SelectItem key={g.ID} value={g.Nome}>
                          {g.Nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="dur">Validade (duration)</Label>
                  <Input
                    id="dur"
                    required
                    placeholder="720h"
                    value={form.duration}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, duration: e.target.value }))
                    }
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="lh"
                    className="h-4 w-4 rounded border"
                    checked={form.isLighthouse}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        isLighthouse: e.target.checked,
                      }))
                    }
                  />
                  <Label htmlFor="lh" className="font-normal">
                    Lighthouse
                  </Label>
                </div>
                {form.isLighthouse && (
                  <div className="grid gap-2">
                    <Label htmlFor="pubip">IP público:porta</Label>
                    <Input
                      id="pubip"
                      required={form.isLighthouse}
                      placeholder="203.0.113.10:4242"
                      value={form.ipPublico}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, ipPublico: e.target.value }))
                      }
                    />
                  </div>
                )}
                <div className="grid gap-2">
                  <Label htmlFor="desc">Descrição</Label>
                  <Input
                    id="desc"
                    value={form.descricao}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, descricao: e.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pub">Chave pública existente (opcional)</Label>
                  <Textarea
                    id="pub"
                    placeholder="Cole o conteúdo do .pub para pular o keygen"
                    value={form.publicKeyPem}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, publicKeyPem: e.target.value }))
                    }
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Criar</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {err && (
        <p className="text-destructive text-sm font-medium">{err}</p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Lista</CardTitle>
          <CardDescription>
            {loading ? "Carregando…" : `${hosts.length} host(s) ativo(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Validade</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Lighthouse</TableHead>
                <TableHead className="w-[100px] text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hosts.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground">
                    Nenhum host. Crie um Lighthouse primeiro ou marque o primeiro
                    host como Lighthouse.
                  </TableCell>
                </TableRow>
              )}
              {hosts.map((h) => (
                <TableRow key={h.nome}>
                  <TableCell className="font-medium">{h.nome}</TableCell>
                  <TableCell>{h.ip}</TableCell>
                  <TableCell className="max-w-[180px] truncate text-xs">
                    {h.validade}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {h.Descricao}
                  </TableCell>
                  <TableCell>
                    {h.IsLighthouse ? (
                      <Badge variant="success">Sim</Badge>
                    ) : (
                      <Badge variant="secondary">Não</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => void openDetail(h.nome)}
                      aria-label="Ver YAML"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      onClick={() => void onDelete(h.nome)}
                      aria-label="Remover"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>Config — {detailName}</DialogTitle>
            <DialogDescription>
              Conteúdo de <code>Config_{detailName}.yml</code> (somente leitura).
            </DialogDescription>
          </DialogHeader>
          <pre className="bg-muted max-h-[60vh] overflow-auto rounded-lg p-4 text-xs leading-relaxed">
            {detailYaml ?? "…"}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}
