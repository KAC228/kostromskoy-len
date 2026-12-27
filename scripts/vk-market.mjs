#!/usr/bin/env node
/**
 * CLI для массового обновления товаров VK Market.
 *
 * Примеры:
 *   node scripts/vk-market.mjs list
 *   node scripts/vk-market.mjs export
 *   node scripts/vk-market.mjs apply --file scripts/data/vk-updates.json --dry-run
 *   node scripts/vk-market.mjs apply --file scripts/data/vk-updates.json
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { VkApi, VkApiError } from "./lib/vk-api.mjs";
import { loadEnv } from "./lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(__dirname, "data");

loadEnv(ROOT);

function usage() {
  console.log(`
Использование:
  node scripts/vk-market.mjs list [--json]
  node scripts/vk-market.mjs export [--out scripts/data/vk-market-export.json]
  node scripts/vk-market.mjs apply --file <path> [--dry-run]
  node scripts/vk-market.mjs update --item-id <id> [--price <руб>] [--name "..."] [--description "..."]

Переменные окружения (.env.local):
  VK_ACCESS_TOKEN   — ключ доступа пользователя (scope: market, offline)
  VK_GROUP_ID       — ID или короткое имя (например linen44)

  Ключ из «Работа с API» сообщества НЕ подходит — будет ошибка 27.
`);
}

function getConfig() {
  const accessToken = process.env.VK_ACCESS_TOKEN?.trim();
  const group = process.env.VK_GROUP_ID?.trim() || "linen44";

  if (!accessToken) {
    console.error(
      "Ошибка: задайте VK_ACCESS_TOKEN в .env.local (см. docs/VK_MARKET_SYNC.md)",
    );
    process.exit(1);
  }

  return { accessToken, group };
}

function parseArgs(argv) {
  const args = [...argv];
  const command = args.shift();
  const flags = {};
  const positional = [];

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
      positional.push(args.shift());
    }
  }

  return { command, flags, positional };
}

function formatPriceRub(price) {
  if (typeof price === "number") {
    return price.toFixed(2);
  }
  const normalized = String(price).replace(",", ".").trim();
  if (!normalized) {
    throw new Error("Цена не задана");
  }
  const num = Number(normalized);
  if (Number.isNaN(num) || num < 0) {
    throw new Error(`Некорректная цена: ${price}`);
  }
  return num.toFixed(2);
}

function summarizeItem(item) {
  return {
    item_id: item.id,
    sku: item.sku ?? "",
    name: item.title,
    price: item.price?.amount ? Number(item.price.amount) / 100 : null,
    old_price: item.price?.old_amount ? Number(item.price.old_amount) / 100 : null,
    category_id: item.category?.id ?? null,
    availability: item.availability,
    description: item.description ?? "",
  };
}

function buildEditFields(update, existing) {
  const fields = {};

  if (update.name !== undefined) {
    fields.name = update.name;
  }
  if (update.description !== undefined) {
    fields.description = update.description;
  }
  if (update.price !== undefined) {
    fields.price = formatPriceRub(update.price);
  }
  if (update.old_price !== undefined) {
    fields.old_price = formatPriceRub(update.old_price);
  }
  if (update.category_id !== undefined) {
    fields.category_id = update.category_id;
  }
  if (update.sku !== undefined) {
    fields.sku = update.sku;
  }
  if (update.deleted !== undefined) {
    fields.deleted = update.deleted ? 1 : 0;
  }
  if (update.stock_amount !== undefined) {
    fields.stock_amount = update.stock_amount;
  }

  if (Object.keys(fields).length === 0) {
    throw new Error(
      `Нет полей для обновления (item_id=${update.item_id ?? update.sku ?? "?"})`,
    );
  }

  // market.edit требует category_id при некоторых изменениях — подставляем текущий
  if (
    (fields.price !== undefined || fields.name !== undefined) &&
    fields.category_id === undefined &&
    existing?.category_id
  ) {
    fields.category_id = existing.category_id;
  }

  return fields;
}

function indexBySku(items) {
  const map = new Map();
  for (const item of items) {
    const sku = item.sku?.trim();
    if (sku) {
      map.set(sku.toLowerCase(), item);
    }
  }
  return map;
}

function indexById(items) {
  return new Map(items.map((item) => [item.item_id, item]));
}

async function cmdList(api, groupId, flags) {
  const items = (await api.getAllMarketItems(groupId)).map(summarizeItem);

  if (flags.json) {
    console.log(JSON.stringify(items, null, 2));
    return;
  }

  console.log(`Товаров в VK Market: ${items.length}\n`);
  for (const item of items) {
    const price = item.price != null ? `${item.price} ₽` : "—";
    const sku = item.sku ? ` [${item.sku}]` : "";
    console.log(`#${item.item_id}${sku} — ${item.name} — ${price}`);
  }
}

async function cmdExport(api, groupId, flags) {
  const items = (await api.getAllMarketItems(groupId)).map(summarizeItem);
  const outPath = resolve(ROOT, flags.out || "scripts/data/vk-market-export.json");

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        group_id: groupId,
        count: items.length,
        items,
      },
      null,
      2,
    ),
    "utf8",
  );

  console.log(`Экспортировано ${items.length} товаров → ${outPath}`);
}

async function cmdApply(api, groupId, flags) {
  const filePath = resolve(ROOT, flags.file);
  const dryRun = Boolean(flags["dry-run"]);

  const payload = JSON.parse(readFileSync(filePath, "utf8"));
  const updates = Array.isArray(payload) ? payload : payload.updates;

  if (!Array.isArray(updates) || updates.length === 0) {
    throw new Error("Файл обновлений пуст или неверного формата");
  }

  const current = (await api.getAllMarketItems(groupId)).map(summarizeItem);
  const byId = indexById(current);
  const bySku = indexBySku(current);

  let ok = 0;
  let fail = 0;

  console.log(
    dryRun
      ? `DRY RUN: проверка ${updates.length} обновлений`
      : `Применение ${updates.length} обновлений`,
  );

  for (const [index, update] of updates.entries()) {
    let existing = null;
    let itemId = update.item_id;

    if (itemId != null) {
      existing = byId.get(Number(itemId));
    } else if (update.sku) {
      existing = bySku.get(String(update.sku).trim().toLowerCase());
      itemId = existing?.item_id;
    }

    if (!itemId || !existing) {
      fail += 1;
      console.error(
        `  [${index + 1}/${updates.length}] SKIP: товар не найден (${update.item_id ?? update.sku ?? "?"})`,
      );
      continue;
    }

    let fields;
    try {
      fields = buildEditFields(update, existing);
    } catch (error) {
      fail += 1;
      console.error(`  [${index + 1}/${updates.length}] SKIP: ${error.message}`);
      continue;
    }

    const label = `#${itemId} «${existing.name}»`;
    const changes = Object.entries(fields)
      .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
      .join(", ");

    if (dryRun) {
      ok += 1;
      console.log(`  [${index + 1}/${updates.length}] OK (dry): ${label} → ${changes}`);
      continue;
    }

    try {
      await api.editMarketItem(groupId, itemId, fields);
      ok += 1;
      console.log(`  [${index + 1}/${updates.length}] OK: ${label} → ${changes}`);
    } catch (error) {
      fail += 1;
      const message =
        error instanceof VkApiError ? error.message : String(error);
      console.error(`  [${index + 1}/${updates.length}] FAIL: ${label} — ${message}`);
    }
  }

  console.log(`\nГотово: успешно ${ok}, ошибок ${fail}${dryRun ? " (dry-run)" : ""}`);
  if (fail > 0) {
    process.exitCode = 1;
  }
}

async function cmdUpdate(api, groupId, flags) {
  const itemId = Number(flags["item-id"]);
  if (!itemId) {
    throw new Error("Укажите --item-id");
  }

  const current = (await api.getAllMarketItems(groupId)).map(summarizeItem);
  const existing = current.find((item) => item.item_id === itemId);
  if (!existing) {
    throw new Error(`Товар #${itemId} не найден`);
  }

  const update = {
    item_id: itemId,
    price: flags.price,
    name: flags.name,
    description: flags.description,
    old_price: flags["old-price"],
    sku: flags.sku,
  };

  const fields = buildEditFields(update, existing);
  const dryRun = Boolean(flags["dry-run"]);

  if (dryRun) {
    console.log(`DRY RUN: #${itemId} →`, fields);
    return;
  }

  await api.editMarketItem(groupId, itemId, fields);
  console.log(`Обновлён товар #${itemId}`);
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));

  if (!command || command === "help" || flags.help) {
    usage();
    return;
  }

  const { accessToken, group } = getConfig();
  const api = new VkApi({ accessToken });
  const groupId = await api.resolveGroupId(group);

  console.log(`Сообщество: ${group} (id ${groupId})\n`);

  switch (command) {
    case "list":
      await cmdList(api, groupId, flags);
      break;
    case "export":
      await cmdExport(api, groupId, flags);
      break;
    case "apply":
      if (!flags.file) {
        throw new Error("Укажите --file с обновлениями");
      }
      await cmdApply(api, groupId, flags);
      break;
    case "update":
      await cmdUpdate(api, groupId, flags);
      break;
    default:
      usage();
      process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
