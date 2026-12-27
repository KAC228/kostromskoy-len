import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

const SOURCES = [
  { root: "C:\\Работа\\300\\лен", density: "300" },
  { root: "C:\\Работа\\150\\лен", density: "150" },
];

const OUT = path.join(root, "public", "products");

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function findFirstPng(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isFile() && entry.name.toLowerCase().endsWith(".png")) return full;
    if (entry.isDirectory()) {
      const nested = findFirstPng(full);
      if (nested) return nested;
    }
  }
  return null;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const { root: sourceRoot, density } of SOURCES) {
    if (!fs.existsSync(sourceRoot)) continue;
    for (const entry of fs.readdirSync(sourceRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const png = findFirstPng(path.join(sourceRoot, entry.name));
      if (!png) continue;
      const fileName = `${slugify(entry.name)}-${density}.webp`;
      await sharp(png)
        .resize(900, 900, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(path.join(OUT, fileName));
    }
  }
  console.log("Kostroma product photos optimized");
}

main();
