import Link from "next/link";
import { ArrowRight, KeyRound, Server, Shield } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Painel</h1>
        <p className="text-muted-foreground max-w-2xl text-lg">
          Gerencie a CA, certificados de nós e grupos de firewall do Nebula — tudo
          localmente, com o mesmo fluxo do gestor antigo, numa interface moderna.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader>
            <KeyRound className="h-8 w-8 text-primary" />
            <CardTitle>CA & certificados</CardTitle>
            <CardDescription>
              Crie a autoridade certificadora e assine nós com{" "}
              <code className="rounded bg-muted px-1">nebula-cert</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary" className="w-full">
              <Link href="/settings">
                Configurar caminhos
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Server className="h-8 w-8 text-primary" />
            <CardTitle>Hosts</CardTitle>
            <CardDescription>
              Crie chaves, assine certificados e gere{" "}
              <code className="rounded bg-muted px-1">Config_*.yml</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link href="/hosts">
                Ver hosts
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Shield className="h-8 w-8 text-primary" />
            <CardTitle>Grupos</CardTitle>
            <CardDescription>
              Regras de firewall no formato{" "}
              <code className="rounded bg-muted px-1">port|proto|dest&lt;Host&gt;</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/groups">
                Grupos
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Primeiros passos</CardTitle>
          <CardDescription>
            Ordem sugerida para colocar o ambiente em produção.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              Instale o binário <strong>nebula-cert</strong> (mesmo pacote do
              Nebula) e coloque-o no PATH ou informe o caminho absoluto em{" "}
              <Link href="/settings" className="text-primary underline">
                Configurações
              </Link>
              .
            </li>
            <li>
              Crie ou aponte o arquivo <strong>.crt</strong> da sua CA (e o{" "}
              <strong>.key</strong> correspondente ao lado).
            </li>
            <li>
              Crie um <strong>Lighthouse</strong> primeiro ou marque o primeiro
              host como Lighthouse para que os demais tenham referência na
              topologia.
            </li>
            <li>
              Cadastre hosts e ajuste grupos; os YAMLs ficam em{" "}
              <code className="rounded bg-muted px-1">data/configs/</code>.
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
