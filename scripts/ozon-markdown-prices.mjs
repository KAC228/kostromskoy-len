#!/usr/bin/env node
/**
 * Снижение цен уценённых товаров Ozon на заданный процент.
 *
 * Уценка: артикул с «/у» или «/У» в offer_id.
 * Ozon не даёт менять price напрямую — только discount через /v1/product/update/discount.
 *
 * npm run ozon:markdown:prices           — dry-run (−5%)
 * npm run ozon:markdown:prices -- --apply
 * npm run ozon:markdown:prices -- --percent 5 --apply
 *
 * .env.local: OZON_CLIENT_ID, OZON_WRITE_API_KEY (или OZON_API_KEY)
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { OzonApi } from "./lib/ozon-api.mjs";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(__dirname, "data");
const REPORT_PATH = resolve(DATA_DIR, "ozon-markdown-prices-report.json");

const DEFAULT_PERCENT = 5;
const MIN_DISCOUNT = 3;
const MAX_DISCOUNT = 99;

loadEnv(ROOT);

function usage() {
  console.log(`
Снижение цен уценённых товаров Ozon.

  node scripts/ozon-markdown-prices.mjs [--percent 5] [--apply] [--limit N]

  --percent N   на сколько % снизить текущую цену (по умолчанию 5)
  --apply       применить (без флага — только просмотр)
  --limit N     обработать не более N товаров

.env.local:
  OZON_CLIENT_ID
  OZON_WRITE_API_KEY   ключ с правом изменения цен/скидок
  OZON_API_KEY         fallback
`);
}

function parseArgs(argv) {
  const flags = { apply: false, percent: DEFAULT_PERCENT, limit: Infinity };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--apply") {
      flags.apply = true;
    } else if (arg === "--percent") {
      flags.percent = Number(argv[++i]);
    } else if (arg === "--limit") {
      flags.limit = Number(argv[++i]);
    } else if (arg === "--help" || arg === "-h") {
      flags.help = true;
    }
  }
  return flags;
}

function getApi() {
  const clientId = process.env.OZON_CLIENT_ID?.trim();
  const apiKey =
    process.env.OZON_WRITE_API_KEY?.trim() || process.env.OZON_API_KEY?.trim();
  if (!clientId || !apiKey) {
    throw new Error("Нужны OZON_CLIENT_ID и OZON_WRITE_API_KEY (или OZON_API_KEY)");
  }
  return new OzonApi({ clientId, apiKey });
}

function isMarkdownOfferId(offerId) {
  return /\/[уУ]/.test(String(offerId ?? ""));
}

function calcDiscountFromPrice(oldPrice, targetPrice) {
  if (!oldPrice || oldPrice <= 0) {
    return null;
  }
  const raw = 100 - (targetPrice / oldPrice) * 100;
  return Math.min(MAX_DISCOUNT, Math.max(MIN_DISCOUNT, Math.round(raw)));
}

function calcCurrentDiscount(oldPrice, currentPrice) {
  if (!oldPrice || oldPrice <= 0 || !currentPrice) {
    return null;
  }
  return Math.round(100 - (currentPrice / oldPrice) * 100);
}

function estimatePrice(oldPrice, discount) {
  return Math.round(oldPrice * (1 - discount / 100));
}

async function buildPlan(api, percent, limit) {
  const listed = await api.listAllProducts();
  const markdown = listed.filter((item) => isMarkdownOfferId(item.offer_id)).slice(0, limit);
  const offerIds = markdown.map((item) => item.offer_id);
  const productIdsByOffer = new Map(markdown.map((item) => [item.offer_id, item.product_id]));

  const priceRows = await api.listPricesForOffers(offerIds);
  const factor = 1 - percent / 100;
  const plan = [];
  const skipped = [];

  for (const row of priceRows) {
    const offerId = row.offer_id;
    const productId = row.product_id ?? productIdsByOffer.get(offerId);
    const currentPrice = Number(row.price?.price ?? 0);
    const oldPrice = Number(row.price?.old_price ?? 0);

    if (!productId || !currentPrice || !oldPrice) {
      skipped.push({ offerId, reason: "нет product_id, price или old_price" });
      continue;
    }

    const targetPrice = Math.round(currentPrice * factor);
    const currentDiscount = calcCurrentDiscount(oldPrice, currentPrice);
    const newDiscount = calcDiscountFromPrice(oldPrice, targetPrice);

    if (newDiscount === null) {
      skipped.push({ offerId, reason: "не удалось посчитать скидку" });
      continue;
    }

    if (newDiscount <= currentDiscount) {
      skipped.push({
        offerId,
        reason: `скидка уже ${currentDiscount}% (нужно ${newDiscount}%)`,
      });
      continue;
    }

    plan.push({
      offerId,
      productId,
      currentPrice,
      oldPrice,
      targetPrice,
      currentDiscount,
      newDiscount,
      estimatedNewPrice: estimatePrice(oldPrice, newDiscount),
    });
  }

  return { plan, skipped, totalMarkdown: markdown.length };
}

async function applyPlan(api, plan) {
  const results = [];
  for (const item of plan) {
    try {
      const response = await api.updateProductDiscount({
        productId: item.productId,
        discount: item.newDiscount,
      });
      results.push({
        ...item,
        ok: Boolean(response?.result),
        error: response?.result ? null : "update/discount вернул false",
      });
    } catch (error) {
      results.push({
        ...item,
        ok: false,
        error: error.message || String(error),
      });
    }
  }
  return results;
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help) {
    usage();
    return;
  }

  if (!Number.isFinite(flags.percent) || flags.percent <= 0 || flags.percent >= 100) {
    throw new Error("--percent должен быть от 1 до 99");
  }

  const api = getApi();
  const { plan, skipped, totalMarkdown } = await buildPlan(api, flags.percent, flags.limit);

  console.log(
    `Уценка: ${totalMarkdown} артикулов. К изменению: ${plan.length}, пропуск: ${skipped.length}.`,
  );

  for (const item of plan.slice(0, 20)) {
    console.log(
      `  ${item.offerId}: ${item.currentPrice} → ~${item.estimatedNewPrice} ₽ (скидка ${item.currentDiscount}% → ${item.newDiscount}%)`,
    );
  }
  if (plan.length > 20) {
    console.log(`  … и ещё ${plan.length - 20}`);
  }

  if (skipped.length > 0) {
    console.log("\nПропущены:");
    for (const item of skipped.slice(0, 10)) {
      console.log(`  ${item.offerId}: ${item.reason}`);
    }
    if (skipped.length > 10) {
      console.log(`  … и ещё ${skipped.length - 10}`);
    }
  }

  if (!flags.apply) {
    console.log("\nDry-run. Для применения: npm run ozon:markdown:prices -- --apply");
    return;
  }

  console.log("\nПрименяю скидки…");
  const results = await applyPlan(api, plan);
  const ok = results.filter((item) => item.ok);
  const failed = results.filter((item) => !item.ok);

  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(
    REPORT_PATH,
    JSON.stringify(
      {
        at: new Date().toISOString(),
        percent: flags.percent,
        ok: ok.length,
        failed: failed.length,
        results,
        skipped,
      },
      null,
      2,
    ),
    "utf8",
  );

  console.log(`Готово: ${ok.length} обновлено, ${failed.length} ошибок.`);
  if (failed.length > 0) {
    for (const item of failed.slice(0, 10)) {
      console.log(`  ✗ ${item.offerId}: ${item.error}`);
    }
  }
  console.log(`Отчёт: ${REPORT_PATH}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
