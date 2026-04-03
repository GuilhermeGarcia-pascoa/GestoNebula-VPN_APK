/**
 * Após `next build` com output standalone, copia .next/static e public.
 * @see https://nextjs.org/docs/app/api-reference/config/next-config-js/output
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const standalone = path.join(root, ".next", "standalone");

if (!fs.existsSync(standalone)) {
  console.error("Pasta .next/standalone não encontrada. Execute: npm run build");
  process.exit(1);
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.cpSync(src, dest, { recursive: true });
  console.log("Copiado:", path.relative(root, dest));
}

copyDir(
  path.join(root, ".next", "static"),
  path.join(standalone, ".next", "static")
);
copyDir(path.join(root, "public"), path.join(standalone, "public"));

console.log("Standalone: assets estáticos prontos.");
