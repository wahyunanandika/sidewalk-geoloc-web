// Dijalankan setelah `vite build`: mengisi key ArcGIS di dist/config.js dari environment variable
// ESRI_API_KEY (diset di Netlify), supaya key tidak perlu disimpan di repo.
import { readFileSync, writeFileSync } from "node:fs";

const file = "dist/config.js";
const key = (process.env.ESRI_API_KEY || "").trim();
if (!key) {
  console.log("inject-config: ESRI_API_KEY kosong, peta hanya OSM");
  process.exit(0);
}
if (!/^[\w.\-]+$/.test(key)) {
  console.error("inject-config: ESRI_API_KEY berisi karakter yang tidak valid");
  process.exit(1);
}
const src = readFileSync(file, "utf8");
const out = src.replace(/esriApiKey:\s*"[^"]*"/, `esriApiKey: "${key}"`);
if (out === src) {
  console.error("inject-config: baris esriApiKey tidak ditemukan di dist/config.js");
  process.exit(1);
}
writeFileSync(file, out);
console.log("inject-config: key ArcGIS dipasang dari ESRI_API_KEY");
