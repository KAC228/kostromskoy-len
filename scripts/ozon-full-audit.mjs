#!/usr/bin/env node
/**
 * Полный аудит: Ozon уценка vs цены до −5%, WB Excel +3%, точечный фикс.
 *
 * node scripts/ozon-full-audit.mjs           — только аудит
 * node scripts/ozon-full-audit.mjs --fix     — аудит + починка >200₽
 * node scripts/ozon-full-audit.mjs --fix-all — переподобрать все 95 позиций
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { OzonApi } from "./lib/ozon-api.mjs";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const SOURCE_REPORT = resolve(__dirname, "data/ozon-markdown-prices-report.json");
const AUDIT_REPORT = resolve(__dirname, "data/full-audit-report.json");
const SETTLE_MS = 900;
const TOLERANCE_OK = 50;
const TOLERANCE_FIX = 200;

loadEnv(ROOT);

function parseArgs(argv) {
  return {
    fix: argv.includes("--fix") || argv.includes("--fix-all"),
    fixAll: argv.includes("--fix-all"),
  };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getApi() {
  return new OzonApi({
    clientId: process.env.OZON_CLIENT_ID?.trim(),
    apiKey: process.env.OZON_WRITE_API_KEY?.trim() || process.env.OZON_API_KEY?.trim(),
    delayMs: 250,
  });
}

async function fetchAllPrices(api, offerIds) {
  const map = new Map();
  for (let i = 0; i < offerIds.length; i += 1000) {
    const chunk = offerIds.slice(i, i + 1000);
    const page = await api.call("/v5/product/info/prices", {
      filter: { offer_id: chunk, visibility: "ALL" },
      limit: 1000,
    });
    for (const row of page.items ?? []) {
      map.set(row.offer_id, {
        price: Number(row.price?.price ?? 0),
        oldPrice: Number(row.price?.old_price ?? 0),
      });
    }
  }
  return map;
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
    if (diff === 0) break;
    if (price >= target - TOLERANCE_OK && diff <= TOLERANCE_OK) break;
  }

  return { ...best, target };
}

async function auditWbTemplate() {
  const downloads = resolve(homedir(), "Downloads");
  let markdownInWb = [];
  let wbSample = null;

  if (existsSync(downloads)) {
    try {
      const { execSync } = await import("node:child_process");
      const py = `
import json, openpyxl
from pathlib import Path
p = None
for f in Path.home().glob("Downloads/*.xlsx"):
    if "27.06.2026 13.44" in f.name and "миним" not in f.name.lower() and ("цен" in f.name.lower() or "скид" in f.name.lower()):
        p = f
        break
if not p:
    print(json.dumps({"error": "template not found"}))
else:
    wb = openpyxl.load_workbook(p, read_only=True, data_only=True)
    ws = wb.active
    rows = []
    for r in range(2, ws.max_row+1):
        art = ws.cell(r,4).value
        if not art: continue
        s = str(art)
        if "/у" in s.lower() or "/У" in s:
            rows.append(s)
    cur = ws.cell(2,9).value
    new = ws.cell(2,10).value
    print(json.dumps({"file": p.name, "markdown": rows, "sample_row2": {"cur": cur, "new": new}}, ensure_ascii=False))
    wb.close()
`;
      const out = execSync(`python -c ${JSON.stringify(py)}`, { encoding: "utf8" });
      const data = JSON.parse(out.trim());
      markdownInWb = data.markdown ?? [];
      wbSample = data;
    } catch (err) {
      wbSample = { error: String(err.message || err) };
    }
  }

  return {
    wbPricesApiApplied: false,
    wbNote: "WB +3% только в Excel Downloads; live API upload не выполнялся",
    wbTemplateMarkdownCount: markdownInWb.length,
    wbTemplateMarkdownSamples: markdownInWb.slice(0, 5),
    wbSample,
    wbLiveChanged: false,
  };
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  const source = JSON.parse(readFileSync(SOURCE_REPORT, "utf8"));
  const changed = source.results.filter((r) => r.ok);
  const notChanged = source.results.filter((r) => !r.ok);
  const api = getApi();

  console.log("=== Аудит Ozon уценки ===");
  const offerIds = changed.map((r) => r.offerId);
  const live = await fetchAllPrices(api, offerIds);

  const auditRows = changed.map((item) => {
    const now = live.get(item.offerId);
    const livePrice = now?.price ?? 0;
    const diff = livePrice - item.currentPrice;
    const absDiff = Math.abs(diff);
    return {
      offerId: item.offerId,
      productId: item.productId,
      targetPrice: item.currentPrice,
      livePrice,
      diff,
      absDiff,
      status: absDiff <= TOLERANCE_OK ? "ok" : absDiff <= TOLERANCE_FIX ? "warn" : "broken",
    };
  });

  auditRows.sort((a, b) => b.absDiff - a.absDiff);

  const ok = auditRows.filter((r) => r.status === "ok");
  const warn = auditRows.filter((r) => r.status === "warn");
  const broken = auditRows.filter((r) => r.status === "broken");

  console.log(`OK (±${TOLERANCE_OK}₽): ${ok.length}/${auditRows.length}`);
  console.log(`Warn (±${TOLERANCE_FIX}₽): ${warn.length}`);
  console.log(`Broken (>${TOLERANCE_FIX}₽): ${broken.length}`);

  const fixes = [];
  const toFix =
    flags.fixAll ? changed : flags.fix ? broken.map((b) => changed.find((c) => c.offerId === b.offerId)).filter(Boolean) : [];

  if (toFix.length > 0) {
    console.log(`\n=== Фикс ${toFix.length} позиций ===`);
    for (let i = 0; i < toFix.length; i += 1) {
      const item = toFix[i];
      const match = await findDiscountForTarget(api, item);
      fixes.push({
        offerId: item.offerId,
        targetPrice: item.currentPrice,
        matchedPrice: match.price,
        discount: match.discount,
        diff: match.diff,
        ok: match.diff <= TOLERANCE_OK,
      });
      console.log(`[${i + 1}/${toFix.length}] ${item.offerId}: ${match.price} (цель ${item.currentPrice}) Δ=${match.diff}`);
    }

    // re-fetch after fixes
    const live2 = await fetchAllPrices(api, offerIds);
    for (const row of auditRows) {
      const now = live2.get(row.offerId);
      if (now) {
        row.livePriceAfterFix = now.price;
        row.absDiffAfterFix = Math.abs(now.price - row.targetPrice);
        row.statusAfterFix =
          row.absDiffAfterFix <= TOLERANCE_OK
            ? "ok"
            : row.absDiffAfterFix <= TOLERANCE_FIX
              ? "warn"
              : "broken";
      }
    }
  }

  const wb = await auditWbTemplate();

  const priorityCheck = ["Л-2-Одн/у", "Л-2-Лб/у", "Л-22-Пт/у", "Л-15-Н/у"].map((id) => {
    const row = auditRows.find((r) => r.offerId === id);
    return row
      ? {
          offerId: id,
          target: row.targetPrice,
          live: row.livePriceAfterFix ?? row.livePrice,
          diff: row.absDiffAfterFix ?? row.absDiff,
          status: row.statusAfterFix ?? row.status,
        }
      : { offerId: id, note: "не в списке изменённых (возможно не менялся −5%)" };
  });

  const report = {
    at: new Date().toISOString(),
    sourceChangeAt: source.at,
    ozon: {
      changedCount: changed.length,
      notChangedByOriginalScript: notChanged.map((r) => r.offerId),
      toleranceOk: TOLERANCE_OK,
      toleranceFix: TOLERANCE_FIX,
      stats: {
        ok: ok.length,
        warn: warn.length,
        broken: broken.length,
        okAfterFix: auditRows.filter((r) => (r.statusAfterFix ?? r.status) === "ok").length,
        brokenAfterFix: auditRows.filter((r) => (r.statusAfterFix ?? r.status) === "broken").length,
      },
      worst10: auditRows.slice(0, 10).map((r) => ({
        offerId: r.offerId,
        target: r.targetPrice,
        live: r.livePriceAfterFix ?? r.livePrice,
        diff: r.absDiffAfterFix ?? r.absDiff,
        status: r.statusAfterFix ?? r.status,
      })),
      priorityCheck,
      fixesApplied: fixes,
      allRows: auditRows,
    },
    wb,
    notes: [
      "Первый откат (restoredDiscount от old_price) был неверным — Ozon discount ≠ % от old_price",
      "Правильный откат: подбор discount по target currentPrice из ozon-markdown-prices-report.json",
    ],
  };

  mkdirSync(resolve(__dirname, "data"), { recursive: true });
  writeFileSync(AUDIT_REPORT, JSON.stringify(report, null, 2), "utf8");
  console.log(`\nОтчёт: ${AUDIT_REPORT}`);
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
