#!/usr/bin/env node
/**
 * Ozon Seller API — экспорт каталога и проверка SEO для «Злата».
 *
 * npm run ozon:export
 * npm run ozon:zlata:check
 *
 * Ключи: OZON_CLIENT_ID, OZON_API_KEY в .env.local
 * Кабинет → Настройки → Seller API → API keys
 */

import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { OzonApi } from "./lib/ozon-api.mjs";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(__dirname, "data");
const EXPORT_PATH = resolve(DATA_DIR, "ozon-export.json");
const ZLATA_LIST_PATH = resolve(DATA_DIR, "ozon-zlata-products.txt");
const SEO_PHRASE = "трендовый шоколадный цвет";

loadEnv(ROOT);

function usage() {
  console.log(`
Использование:
  node scripts/ozon-market.mjs export [--out scripts/data/ozon-export.json]
  node scripts/ozon-market.mjs zlata-check

Переменные (.env.local):
  OZON_CLIENT_ID
  OZON_API_KEY
`);
}

function getConfig() {
  const clientId = process.env.OZON_CLIENT_ID?.trim();
  const apiKey = process.env.OZON_API_KEY?.trim();
  if (!clientId || !apiKey) {
    console.error(
      "Ошибка: задайте OZON_CLIENT_ID и OZON_API_KEY в .env.local\n" +
        "Кабинет Ozon → Настройки → Seller API",
    );
    process.exit(1);
  }
  return { clientId, apiKey };
}

function parseArgs(argv) {
  const args = [...argv];
  const command = args.shift();
  const flags = {};
  while (args.length > 0) {
    const arg = args[0];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = args[1];
      if (!next || next.startsWith("--")) {
        flags[key] = true;
        args.shift();
      } else {
        flags[key] = next;
        args.shift(2);
      }
    } else {
      args.shift();
    }
  }
  return { command, flags };
}

function loadZlataSkus() {
  if (!existsSync(ZLATA_LIST_PATH)) {
    return [];
  }
  return readFileSync(ZLATA_LIST_PATH, "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const [offerId, sku, name] = line.split("\t");
      return { offerId, sku: Number(sku), name };
    });
}

async function exportCatalog(api, outPath) {
  const listed = await api.listAllProducts();
  const offerIds = listed.map((item) => item.offer_id).filter(Boolean);

  const details = [];
  for (let i = 0; i < offerIds.length; i += 100) {
    const chunk = offerIds.slice(i, i + 100);
    const response = await api.getProductInfoList({ offerIds: chunk });
    details.push(...(response?.items ?? []));
  }

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        count: details.length,
        items: details,
      },
      null,
      2,
    ),
    "utf8",
  );

  console.log(`Экспорт: ${details.length} товаров → ${outPath}`);
}

async function checkZlataSeo(api) {
  const zlata = loadZlataSkus();
  if (zlata.length === 0) {
    console.error("Сначала: python scripts/ozon-zlata-scan.py");
    process.exit(1);
  }

  const skus = zlata.map((item) => item.sku);
  const info = await api.getProductInfoList({ skus });
  const bySku = new Map((info?.items ?? []).map((item) => [item.sku ?? item.fbo_sku, item]));

  console.log(`\nПроверка SEO «${SEO_PHRASE}» — одеяла Злата:\n`);

  for (const item of zlata) {
    const product = bySku.get(item.sku);
    if (!product) {
      console.log(`✗ ${item.offerId} (SKU ${item.sku}) — не найден в API`);
      continue;
    }

    let description = "";
    try {
      const desc = await api.getDescription(product.id);
      description = desc?.result?.description ?? "";
    } catch (error) {
      description = product.description ?? "";
    }

    const hasPhrase = description.toLowerCase().includes(SEO_PHRASE);
    console.log(
      `${hasPhrase ? "✓" : "✗"} ${item.offerId} | SKU ${item.sku} | product_id ${product.id}`,
    );
    if (!hasPhrase) {
      console.log(`    → добавить в описание: «${SEO_PHRASE}»`);
    }
  }
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  if (!command) {
    usage();
    process.exit(1);
  }

  const { clientId, apiKey } = getConfig();
  const api = new OzonApi({ clientId, apiKey });

  if (command === "export") {
    const outPath = resolve(flags.out || EXPORT_PATH);
    await exportCatalog(api, outPath);
    return;
  }

  if (command === "zlata-check") {
    await checkZlataSeo(api);
    return;
  }

  usage();
  process.exit(1);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
