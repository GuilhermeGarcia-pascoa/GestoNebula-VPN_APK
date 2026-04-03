# 🌐 GestoNebula VPN — Interface Gráfica para o Nebula VPN

> **Versão Beta** — Evolução do projeto original [`Gestor_nebulaVpn`](https://github.com/GuilhermeGarcia-pascoa/Gestor_nebulaVpn) (Java/CLI) para uma aplicação moderna com interface gráfica, servidor integrado e suporte a múltiplas plataformas.

---

## 📖 Sobre o Projeto

O **GestoNebula VPN** é a segunda geração do gestor para o [Nebula](https://github.com/slackhq/nebula) — a solução de rede mesh overlay da Slack Technologies. Enquanto a versão original era inteiramente por linha de comando em Java, esta nova versão traz:

- ✅ Interface web moderna (Next.js + Tailwind + tema escuro)
- ✅ Execução como **app de secretária Windows** via Electron (`.exe` com instalador NSIS)
- ✅ Servidor local integrado com API REST
- ✅ Gestão visual de CAs, certificados, hosts e grupos de firewall
- ✅ Geração automática de ficheiros YAML de configuração do Nebula

> **Projeto original (Java/CLI):** [Gestor_nebulaVpn](https://github.com/GuilhermeGarcia-pascoa/Gestor_nebulaVpn)  
> **Nebula VPN:** [slackhq/nebula](https://github.com/slackhq/nebula)

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| Frontend | Next.js (App Router), React, TypeScript |
| Estilo | Tailwind CSS, shadcn/ui (Radix), Lucide Icons |
| Backend | Next.js API Routes (Node.js) |
| Base de dados | SQLite nativo (`node:sqlite`) |
| Desktop | Electron + electron-builder |
| Instalador | NSIS (Windows) |

**Linguagens:** TypeScript `92%` · JavaScript `6.3%` · CSS `1.7%`

---

## 📋 Pré-requisitos

Antes de instalar o projeto, certifica-te de que tens:

| Ferramenta | Versão | Para quê |
|---|---|---|
| **Node.js** | `22.5+` (recomendado `24`) | Runtime principal. Usa `node:sqlite` nativo — sem dependências extras. |
| **nebula-cert** | Qualquer release oficial | Binário para gerar CAs, certificados e chaves. |

> 📥 Download do Nebula: [github.com/slackhq/nebula/releases](https://github.com/slackhq/nebula/releases)

---

## 🚀 Instalação e Execução

### 1. Clonar o repositório

```bash
git clone https://github.com/GuilhermeGarcia-pascoa/GestoNebula-VPN_APK.git
cd GestoNebula-VPN_APK
```

### 2. Instalar dependências

```bash
npm install
```

> ⚠️ Se o `npm install` falhar a meio (erros `EBUSY` ou `MODULE_NOT_FOUND`), apaga `node_modules` e `package-lock.json` e corre novamente.

### 3. Configurar variáveis de ambiente

```bash
cp .env.example .env.local
```

### 4. Colocar o binário `nebula-cert` (recomendado)

Coloca o `nebula-cert.exe` em:

```
vendor/nebula-cert.exe
```

Assim, o gestor deteta-o automaticamente. Em alternativa, podes apontar o caminho manualmente em **Configurações** dentro da app.

---

## ▶️ Modos de Execução

### Modo desenvolvimento (browser)

```bash
npm run dev
```

Abre em: **http://localhost:3000**

---

### Modo produção (servidor web)

```bash
npm run build
npm start
```

---

### Aplicação de secretária — desenvolvimento (Electron)

```bash
npm run electron:dev
```

Abre uma janela Electron com o Next.js a correr em modo dev.

---

### Gerar instalador Windows (`.exe`)

```bash
npm run electron:dist
```

O instalador NSIS é gerado na pasta `dist/`. O processo inclui automaticamente o `vendor/nebula-cert.exe` se existir.

> ⏳ O primeiro build pode demorar — o electron-builder descarrega o runtime do Electron.

---

## 📁 Estrutura do Projeto

```
GestoNebula-VPN_APK/
├── config/
│   └── ConfigHost.yml          # Modelo base de YAML (PKI, lighthouse, firewall)
├── src/
│   ├── app/
│   │   ├── api/                # Rotas de API REST (Node.js)
│   │   │   ├── ca/             # POST: criar CA (nebula-cert ca)
│   │   │   ├── groups/         # CRUD de grupos de firewall
│   │   │   ├── hosts/          # Listar/criar/eliminar hosts
│   │   │   └── settings/       # Ler/guardar configurações
│   │   └── (dashboard)/        # Páginas da interface
│   │       ├── page.tsx        # Painel principal (/)
│   │       ├── hosts/          # /hosts
│   │       ├── groups/         # /groups
│   │       └── settings/       # /settings
│   ├── components/             # Componentes UI reutilizáveis
│   └── lib/                    # SQLite, execução nebula-cert, gerador YAML
├── electron/
│   └── main.cjs                # Processo principal do Electron
├── vendor/                     # Coloca aqui o nebula-cert.exe
├── scripts/                    # Scripts de build
├── data/                       # Criado automaticamente (ver .gitignore)
│   ├── gestor-nebula.db        # Base de dados SQLite
│   ├── configs/                # Config_<host>.yml gerados
│   └── ca/                     # Ficheiros da CA criada pela UI
├── .env.example
├── electron-builder.config.cjs
├── next.config.ts
└── package.json
```

---

## ⚙️ Variáveis de Ambiente

| Variável | Descrição |
|---|---|
| `NEBULA_DATA_DIR` | Pasta de dados. Em dev usa `./data`; na app instalada aponta para `%AppData%\Gestor Nebula VPN` |
| `GESTOR_APP_ROOT` | Pasta `resources` da instalação (contém `config/` e `nebula-cert.exe`) |
| `NEBULA_CERT_PATH` | Caminho absoluto do `nebula-cert.exe` empacotado |

---

## 🗺️ Fluxo de Uso

O fluxo espelha a lógica do gestor Java original:

1. **Configurações** — define o caminho do `nebula-cert` e, se já tiveres, o `.crt` da CA (com o `.key` no mesmo diretório).
2. **Criar CA** — preenche o formulário. Validade mínima: **72 horas**. Os ficheiros ficam em `data/ca/`.
3. **Grupos** — existe o grupo **Admin** por defeito (`any|any|any<Host>`). Podes editar regras inbound/outbound no formato `porta|proto|destino<Host|Group>;...`.
4. **Hosts** — o primeiro nó deve ser um **Lighthouse** (marca a opção e preenche o IP público:porta). Os restantes nós precisam de pelo menos um Lighthouse já existente.
5. Os ficheiros `Config_<nome>.yml` são gerados automaticamente em `data/configs/`.

---

## 🔌 API REST — Referência Rápida

| Método | Endpoint | Descrição |
|---|---|---|
| `GET` / `PUT` | `/api/settings` | Ler/guardar caminhos do `nebula-cert` e da CA |
| `POST` | `/api/ca` | Criar CA — body: `{ "name", "durationHours", "outputDir?" }` |
| `GET` / `POST` | `/api/hosts` | Listar / criar host |
| `GET` / `DELETE` | `/api/hosts/[name]` | Ver YAML gerado / soft-delete de host |
| `GET` / `POST` | `/api/groups` | Listar / criar grupo |
| `PATCH` / `DELETE` | `/api/groups/[id]` | Atualizar / remover grupo (o grupo Admin não pode ser removido) |

---

## ⚠️ Limitações da Beta

- **Renovação de certificado** (`RenovaData` do Java) ainda não foi portada.
- **Static host map** avançado e edição completa do YAML por ecrã estão limitados à visualização do `Config_*.yml`.
- Concebido para **uso local** — não expor diretamente na internet sem autenticação e HTTPS.

---

## 🗺️ Roadmap

- [ ] Suporte a macOS e Linux (builds Electron)
- [ ] Renovação de certificados de nós
- [ ] Edição visual completa do YAML de configuração
- [ ] Autenticação para uso em rede

---

## 📜 Licença e Créditos

- **Este projeto:** Guilherme Garcia Pascoal
- **Gestor original (Java/CLI):** [Gestor_nebulaVpn](https://github.com/GuilhermeGarcia-pascoa/Gestor_nebulaVpn) — Guilherme Garcia Pascoal
- **Nebula VPN:** [Slack Technologies](https://github.com/slackhq/nebula) — Licença MIT

---

<p align="center">
  Feito com 💙 como projeto de aprendizagem durante o estágio.
</p>
