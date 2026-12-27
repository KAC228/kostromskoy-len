#!/usr/bin/env node
/**
 * Восстановление цен уценки Ozon до currentPrice из отчёта (±100₽).
 * Перебирает discount, повторяет раунды пока все не попадут в допуск.
 *
 * npm run ozon:markdown:restore -- --apply
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { OzonApi } from "./lib/ozon-api.mjs";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const SOURCE = resolve(__dirname, "data/ozon-markdown-prices-report.json");
const OUT = resolve(__dirname, "data/ozon-markdown-restore-report.json");

const TOLERANCE = 100;
const SETTLE_MS = 1100;
const MAX_ROUNDS = 4;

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
    delayMs: 280,
  });
}

async function readPrice(api, offerId) {
  const page = await api.call("/v5/product/info/prices", {
    filter: { offer_id: [offerId], visibility: "ALL" },
    limit: 1,
  });
  return Number(page.items?.[0]?.price?.price ?? 0);
}

async function loadTargets() {
  const source = JSON.parse(readFileSync(SOURCE, "utf8"));
  return source.results.map((row) => ({
    offerId: row.offerId,
    productId: row.productId,
    target: row.currentPrice,
    oldPrice: row.oldPrice,
    hintDiscount: row.newDiscount ?? row.currentDiscount,
  }));
}

async function verifyAll(api, items) {
  const rows = [];
  for (let i = 0; i < items.length; i += 100) {
    const chunk = items.slice(i, i + 100);
    const ids = chunk.map((x) => x.offerId);
    const page = await api.call("/v5/product/info/prices", {
      filter: { offer_id: ids, visibility: "ALL" },
      limit: 1000,
    });
    const liveMap = new Map(
      (page.items ?? []).map((x) => [x.offer_id, Number(x.price?.price ?? 0)]),
    );
    for (const item of chunk) {
      const live = liveMap.get(item.offerId) ?? 0;
      const diff = live - item.target;
      const abs = Math.abs(diff);
      rows.push({
        ...item,
        live,
        diff,
        abs,
        ok: abs <= TOLERANCE,
      });
    }
  }
  return rows;
}

async function measureDiscount(api, item, discount, cache) {
  if (cache.has(discount)) {
    return cache.get(discount);
  }
  await api.updateProductDiscount({ productId: item.productId, discount });
  await sleep(SETTLE_MS);
  const price = await readPrice(api, item.offerId);
  cache.set(discount, price);
  return price;
}

async function findBestDiscount(api, item, { full = false } = {}) {
  const target = item.target;
  const cache = new Map();
  let best = { discount: 3, price: 0, diff: Infinity };

  const step = full ? 1 : 2;
  for (let d = 3; d <= 99; d += step) {
    const price = await measureDiscount(api, item, d, cache);
    const diff = Math.abs(price - target);
    if (diff < best.diff) {
      best = { discount: d, price, diff };
    }
    if (diff <= TOLERANCE) {
      break;
    }
  }

  const from = Math.max(3, best.discount - 4);
  const to = Math.min(99, best.discount + 4);
  for (let d = from; d <= to; d += 1) {
    const price = await measureDiscount(api, item, d, cache);
    const diff = Math.abs(price - target);
    if (diff < best.diff) {
      best = { discount: d, price, diff };
    }
  }

  await api.updateProductDiscount({ productId: item.productId, discount: best.discount });
  await sleep(SETTLE_MS);
  const finalPrice = await readPrice(api, item.offerId);
  const finalDiff = Math.abs(finalPrice - target);

  return {
    offerId: item.offerId,
    target,
    discount: best.discount,
    price: finalPrice,
    diff: finalPrice - target,
    abs: finalDiff,
    ok: finalDiff <= TOLERANCE,
  };
}

async function main() {
  const { apply } = parseArgs(process.argv.slice(2));
  const items = await loadTargets();

  console.log(`Цель: ${items.length} уценённых, допуск ±${TOLERANCE}₽`);
  console.log(`Режим: ${apply ? "ПРИМЕНЕНИЕ" : "dry-run"}`);

  const api = getApi();
  let round = 0;
  const history = [];

  while (round < MAX_ROUNDS) {
    round += 1;
    console.log(`\n=== Раунд ${round}: проверка ===`);
    const checked = await verifyAll(api, items);
    const bad = checked.filter((row) => !row.ok);
    const ok = checked.length - bad.length;
    console.log(`OK: ${ok}/${checked.length}, нужно поправить: ${bad.length}`);

    history.push({
      round,
      ok,
      bad: bad.length,
      worst: bad.sort((a, b) => b.abs - a.abs).slice(0, 5),
    });

    if (bad.length === 0) {
      console.log("Все в допуске.");
      break;
    }

    if (!apply) {
      console.log("Dry-run. Примеры проблем:");
      for (const row of bad.slice(0, 10)) {
        console.log(`  ${row.offerId}: ${row.live} vs ${row.target} (Δ ${row.diff})`);
      }
      break;
    }

    console.log(`=== Раунд ${round}: подбор скидок (${bad.length} шт.) ===`);
    const fullScan = round >= 2;
    for (let i = 0; i < bad.length; i += 1) {
      const row = bad[i];
      try {
        const result = await findBestDiscount(api, row, { full: fullScan });
        console.log(
          `[${i + 1}/${bad.length}] ${result.offerId}: ${result.price} ₽ (цель ${result.target}), d=${result.discount}, Δ=${result.diff}`,
        );
      } catch (error) {
        console.log(`[${i + 1}/${bad.length}] ${row.offerId}: ОШИБКА ${error.message}`);
      }
    }

    await sleep(3000);
  }

  const final = await verifyAll(api, items);
  const finalBad = final.filter((r) => !r.ok);
  final.sort((a, b) => b.abs - a.abs);

  mkdirSync(resolve(__dirname, "data"), { recursive: true });
  writeFileSync(
    OUT,
    JSON.stringify(
      {
        at: new Date().toISOString(),
        tolerance: TOLERANCE,
        rounds: round,
        ok: final.length - finalBad.length,
        bad: finalBad.length,
        history,
        finalBad,
        all: final,
      },
      null,
      2,
    ),
    "utf8",
  );

  console.log(`\nИТОГ: ${final.length - finalBad.length}/${final.length} в ±${TOLERANCE}₽`);
  if (finalBad.length > 0) {
    console.log("Не попали:");
    for (const row of finalBad.slice(0, 20)) {
      console.log(`  ${row.offerId}: ${row.live} vs ${row.target} (Δ ${row.diff})`);
    }
  }
  console.log(`Отчёт: ${OUT}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
