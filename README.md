# Gestor Nebula VPN

Aplicação **beta** para gerenciar localmente a criação de **CA**, **certificados de nós**, **grupos de firewall** e **arquivos YAML** do [Nebula](https://github.com/slackhq/nebula), espelhando a lógica do gestor Java original (`Gestor_nebulaVpn`), com interface web (Next.js App Router, Tailwind, Radix/shadcn-like, Lucide, tema escuro).

Pode correr no **browser** (`npm run dev`) ou como **aplicação de secretária Windows** com **Electron** (instalador NSIS). O `nebula-cert` pode ficar em **`vendor/nebula-cert.exe`** para ser empacotado e usado por defeito.

---

## O que você precisa instalar antes


| Ferramenta               | Para quê                                                                                                                                                                                                   |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Node.js**              | Versão **22.5+** ou **24** (recomendado). O banco SQLite usa o módulo nativo **`node:sqlite`** do Node — não há dependência nativa extra no `npm`. [https://nodejs.org](https://nodejs.org)                 |
| **Nebula / nebula-cert** | O binário `nebula-cert` faz parte dos releases oficiais do Nebula (Linux, Windows, macOS). Você precisa do executável para `ca`, `keygen` e `sign`. [Releases](https://github.com/slackhq/nebula/releases) |


**Observações importantes**

- **Nebula:** coloque `nebula-cert.exe` em **`vendor/nebula-cert.exe`** (ver `vendor/README.md`) para o gestor o detetar automaticamente e para o **instalador Electron** o incluir. Se preferir, continue a apontar um caminho manual em Configurações.
- O certificado da CA é um arquivo `**.crt`**. A chave correspondente deve ser `**mesmo_nome.key**` no **mesmo diretório** (é assim que o `nebula-cert` e este gestor esperam).
- **Instalação limpa no Windows:** se um `npm install` anterior falhou no meio do caminho (erro `EBUSY`, `MODULE_NOT_FOUND` no `next`, etc.), apague a pasta `node_modules` e o arquivo `package-lock.json`, depois rode `npm install` de novo.

---

## Estrutura de pastas do repositório

```
gestor-nebula-web/
├── config/
│   └── ConfigHost.yml          # Modelo de YAML (PKI, lighthouse, firewall…)
├── src/
│   ├── app/
│   │   ├── api/                # Rotas de API (Node.js)
│   │   │   ├── ca/route.ts     # POST: criar CA (nebula-cert ca)
│   │   │   ├── groups/         # CRUD de grupos
│   │   │   ├── hosts/          # Listar/criar hosts; detalhe/delete por nome
│   │   │   └── settings/route.ts
│   │   ├── (dashboard)/        # Grupo de rotas (não aparece na URL)
│   │   │   ├── layout.tsx      # Shell: sidebar + tema
│   │   │   ├── page.tsx        # Painel (/)
│   │   │   ├── hosts/          # /hosts
│   │   │   ├── groups/         # /groups
│   │   │   └── settings/       # /settings
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/             # UI (sidebar, tema, componentes shadcn-like)
│   └── lib/                    # Banco SQLite, exec nebula-cert, gerador YAML
├── data/                       # Criado automaticamente (ver .gitignore)
│   ├── gestor-nebula.db
│   ├── temp/
│   ├── configs/                # Config_<host>.yml gerados
│   └── ca/                     # CA criada pela UI (padrão)
├── electron/
│   └── main.cjs                # Processo principal Electron
├── vendor/                     # Coloque aqui nebula-cert.exe (ver vendor/README.md)
├── scripts/
│   └── copy-standalone-assets.cjs
├── build/                      # Recursos do electron-builder (ícones, etc.)
├── .env.example
├── electron-builder.config.cjs
├── next.config.ts
├── package.json
├── tailwind.config.ts
└── README.md
```

Variáveis de ambiente (definidas automaticamente na **app Electron** empacotada):

- `**NEBULA_DATA_DIR**`: na app instalada aponta para a pasta de dados do utilizador (ex.: `%AppData%\\Gestor Nebula VPN`). Em modo `npm run dev`, por omissão usa `./data` na raiz do projeto.
- `**GESTOR_APP_ROOT**`: pasta `resources` da instalação (onde estão `config/` e `nebula-cert.exe`).
- `**NEBULA_CERT_PATH**`: caminho absoluto do `nebula-cert.exe` empacotado, quando existe.

Copie `.env.example` para `.env.local` se quiser usar essa variável.

---

## Comandos exatos (do zero até rodar)

Abra o terminal na pasta do projeto (PowerShell ou cmd no Windows).

### 1. Entrar na pasta do projeto

```powershell
cd C:\Users\SEU_USUARIO\caminho\gestor-nebula-web
```

(Ajuste o caminho para onde você extraiu ou clonou este código.)

### 2. Instalar dependências

```powershell
npm install
```

### 3. Modo desenvolvimento (recomendado para uso local)

```powershell
npm run dev
```

Abra no navegador: **[http://localhost:3000](http://localhost:3000)**

### 4. Build de produção (servidor web, sem Electron)

```powershell
npm run build
npm start
```

O servidor passa a escutar a porta **3000** por padrão (configurável com `next start -p 4000`, etc.).

### 5. Aplicação de secretária (Electron)

1. Copie **`nebula-cert.exe`** para **`vendor/nebula-cert.exe`** (recomendado antes de gerar o instalador).
2. Modo desenvolvimento (janela Electron + `next dev`):

```powershell
npm run electron:dev
```

3. **Instalador Windows** (NSIS em `dist/`):

```powershell
npm run electron:dist
```

O comando faz `next build`, copia ficheiros estáticos para o bundle standalone e corre o **electron-builder**. Se `vendor/nebula-cert.exe` não existir ao empacotar, a aplicação instalada avisa ao arrancar e oferece abrir a página de releases do Nebula.

**Nota:** o primeiro `electron:dist` pode demorar (descarrega o runtime do Electron). É necessário ambiente Windows com ferramentas de build NSIS (o `electron-builder` trata disso na maior parte dos casos).

---

## Onde colocar os binários do Nebula

Você **não** é obrigado a colocar o `nebula-cert` em uma pasta fixa dentro do projeto. O gestor grava no banco SQLite os **caminhos absolutos** que você informar em **Configurações**.

**Fluxo recomendado**

1. Baixe o Nebula na página de releases e extraia em uma pasta permanente, por exemplo:
  - Windows: `C:\Tools\nebula\nebula-cert.exe`
  - Linux/macOS: `/opt/nebula/nebula-cert` (e `chmod +x` se necessário)
2. Na UI, em **Configurações**, cole esse caminho no campo **nebula-cert**.
3. Para a CA, aponte o arquivo `**.crt`**. Se você criar a CA pela própria UI, os arquivos vão para `data/ca/` e o campo da CA é preenchido automaticamente.

**PATH do sistema**

Se `nebula-cert` já estiver no `PATH`, você pode teoricamente informar só `nebula-cert` — no Windows isso costuma funcionar se o `.exe` for encontrado pelo `cmd`. Ainda assim, **caminho absoluto** é mais previsível.

---

## Fluxo de uso (alinhado ao app Java)

1. **Configurações**: informar `nebula-cert` e, se já tiver, o `.crt` da CA (e o `.key` ao lado).
2. **Criar CA** (se precisar): formulário na mesma página; validade mínima **72 horas** (como no Java).
3. **Grupos**: existe o grupo padrão **Admin** com `any|any|any<Host>`. Edite inbound/outbound no formato `porta|proto|destino<Host|Group>;...`.
4. **Hosts**:
  - O primeiro nó costuma ser um **Lighthouse** (marque a opção e preencha **IP público:porta**).
  - Demais nós precisam de pelo menos um Lighthouse já existente (mesma regra do app antigo).
  - Opcional: colar uma chave `**.pub`** para não rodar `keygen`.
5. Os arquivos `**Config_<nome>.yml**` aparecem em `**data/configs/**`.

---

## API HTTP (referência rápida)


| Método             | Caminho             | Descrição                                               |
| ------------------ | ------------------- | ------------------------------------------------------- |
| `GET` / `PUT`      | `/api/settings`     | Ler/salvar caminhos `CaminhoNe` e `CaminhoCa`           |
| `POST`             | `/api/ca`           | Corpo JSON: `{ "name", "durationHours", "outputDir?" }` |
| `GET` / `POST`     | `/api/hosts`        | Listar / criar host                                     |
| `GET` / `DELETE`   | `/api/hosts/[name]` | YAML gerado (GET) / soft-delete (DELETE)                |
| `GET` / `POST`     | `/api/groups`       | Listar / criar grupo                                    |
| `PATCH` / `DELETE` | `/api/groups/[id]`  | Atualizar / remover (Admin não remove)                  |


---

## Limitações da beta

- **Renovação de certificado** (equivalente a `RenovaData` no Java) não foi portada nesta versão inicial.
- **Static host map** avançado e edição completa do YAML por tela (como `InfoHosts` / `StaticHostMap`) estão reduzidos à **visualização** do `Config_*.yml` no diálogo de host.
- O projeto é pensado para **uso local**; não exponha diretamente na internet sem autenticação e HTTPS.

---

## Licença e créditos

Código novo deste repositório: uso conforme a licença que você definir no projeto.  
O gestor original em Java é de **Guilherme Garcia** (`Gestor_nebulaVpn`).  
Nebula é projeto **Slack Technologies** (licença MIT).