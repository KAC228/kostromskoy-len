#!/usr/bin/env node
/**
 * Повторный откат уценки для позиций, которые всё ещё не совпадают с целью.
 * npm run ozon:markdown:fix-broken -- --apply
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { OzonApi } from "./lib/ozon-api.mjs";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const AUDIT = resolve(__dirname, "data/full-audit-report.json");
const SOURCE = resolve(__dirname, "data/ozon-markdown-prices-report.json");
const OUT = resolve(__dirname, "data/ozon-markdown-fix2-report.json");

const SETTLE_MS = 900;
const TOLERANCE = 50;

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

async function findDiscountForTarget(api, item) {
  const target = item.currentPrice;
  let best = { discount: null, price: 0, diff: Infinity };
  const start = Math.min(99, Math.max(3, (item.newDiscount ?? 50) + 5));

  for (let discount = start; discount >= 3; discount -= 1) {
    await api.updateProductDiscount({ productId: item.productId, discount });
    await sleep(SETTLE_MS);
    const price = await readPrice(api, item.offerId);
    const diff = Math.abs(price - target);
    if (diff < best.diff) {
      best = { discount, price, diff };
    }
    if (diff === 0 || (price >= target && diff <= TOLERANCE)) {
      break;
    }
  }

  return { ...best, target };
}

async function main() {
  const { apply } = parseArgs(process.argv.slice(2));
  const audit = JSON.parse(readFileSync(AUDIT, "utf8"));
  const source = JSON.parse(readFileSync(SOURCE, "utf8"));
  const byOffer = new Map(source.results.filter((r) => r.ok).map((r) => [r.offerId, r]));

  const rows = audit.ozon?.allRowsFinal ?? audit.ozon?.allRows ?? [];
  const broken = rows.filter(
    (row) => row.status === "broken" || (row.abs ?? Math.abs(row.diff ?? 0)) > TOLERANCE,
  );

  console.log(`Проблемных позиций: ${broken.length}. Режим: ${apply ? "ПРИМЕНЕНИЕ" : "dry-run (5)"}`);

  const api = getApi();
  const list = apply ? broken : broken.slice(0, 5);
  const results = [];

  for (let i = 0; i < list.length; i += 1) {
    const row = list[i];
    const item = byOffer.get(row.offerId);
    if (!item) {
      results.push({ offerId: row.offerId, ok: false, error: "нет в исходном отчёте" });
      continue;
    }

    if (!apply) {
      console.log(`  ${row.offerId}: цель ${item.currentPrice}, сейчас ${row.live}, Δ=${row.diff}`);
      continue;
    }

    const match = await findDiscountForTarget(api, item);
    results.push({
      offerId: row.offerId,
      target: item.currentPrice,
      matched: match.price,
      discount: match.discount,
      diff: match.diff,
      ok: match.diff <= TOLERANCE,
    });
    console.log(
      `[${i + 1}/${list.length}] ${row.offerId}: ${match.price} ₽ (цель ${item.currentPrice}), Δ=${match.diff}`,
    );
  }

  if (!apply) {
    console.log("\nDry-run. Добавьте --apply");
    return;
  }

  mkdirSync(resolve(__dirname, "data"), { recursive: true });
  const ok = results.filter((r) => r.ok).length;
  writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), total: results.length, ok, results }, null, 2));
  console.log(`\nГотово: ${ok}/${results.length} в ±${TOLERANCE}₽. Отчёт: ${OUT}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
