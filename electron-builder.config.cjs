/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");

const root = __dirname;

const extraResources = [
  {
    from: path.join(root, "config"),
    to: "config",
    filter: ["**/*"],
  },
  {
    from: path.join(root, ".next", "standalone"),
    to: "app",
  },
];

const nebulaWin = path.join(root, "vendor", "nebula-cert.exe");
if (fs.existsSync(nebulaWin)) {
  extraResources.push({
    from: nebulaWin,
    to: "nebula-cert.exe",
  });
  console.log("[electron-builder] Incluído vendor/nebula-cert.exe");
} else {
  console.warn(
    "[electron-builder] vendor/nebula-cert.exe não encontrado — o instalador pode avisar o utilizador."
  );
}

/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId: "dev.gestor.nebula",
  productName: "Gestor Nebula VPN",
  copyright: "Copyright © 2026",
  directories: {
    output: "dist",
    buildResources: "build",
  },
  files: ["electron/**/*", "package.json"],
  extraResources,
  win: {
    target: [{ target: "nsis", arch: ["x64"] }],
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
  },
};
