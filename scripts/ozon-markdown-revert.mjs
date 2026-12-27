#!/usr/bin/env node
/**
 * Откат уценки Ozon к ценам ДО ozon-markdown-prices (по currentPrice из отчёта).
 * Подбирает discount через API — нельзя просто вернуть % от old_price.
 *
 * npm run ozon:markdown:revert -- --apply
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { OzonApi } from "./lib/ozon-api.mjs";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const SOURCE_REPORT = resolve(__dirname, "data/ozon-markdown-prices-report.json");
const REVERT_REPORT = resolve(__dirname, "data/ozon-markdown-revert-report.json");

const SETTLE_MS = 900;

loadEnv(ROOT);

function parseArgs(argv) {
  return { apply: argv.includes("--apply") };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getApi() {
  return new OzonApi({
    clientId: process.env.OZON_CLIENT_ID?.trim(),
    apiKey: process.env.OZON_WRITE_API_KEY?.trim() || process.env.OZON_API_KEY?.trim(),
    delayMs: 300,
  });
}

async function readPrice(api, offerId) {
  const page = await api.call("/v5/product/info/prices", {
    filter: { offer_id: [offerId], visibility: "ALL" },
    limit: 1,
  });
  return Number(page.items?.[0]?.price?.price ?? 0);
}

/** Подбор discount: идём вниз от newDiscount (после −5% скидка была выше → цена ниже). */
async function findDiscountForTarget(api, item) {
  const target = item.currentPrice;
  let best = { discount: null, price: 0, diff: Infinity };

  const start = Math.min(99, Math.max(3, (item.newDiscount ?? 50) + 3));
  for (let discount = start; discount >= 3; discount -= 1) {
    await api.updateProductDiscount({ productId: item.productId, discount });
    await sleep(SETTLE_MS);
    const price = await readPrice(api, item.offerId);
    const diff = Math.abs(price - target);
    if (diff < best.diff) {
      best = { discount, price, diff };
    }
    if (diff === 0) {
      break;
    }
    if (price > target && diff <= 50) {
      break;
    }
  }

  return { ...best, target };
}

async function main() {
  const { apply } = parseArgs(process.argv.slice(2));
  const source = JSON.parse(readFileSync(SOURCE_REPORT, "utf8"));
  const items = source.results.filter((row) => row.ok);

  console.log(`Откат ${items.length} уценённых позиций к ценам до ${source.at?.slice(0, 10) ?? "изменения"}`);
  console.log(`Режим: ${apply ? "ПРИМЕНЕНИЕ" : "dry-run (первые 5)"}`);

  const api = getApi();
  const results = [];
  const list = apply ? items : items.slice(0, 5);

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    const match = await findDiscountForTarget(api, item);
    results.push({
      offerId: item.offerId,
      productId: item.productId,
      targetPrice: item.currentPrice,
      matchedPrice: match.price,
      discount: match.discount,
      diff: match.diff,
      ok: match.diff <= 50,
    });
    console.log(
      `[${i + 1}/${list.length}] ${item.offerId}: ${match.price} ₽ (цель ${item.currentPrice}), discount=${match.discount}, Δ=${match.diff}`,
    );
  }

  mkdirSync(resolve(__dirname, "data"), { recursive: true });
  writeFileSync(
    REVERT_REPORT,
    JSON.stringify({ at: new Date().toISOString(), apply, results }, null, 2),
    "utf8",
  );

  const bad = results.filter((row) => !row.ok);
  console.log(`\nГотово. Точных/близких (±50₽): ${results.length - bad.length}/${results.length}`);
  if (bad.length > 0) {
    console.log("Не попали в ±50₽:", bad.map((row) => row.offerId).join(", "));
  }
  console.log(`Отчёт: ${REVERT_REPORT}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
