#!/usr/bin/env node
/**
 * Поднять цены WB на заданный % через Prices API.
 *
 * npm run wb:prices:raise              — dry-run (+3%)
 * npm run wb:prices:raise -- --apply
 * npm run wb:prices:raise -- --percent 3 --apply
 *
 * .env.local: WB_PRICES_API_TOKEN (категория «Цены и скидки», без «Только чтение»)
 *            или WB_API_TOKEN с теми же правами
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(__dirname, "data");
const REPORT_PATH = resolve(DATA_DIR, "wb-prices-raise-report.json");
const BASE_URL = "https://discounts-prices-api.wildberries.ru";

const DEFAULT_PERCENT = 3;
const PAGE_SIZE = 1000;

loadEnv(ROOT);

function usage() {
  console.log(`
Поднять цены WB на заданный процент.

  node scripts/wb-prices-raise.mjs [--percent 3] [--apply] [--limit N]

  --percent N   на сколько % поднять (по умолчанию 3)
  --apply       отправить в WB (без флага — только просмотр)
  --limit N     обработать не более N товаров

.env.local:
  WB_PRICES_API_TOKEN   токен «Цены и скидки» (запись)
  WB_API_TOKEN          fallback
`);
}

function parseArgs(argv) {
  const flags = { apply: false, percent: DEFAULT_PERCENT, limit: Infinity };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--apply") flags.apply = true;
    else if (arg === "--percent") flags.percent = Number(argv[++i]);
    else if (arg === "--limit") flags.limit = Number(argv[++i]);
    else if (arg === "--help" || arg === "-h") flags.help = true;
  }
  return flags;
}

function getToken() {
  const token =
    process.env.WB_PRICES_API_TOKEN?.trim() || process.env.WB_API_TOKEN?.trim();
  if (!token) {
    throw new Error("Нужен WB_PRICES_API_TOKEN (категория «Цены и скидки», без read-only)");
  }
  return token;
}

function decodeToken(token) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
  } catch {
    return null;
  }
}

function analyzeToken(token) {
  const payload = decodeToken(token);
  if (!payload) {
    return { ok: false, reason: "не JWT" };
  }
  const s = Number(payload.s ?? 0);
  return {
    ok: !!(s & 8) && !(s & (1 << 30)),
    prices: !!(s & 8),
    readOnly: !!(s & (1 << 30)),
    exp: payload.exp ? new Date(Number(payload.exp) * 1000).toISOString() : undefined,
  };
}

async function wbFetch(token, path, { method = "GET", body } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: token,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    const err = new Error(`WB ${res.status}: ${json?.detail ?? json?.title ?? text.slice(0, 200)}`);
    err.status = res.status;
    err.body = json;
    throw err;
  }
  return json;
}

async function listAllGoods(token) {
  const items = [];
  let offset = 0;
  while (true) {
    const page = await wbFetch(
      token,
      `/api/v2/list/goods/filter?limit=${PAGE_SIZE}&offset=${offset}`,
    );
    const chunk = page?.data?.listGoods ?? [];
    if (chunk.length === 0) break;
    items.push(...chunk);
    if (chunk.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }
  return items;
}

function roundPrice(value) {
  return Math.max(0, Math.round(Number(value)));
}

function buildUploadRows(goods, factor, limit) {
  const rows = [];
  for (const item of goods) {
    if (rows.length >= limit) break;
    const nmID = item.nmID ?? item.nmId;
    const price = Number(item.price ?? item.prices?.[0]?.price ?? 0);
    const discount = Number(item.discount ?? 0);
    if (!nmID || !price) continue;
    rows.push({
      nmID,
      vendorCode: item.vendorCode ?? null,
      priceBefore: price,
      discountBefore: discount,
      price: roundPrice(price * factor),
      discount,
    });
  }
  return rows;
}

async function uploadBatch(token, batch) {
  return wbFetch(token, "/api/v2/upload/task", {
    method: "POST",
    body: {
      data: batch.map(({ nmID, price, discount }) => ({ nmID, price, discount })),
    },
  });
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help) {
    usage();
    return;
  }

  const token = getToken();
  const info = analyzeToken(token);
  if (!info.prices) {
    throw new Error("Токен без категории «Цены и скидки»");
  }
  if (info.readOnly) {
    throw new Error("Токен read-only — нужен токен с правом записи цен");
  }

  const factor = 1 + flags.percent / 100;
  console.log(`WB +${flags.percent}% (x${factor}), режим: ${flags.apply ? "ПРИМЕНЕНИЕ" : "dry-run"}`);

  const goods = await listAllGoods(token);
  console.log(`Товаров с ценами: ${goods.length}`);

  const plan = buildUploadRows(goods, factor, flags.limit);
  console.log(`К обновлению: ${plan.length}`);
  for (const row of plan.slice(0, 5)) {
    console.log(
      `  ${row.vendorCode ?? row.nmID}: ${row.priceBefore} -> ${row.price} (скидка ${row.discountBefore}%)`,
    );
  }
  if (plan.length > 5) console.log(`  ... ещё ${plan.length - 5}`);

  mkdirSync(DATA_DIR, { recursive: true });
  const report = {
    at: new Date().toISOString(),
    percent: flags.percent,
    apply: flags.apply,
    total: plan.length,
    sample: plan.slice(0, 20),
    results: [],
  };

  if (!flags.apply) {
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
    console.log(`Dry-run. Отчёт: ${REPORT_PATH}`);
    console.log("Добавьте --apply для отправки в WB.");
    return;
  }

  const BATCH = 1000;
  for (let i = 0; i < plan.length; i += BATCH) {
    const batch = plan.slice(i, i + BATCH);
    const result = await uploadBatch(token, batch);
    report.results.push({ offset: i, count: batch.length, result });
    console.log(`Загружено ${i + batch.length}/${plan.length}, uploadId: ${result?.data?.id ?? "?"}`);
  }

  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`Готово. Отчёт: ${REPORT_PATH}`);
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
