#!/usr/bin/env node
/**
 * Мониторинг новых заказов WB по списку артикулов одеял.
 *
 * npm run wb:orders:watch          — фоновый опрос каждые 3 мин
 * npm run wb:orders:check          — одна проверка
 * npm run wb:orders:bootstrap      — пометить текущие заказы как «уже видели»
 *
 * .env.local: WB_API_TOKEN (категория «Маркетплейс»)
 * Опционально: TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./lib/load-env.mjs";
import { WbMarketplaceApi } from "./lib/wb-marketplace-api.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(__dirname, "data");
const ARTICLES_PATH = resolve(DATA_DIR, "wb-watch-articles.json");
const STATE_PATH = resolve(DATA_DIR, "wb-orders-watch-state.json");

const LOOP_INTERVAL_MS = 3 * 60 * 1000;
const ALERT_SENTINEL = "WB_WATCH_ALERT";

loadEnv(ROOT);

function usage() {
  console.log(`
Мониторинг заказов WB по артикулам одеял.

  node scripts/wb-orders-watch.mjs --check       одна проверка
  node scripts/wb-orders-watch.mjs --bootstrap   не уведомлять о текущих заказах
  node scripts/wb-orders-watch.mjs --loop        опрос каждые 3 мин (Ctrl+C — стоп)
  node scripts/wb-orders-watch.mjs --status      текущие «новые» заказы из списка

.env.local:
  WB_API_TOKEN              токен «Маркетплейс»
  TELEGRAM_BOT_TOKEN        (опционально) бот для push
  TELEGRAM_CHAT_ID          (опционально) chat id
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

function loadWatchArticles() {
  const raw = readFileSync(ARTICLES_PATH, "utf8");
  const list = JSON.parse(raw);
  const set = new Set(
    list.map((item) => String(item).trim()).filter(Boolean),
  );
  return { list, set };
}

function loadState() {
  if (!existsSync(STATE_PATH)) {
    return { seenOrderIds: [], lastCheckAt: null };
  }
  try {
    const data = JSON.parse(readFileSync(STATE_PATH, "utf8"));
    return {
      seenOrderIds: Array.isArray(data.seenOrderIds) ? data.seenOrderIds : [],
      lastCheckAt: data.lastCheckAt ?? null,
    };
  } catch {
    return { seenOrderIds: [], lastCheckAt: null };
  }
}

function saveState(state) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(
    STATE_PATH,
    JSON.stringify(
      {
        seenOrderIds: state.seenOrderIds,
        lastCheckAt: state.lastCheckAt,
      },
      null,
      2,
    ),
    "utf8",
  );
}

function getApi() {
  const token = process.env.WB_API_TOKEN?.trim();
  if (!token) {
    throw new Error("Нужен WB_API_TOKEN в .env.local (категория «Маркетплейс»)");
  }
  return new WbMarketplaceApi({ token });
}

function formatPrice(kopecks) {
  const rub = (kopecks ?? 0) / 100;
  return `${rub.toLocaleString("ru-RU")} ₽`;
}

function formatOrderLine(order) {
  const when = order.createdAt
    ? new Date(order.createdAt).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })
    : "—";
  return `${order.article} · заказ #${order.id} · ${formatPrice(order.finalPrice ?? order.price)} · ${when}`;
}

function isWatched(article, watchSet) {
  return watchSet.has(String(article ?? "").trim());
}

async function fetchNewOrders(api) {
  return api.getNewOrders();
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

/**
 * @param {object} options
 * @param {boolean} [options.bootstrap]
 * @param {boolean} [options.silent]
 */
async function runCheck({ bootstrap = false, silent = false } = {}) {
  const { list, set: watchSet } = loadWatchArticles();
  const state = loadState();
  const seen = new Set(state.seenOrderIds);
  const api = getApi();
  const orders = await fetchNewOrders(api);

  const watchedNow = orders.filter((order) => isWatched(order.article, watchSet));
  const fresh = watchedNow.filter((order) => !seen.has(order.id));

  for (const order of orders) {
    seen.add(order.id);
  }

  state.seenOrderIds = [...seen];
  state.lastCheckAt = new Date().toISOString();
  saveState(state);

  if (bootstrap) {
    if (!silent) {
      console.log(
        `Bootstrap: ${orders.length} текущих заказов помечены как просмотренные (${watchedNow.length} из списка).`,
      );
    }
    return { alerts: [], watchedNow, fresh: [] };
  }

  if (fresh.length === 0) {
    if (!silent) {
      console.log(
        `[${new Date().toLocaleTimeString("ru-RU")}] Новых заказов по списку (${list.length} арт.) нет.`,
      );
    }
    return { alerts: [], watchedNow, fresh: [] };
  }

  const lines = fresh.map(formatOrderLine);
  const message =
    `🛏 Новый заказ WB (из вашего списка):\n` + lines.map((line) => `• ${line}`).join("\n");

  for (const line of lines) {
    console.log(`${ALERT_SENTINEL} ${line}`);
  }
  console.log(message);

  await sendTelegram(
    `<b>Новый заказ WB</b>\n` + lines.map((line) => `• ${escapeHtml(line)}`).join("\n"),
  );

  return { alerts: fresh, watchedNow, fresh };
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function showStatus() {
  const { list, set: watchSet } = loadWatchArticles();
  const api = getApi();
  const orders = await fetchNewOrders(api);
  const watchedNow = orders.filter((order) => isWatched(order.article, watchSet));

  console.log(`Список: ${list.length} артикулов. Новых сборочных заданий WB: ${orders.length}.`);
  if (watchedNow.length === 0) {
    console.log("Сейчас в очереди «новых» нет заказов из вашего списка.");
    return;
  }

  console.log("В очереди «новых» из вашего списка:");
  for (const order of watchedNow) {
    console.log(`  • ${formatOrderLine(order)}`);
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
    console.log(`Мониторинг WB: ${list.length} артикулов, интервал ${LOOP_INTERVAL_MS / 1000} с.`);

    if (!existsSync(STATE_PATH)) {
      console.log("Первый запуск — bootstrap текущих заказов…");
      await runCheck({ bootstrap: true });
    }

    await runCheck({ silent: true });

    setInterval(async () => {
      try {
        await runCheck({ silent: true });
      } catch (error) {
        console.error("Ошибка опроса WB:", error.message);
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
