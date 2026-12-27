/**
 * Скачивает обложки VK в public/catalog/*.webp и прописывает локальные пути в catalog.json.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "photos");
const CATALOG = path.join(ROOT, "src", "data", "catalog.json");
const VK = path.join(ROOT, "scripts", "data", "vk-market-full.json");
const FORCE_COVERS = process.argv.includes("--force");
const CONCURRENCY = 5;
const GALLERY_MAX = 4;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
  Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
  Referer: "https://vk.com/",
};

async function fetchImage(url) {
  const res = await fetch(url, { headers: HEADERS, redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get("content-type") || "";
  if (!type.includes("image")) throw new Error(type || "not image");
  return Buffer.from(await res.arrayBuffer());
}

async function saveWebp(buffer, dest) {
  await sharp(buffer)
    .rotate()
    .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 90 })
    .toFile(dest);
}

function photoKey(url) {
  try {
    return decodeURIComponent(new URL(url).pathname);
  } catch {
    return url;
  }
}

function itemPhotos(item) {
  const seen = new Set();
  const urls = [];
  const add = (url) => {
    if (!url || typeof url !== "string" || !url.startsWith("http")) return;
    const key = photoKey(url);
    if (seen.has(key)) return;
    seen.add(key);
    urls.push(url);
  };
  add(item?.photo);
  for (const url of item?.photos || []) add(url);
  return urls;
}

async function pool(items, limit, worker) {
  let index = 0;
  const runners = [];
  const run = async () => {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      await worker(current);
    }
  };
  for (let i = 0; i < Math.min(limit, items.length); i += 1) runners.push(run());
  await Promise.all(runners);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const catalog = JSON.parse(fs.readFileSync(CATALOG, "utf8"));
  const vkItems = Object.fromEntries(
    JSON.parse(fs.readFileSync(VK, "utf8")).items.map((item) => [item.id, item]),
  );

  let ok = 0;
  let fail = 0;

  await pool(catalog.products, CONCURRENCY, async (product) => {
    const sources = itemPhotos(vkItems[product.vkId]);
    if (!sources.length) {
      fail += 1;
      return;
    }
    const coverPath = path.join(OUT, `${product.vkId}.webp`);
    try {
      if (FORCE_COVERS || !fs.existsSync(coverPath)) {
        await saveWebp(await fetchImage(sources[0]), coverPath);
      }
      const local = [`/photos/${product.vkId}.webp`];
      const extra = sources.slice(1, GALLERY_MAX);
      for (let i = 0; i < extra.length; i += 1) {
        const dest = path.join(OUT, `${product.vkId}-${i + 2}.webp`);
        if (!fs.existsSync(dest)) {
          try {
            await saveWebp(await fetchImage(extra[i]), dest);
          } catch {
            continue;
          }
        }
        if (fs.existsSync(dest)) local.push(`/photos/${product.vkId}-${i + 2}.webp`);
      }
      product.image = local[0];
      product.gallery = local;
      ok += 1;
      if (ok % 20 === 0) console.log(`ok=${ok} fail=${fail}`);
    } catch (error) {
      fail += 1;
      console.warn(`fail ${product.vkId}: ${error.message}`);
    }
  });

  fs.writeFileSync(CATALOG, JSON.stringify(catalog, null, 2), "utf8");
  console.log(`done ok=${ok} fail=${fail}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
