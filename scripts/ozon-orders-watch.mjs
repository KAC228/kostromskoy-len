#!/usr/bin/env node
/**
 * Мониторинг новых заказов Ozon FBS по списку артикулов одеял.
 *
 * npm run ozon:orders:watch          — фоновый опрос каждые 3 мин
 * npm run ozon:orders:check          — одна проверка
 * npm run ozon:orders:bootstrap      — пометить текущие заказы как «уже видели»
 *
 * .env.local: OZON_CLIENT_ID, OZON_API_KEY
 * Опционально: TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./lib/load-env.mjs";
import { OzonApi } from "./lib/ozon-api.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(__dirname, "data");
const ARTICLES_PATH = resolve(DATA_DIR, "ozon-watch-articles.json");
const STATE_PATH = resolve(DATA_DIR, "ozon-orders-watch-state.json");

const LOOP_INTERVAL_MS = 3 * 60 * 1000;
const ALERT_SENTINEL = "OZON_WATCH_ALERT";
const CUTOFF_LOOKBACK_DAYS = 14;
const CUTOFF_LOOKAHEAD_DAYS = 21;

loadEnv(ROOT);

function usage() {
  console.log(`
Мониторинг заказов Ozon FBS по артикулам одеял.

  node scripts/ozon-orders-watch.mjs --check       одна проверка
  node scripts/ozon-orders-watch.mjs --bootstrap   не уведомлять о текущих заказах
  node scripts/ozon-orders-watch.mjs --loop        опрос каждые 3 мин (Ctrl+C — стоп)
  node scripts/ozon-orders-watch.mjs --status      текущие невыполненные из списка

.env.local:
  OZON_CLIENT_ID, OZON_API_KEY
  TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID   (опционально)
`);
}

function parseArgs(argv) {
  return {
    check: argv.includes("--check"),
    bootstrap: argv.includes("--bootstrap"),
    loop: argv.includes("--loop"),
    status: argv.includes("--status"),
    help: argv.includes("--help") || argv.includes("-h"),
  };
}

function normalizeArticle(value) {
  return String(value ?? "").trim().toUpperCase();
}

function loadWatchArticles() {
  const raw = readFileSync(ARTICLES_PATH, "utf8");
  const list = JSON.parse(raw);
  const unique = [...new Set(list.map((item) => String(item).trim()).filter(Boolean))];
  const set = new Set(unique.map(normalizeArticle));
  return { list: unique, set };
}

function loadState() {
  if (!existsSync(STATE_PATH)) {
    return { seenKeys: [], lastCheckAt: null };
  }
  try {
    const data = JSON.parse(readFileSync(STATE_PATH, "utf8"));
    return {
      seenKeys: Array.isArray(data.seenKeys) ? data.seenKeys : [],
      lastCheckAt: data.lastCheckAt ?? null,
    };
  } catch {
    return { seenKeys: [], lastCheckAt: null };
  }
}

function saveState(state) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(
    STATE_PATH,
    JSON.stringify(
      {
        seenKeys: state.seenKeys,
        lastCheckAt: state.lastCheckAt,
      },
      null,
      2,
    ),
    "utf8",
  );
}

function getApi() {
  const clientId = process.env.OZON_CLIENT_ID?.trim();
  const apiKey = process.env.OZON_API_KEY?.trim();
  if (!clientId || !apiKey) {
    throw new Error("Нужны OZON_CLIENT_ID и OZON_API_KEY в .env.local");
  }
  return new OzonApi({ clientId, apiKey });
}

function cutoffRange() {
  const now = Date.now();
  const from = new Date(now - CUTOFF_LOOKBACK_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const to = new Date(now + CUTOFF_LOOKAHEAD_DAYS * 24 * 60 * 60 * 1000).toISOString();
  return { from, to };
}

/**
 * @param {Array<object>} postings
 * @returns {Array<{ key: string, postingNumber: string, offerId: string, quantity: number, price: string, status: string, createdAt: string }>}
 */
function flattenPostings(postings) {
  const items = [];
  for (const posting of postings) {
    const postingNumber = posting.posting_number ?? posting.postingNumber ?? "";
    const status = posting.status ?? "";
    const createdAt = posting.in_process_at ?? posting.created_at ?? "";
    for (const product of posting.products ?? []) {
      const offerId = String(product.offer_id ?? "").trim();
      if (!offerId || !postingNumber) {
        continue;
      }
      items.push({
        key: `${postingNumber}::${normalizeArticle(offerId)}`,
        postingNumber,
        offerId,
        quantity: product.quantity ?? 1,
        price: product.price ?? "",
        status,
        createdAt,
      });
    }
  }
  return items;
}

