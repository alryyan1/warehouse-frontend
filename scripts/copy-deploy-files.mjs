// Runs after `vite build --mode hostinger`: copies the server files from deploy/hostinger
// (.htaccess + the Laravel bridge) into dist/, so dist/ can be uploaded to public_html as-is.
import { cpSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "deploy", "hostinger");
const dist = join(root, "dist");

if (!existsSync(join(dist, "index.html"))) {
  console.error("dist/index.html not found: run `vite build --mode hostinger` first.");
  process.exit(1);
}

cpSync(source, dist, { recursive: true });
console.log("Added .htaccess and laravel/index.php to dist/ (upload the contents of dist/ to public_html).");
