/**
 * Shell Electron: em produção arranca o servidor Next (standalone) via fork;
 * em desenvolvimento só abre a janela (Next corre com `next dev`).
 */
const { app, BrowserWindow, dialog, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const { fork } = require("child_process");

const PORT = process.env.PORT || "3000";
const HOST = "127.0.0.1";

let serverProcess = null;
let mainWindow = null;

function getBundledNebulaPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "nebula-cert.exe");
  }
  return path.join(__dirname, "..", "vendor", "nebula-cert.exe");
}

function waitForServer(url, maxAttempts = 80) {
  return new Promise((resolve, reject) => {
    let n = 0;
    const tryOnce = () => {
      n += 1;
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (n >= maxAttempts) {
          reject(new Error("Servidor Next não respondeu a tempo."));
          return;
        }
        setTimeout(tryOnce, 250);
      });
    };
    tryOnce();
  });
}

function startNextProduction() {
  const standaloneDir = path.join(process.resourcesPath, "app");
  const serverJs = path.join(standaloneDir, "server.js");
  if (!fs.existsSync(serverJs)) {
    dialog.showErrorBox(
      "Gestor Nebula",
      "Servidor da aplicação não encontrado (server.js). Reinstale o programa."
    );
    app.quit();
    return Promise.reject();
  }

  const userData = app.getPath("userData");
  const bundledNebula = getBundledNebulaPath();
  const env = {
    ...process.env,
    PORT,
    HOSTNAME: HOST,
    NODE_ENV: "production",
    NEBULA_DATA_DIR: userData,
    GESTOR_APP_ROOT: process.resourcesPath,
    NEBULA_CERT_PATH: fs.existsSync(bundledNebula) ? bundledNebula : "",
  };

  serverProcess = fork(serverJs, [], {
    cwd: standaloneDir,
    env,
    silent: false,
  });

  serverProcess.on("error", (err) => {
    console.error(err);
    dialog.showErrorBox("Gestor Nebula", String(err.message || err));
  });

  const url = `http://${HOST}:${PORT}`;
  return waitForServer(url);
}

function warnIfNoBundledNebula() {
  const p = getBundledNebulaPath();
  if (fs.existsSync(p)) return;
  const r = dialog.showMessageBoxSync({
    type: "warning",
    buttons: ["Abrir página de downloads", "Continuar assim mesmo"],
    defaultId: 0,
    cancelId: 1,
    title: "Nebula",
    message: "nebula-cert.exe não está incluído nesta instalação.",
    detail:
      "Pode descarregar o Nebula nos releases oficiais (slackhq/nebula) e configurar o caminho em Configurações, ou gerar de novo o instalador com vendor/nebula-cert.exe.",
  });
  if (r === 0) {
    shell.openExternal("https://github.com/slackhq/nebula/releases");
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
    },
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.loadURL(`http://${HOST}:${PORT}`);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  if (app.isPackaged) {
    warnIfNoBundledNebula();
    try {
      await startNextProduction();
    } catch (e) {
      dialog.showErrorBox("Gestor Nebula", String(e?.message || e));
      app.quit();
      return;
    }
  }
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill();
    serverProcess = null;
  }
});
