#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./lib/load-env.mjs";
import { OzonApi } from "./lib/ozon-api.mjs";
import { WbMarketplaceApi } from "./lib/wb-marketplace-api.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
loadEnv(ROOT);

const SINCE_ISO = "2026-11-24T00:00:00+03:00";
const SINCE_UTC = new Date(SINCE_ISO).toISOString();
const NOW_UTC = new Date().toISOString();
const SINCE_UNIX = Math.floor(new Date(SINCE_ISO).getTime() / 1000);
const NOW_UNIX = Math.floor(Date.now() / 1000);

async function fetchOzonPostings(ozon, endpoint, scheme) {
  const all = [];
  let cursor = "";
  const limit = 100;
  while (true) {
    const body = {
      dir: "ASC",
      filter: { since: SINCE_UTC, to: NOW_UTC },
      limit,
      with: { analytics_data: true, financial_data: true },
    };
    if (cursor) body.cursor = cursor;
    const res = await ozon.call(endpoint, body);
    const list = res?.result?.postings ?? res?.postings ?? res?.result ?? [];
    if (!Array.isArray(list) || list.length === 0) break;
    all.push(...list);
    const nextCursor = res?.result?.cursor ?? res?.cursor ?? "";
    const hasNext = res?.result?.has_next ?? res?.has_next ?? false;
    if (!hasNext || !nextCursor || nextCursor === cursor) break;
    cursor = nextCursor;
  }
  console.log(`Ozon ${scheme}: получено отправлений — ${all.length}`);
  return all;
}

async function fetchWbFbsOrders(wb) {
  const all = [];
  let next = 0;
  while (true) {
    const res = await wb.call(
      `/api/v3/orders?limit=1000&next=${next}&dateFrom=${SINCE_UNIX}&dateTo=${NOW_UNIX}`,
    );
    const orders = res?.orders ?? [];
    if (orders.length === 0) break;
    all.push(...orders);
    if (!res?.next || res.next === next || orders.length < 1000) break;
    next = res.next;
  }
  console.log(`WB FBS (/api/v3/orders): получено заказов — ${all.length}`);
  return all;
}

async function fetchWbStatOrders(token) {
  const url = `https://statistics-api.wildberries.ru/api/v1/supplier/orders?dateFrom=${encodeURIComponent("2026-11-24T00:00:00")}&flag=0`;
  const res = await fetch(url, {
    headers: { Authorization: token },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`WB Statistics API ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  const list = Array.isArray(data) ? data : [];
  console.log(`WB Statistics (/api/v1/supplier/orders): получено строк — ${list.length}`);
  return list;
}

function csvEscape(val) {
  const s = String(val ?? "");
  if (/[;"\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatMsk(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString("ru-RU", { timeZone: "Europe/Moscow" });
}

async function main() {
  const rows = [];
  const raw = { since: SINCE_ISO, exportedAt: NOW_UTC };

  const ozonClientId = process.env.OZON_CLIENT_ID?.trim();
  const ozonApiKey = process.env.OZON_API_KEY?.trim();
  if (ozonClientId && ozonApiKey) {
    const ozon = new OzonApi({ clientId: ozonClientId, apiKey: ozonApiKey });
    for (const [endpoint, scheme] of [
      ["/v4/posting/fbs/list", "FBS"],
      ["/v3/posting/fbo/list", "FBO"],
    ]) {
      try {
        const postings = await fetchOzonPostings(ozon, endpoint, scheme);
        raw[`ozon_${scheme.toLowerCase()}`] = postings;
        for (const p of postings) {
          const created = formatMsk(p.in_process_at || p.created_at);
          for (const item of p.products ?? []) {
            const qty = Number(item.quantity ?? 1);
            const price = Number(item.price ?? 0);
            rows.push([
              "Ozon",
              scheme,
              p.posting_number ?? "",
              created,
              p.status ?? "",
              item.offer_id ?? "",
              item.name ?? "",
              qty,
              price.toFixed(2),
              (price * qty).toFixed(2),
            ]);
          }
        }
      } catch (err) {
        console.error(`Ошибка Ozon ${scheme}:`, err.message);
      }
    }
  } else {
    console.warn("Ozon ключи не найдены в .env.local");
  }

  const wbToken = process.env.WB_API_TOKEN?.trim();
  if (wbToken) {
    const wb = new WbMarketplaceApi({ token: wbToken });
    try {
      const wbFbs = await fetchWbFbsOrders(wb);
      raw.wb_fbs = wbFbs;
      for (const o of wbFbs) {
        const priceRub = Number(o.convertedPrice ?? o.price ?? 0) / 100;
        rows.push([
          "WB",
          "FBS",
          o.id ?? "",
          formatMsk(o.createdAt),
          o.deliveryType ?? "",
          o.article ?? "",
          "",
          1,
          priceRub.toFixed(2),
          priceRub.toFixed(2),
        ]);
      }
    } catch (err) {
      console.error("Ошибка WB FBS:", err.message);
    }

    try {
      const wbStat = await fetchWbStatOrders(wbToken);
      raw.wb_stat = wbStat;
      for (const o of wbStat) {
        const priceRub = Number(o.priceWithDisc ?? o.finishedPrice ?? o.totalPrice ?? 0);
        rows.push([
          "WB",
          o.warehouseType || "Stat",
          o.srid || o.odid || o.gNumber || "",
          formatMsk(o.date),
          o.isCancel ? "cancelled" : "active",
          o.supplierArticle ?? "",
          o.subject ?? "",
          1,
          priceRub.toFixed(2),
          priceRub.toFixed(2),
        ]);
      }
    } catch (err) {
      console.warn("WB Statistics недоступен:", err.message);
    }
  } else {
    console.warn("WB_API_TOKEN не найден в .env.local");
  }

  const header = [
    "Площадка",
    "Схема",
    "Номер заказа",
    "Дата (МСК)",
    "Статус",
    "Артикул",
    "Товар",
    "Кол-во",
    "Цена, ₽",
    "Сумма, ₽",
  ];

  const csvLines = [
    header.map(csvEscape).join(";"),
    ...rows.map((r) => r.map(csvEscape).join(";")),
  ];

  const csvPath = resolve(ROOT, "orders-2026-11-24.csv");
  const jsonPath = resolve(ROOT, "orders-2026-11-24.json");
  writeFileSync(csvPath, "\uFEFF" + csvLines.join("\r\n"), "utf8");
  writeFileSync(jsonPath, JSON.stringify(raw, null, 2), "utf8");

  console.log(`\nГотово! Всего строк в таблице: ${rows.length}`);
  console.log(`CSV: ${csvPath}`);
  console.log(`JSON: ${jsonPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