function formatPrice(price) {
  const num = Number.parseFloat(String(price).replace(",", "."));
  if (!Number.isFinite(num)) {
    return String(price || "—");
  }
  return `${num.toLocaleString("ru-RU")} ₽`;
}

function formatItemLine(item) {
  const when = item.createdAt
    ? new Date(item.createdAt).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })
    : "—";
  const qty = item.quantity > 1 ? ` ×${item.quantity}` : "";
  return `${item.offerId}${qty} · отправление ${item.postingNumber} · ${formatPrice(item.price)} · ${when}`;
}

function isWatched(offerId, watchSet) {
  return watchSet.has(normalizeArticle(offerId));
}

async function fetchWatchItems(api) {
  const { from, to } = cutoffRange();
  const postings = await api.listUnfulfilledFbsPostings({
    cutoffFrom: from,
    cutoffTo: to,
  });
  return flattenPostings(postings);
}

async function sendTelegram(text) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!botToken || !chatId) {
    return false;
  }

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error("Telegram:", response.status, body);
    return false;
  }
  return true;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * @param {object} options
 * @param {boolean} [options.bootstrap]
 * @param {boolean} [options.silent]
 */
async function runCheck({ bootstrap = false, silent = false } = {}) {
  const { list, set: watchSet } = loadWatchArticles();
  const state = loadState();
  const seen = new Set(state.seenKeys);
  const api = getApi();
  const items = await fetchWatchItems(api);

  const watchedNow = items.filter((item) => isWatched(item.offerId, watchSet));
  const fresh = watchedNow.filter((item) => !seen.has(item.key));

  for (const item of items) {
    seen.add(item.key);
  }

  state.seenKeys = [...seen];
  state.lastCheckAt = new Date().toISOString();
  saveState(state);

  if (bootstrap) {
    if (!silent) {
      console.log(
        `Bootstrap: ${items.length} позиций в невыполненных отправлениях помечены (${watchedNow.length} из списка).`,
      );
    }
    return { alerts: [], watchedNow, fresh: [] };
  }

  if (fresh.length === 0) {
    if (!silent) {
      console.log(
        `[${new Date().toLocaleTimeString("ru-RU")}] Новых заказов Ozon по списку (${list.length} арт.) нет.`,
      );
    }
    return { alerts: [], watchedNow, fresh: [] };
  }

  const lines = fresh.map(formatItemLine);
  const message =
    `🛏 Новый заказ Ozon (из вашего списка):\n` + lines.map((line) => `• ${line}`).join("\n");

  for (const line of lines) {
    console.log(`${ALERT_SENTINEL} ${line}`);
  }
  console.log(message);

  await sendTelegram(
    `<b>Новый заказ Ozon</b>\n` + lines.map((line) => `• ${escapeHtml(line)}`).join("\n"),
  );

  return { alerts: fresh, watchedNow, fresh };
}

async function showStatus() {
  const { list, set: watchSet } = loadWatchArticles();
  const api = getApi();
  const items = await fetchWatchItems(api);
  const watchedNow = items.filter((item) => isWatched(item.offerId, watchSet));

  console.log(
    `Список: ${list.length} артикулов. Позиций в невыполненных FBS-отправлениях: ${items.length}.`,
  );
  if (watchedNow.length === 0) {
    console.log("Сейчас среди невыполненных нет заказов из вашего списка.");
    return;
  }

  console.log("Среди невыполненных из вашего списка:");
  for (const item of watchedNow) {
    console.log(`  • ${formatItemLine(item)}`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || process.argv.length <= 2) {
    usage();
    process.exit(args.help ? 0 : 1);
  }

  if (args.status) {
    await showStatus();
    return;
  }

  if (args.bootstrap) {
    await runCheck({ bootstrap: true });
    return;
  }

  if (args.check) {
    const { fresh } = await runCheck();
    process.exit(fresh.length > 0 ? 2 : 0);
  }

  if (args.loop) {
    const { list } = loadWatchArticles();
    console.log(`Мониторинг Ozon: ${list.length} артикулов, интервал ${LOOP_INTERVAL_MS / 1000} с.`);

    if (!existsSync(STATE_PATH)) {
      console.log("Первый запуск — bootstrap текущих заказов…");
      await runCheck({ bootstrap: true });
    }

    await runCheck({ silent: true });

    setInterval(async () => {
      try {
        await runCheck({ silent: true });
      } catch (error) {
        console.error("Ошибка опроса Ozon:", error.message);
      }
    }, LOOP_INTERVAL_MS);

    return;
  }

  usage();
  process.exit(1);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
