#!/usr/bin/env node
/**
 * Точечные правки карточек WB и Ozon.
 *
 * npm run market:scan
 * npm run market:apply
 * npm run market:scan -- --platform ozon
 * npm run market:scan -- --platform wb
 */

import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { OzonApi } from "./lib/ozon-api.mjs";
import { WbApi } from "./lib/wb-api.mjs";
import { loadEnv } from "./lib/load-env.mjs";
import {
  buildOzonWashTempAttribute,
  characteristicValueToString,
  fixCottonCoverMaterialInText,
  fixCoverMaterialValue,
  fixDimension220To215,
  fixWashTemperatureCharacteristic,
  fixWashTemperatureInText,
  isCottonBlanketArticle,
  isCoverMaterialCharacteristicName,
  isItemWidthOrHeightCharacteristicName,
  isWashTemperatureCharacteristicName,
  needsOzonWashTempAttrFix,
  OZON_DESCRIPTION_ATTR_ID,
} from "./lib/marketplace-fixes.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(__dirname, "data");
const PLAN_PATH = resolve(DATA_DIR, "market-fix-plan.json");

loadEnv(ROOT);

function usage() {
  console.log(`
Использование:
  node scripts/fix-market-cards.mjs scan [--platform ozon|wb|all]
  node scripts/fix-market-cards.mjs apply [--platform ozon|wb|all] [--dry-run]

Переменные (.env.local):
  OZON_CLIENT_ID, OZON_API_KEY
  WB_API_TOKEN   — токен с правами «Контент»
`);
}

function parseArgs(argv) {
  const args = [...argv];
  const command = args.shift();
  const flags = {};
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
      args.shift();
    }
  }
  return { command, flags };
}

function getOzonApi() {
  const clientId = process.env.OZON_CLIENT_ID?.trim();
  const apiKey = process.env.OZON_API_KEY?.trim();
  if (!clientId || !apiKey) {
    throw new Error("Нужны OZON_CLIENT_ID и OZON_API_KEY в .env.local");
  }
  return new OzonApi({ clientId, apiKey });
}

function getWbApi() {
  const token = process.env.WB_API_TOKEN?.trim();
  if (!token) {
    throw new Error("Нужен WB_API_TOKEN в .env.local (категория «Контент»)");
  }
  return new WbApi({ token });
}

/**
 * @param {string} label
 * @param {Array<{ field: string; before: string; after: string }>} changes
 */
function pushChange(plan, label, field, before, after) {
  if (before === after) return;
  plan.changes.push({ field, before, after });
  console.log(`  ${label}: [${field}]`);
  console.log(`    − ${before}`);
  console.log(`    + ${after}`);
}

async function scanOzon(api) {
  const listed = await api.listAllProducts();
  const offerIds = listed.map((item) => item.offer_id).filter(Boolean);
  /** @type {Array<any>} */
  const items = [];

  for (let i = 0; i < offerIds.length; i += 100) {
    const chunk = offerIds.slice(i, i + 100);
    const info = await api.getProductInfoList({ offerIds: chunk });
    const attrsResponse = await api.getProductAttributes(chunk);

    const attrsByOffer = new Map(
      (attrsResponse?.result ?? []).map((row) => [row.offer_id, row]),
    );

    for (const product of info?.items ?? []) {
      const attrRow = attrsByOffer.get(product.offer_id);
      const attributes = attrRow?.attributes ?? [];

      let description = "";
      try {
        const desc = await api.getDescription(product.id);
        description = desc?.result?.description ?? "";
      } catch {
        description = "";
      }

      const descAttr = attributes.find((a) => a.id === OZON_DESCRIPTION_ATTR_ID);
      const descAttrText = String(descAttr?.values?.[0]?.value ?? "");

      /** @type {Array<any>} */
      const changes = [];
      const updateAttributes = [];

      const descFix = fixWashTemperatureInText(description);
      if (descFix.changed) {
        changes.push({
          field: "description",
          before: description,
          after: descFix.text,
        });
        updateAttributes.push({
          id: OZON_DESCRIPTION_ATTR_ID,
          complex_id: 0,
          values: [{ value: descFix.text }],
        });
      }

      if (descAttrText && descAttrText !== description) {
        const attrDescFix = fixWashTemperatureInText(descAttrText);
        if (attrDescFix.changed) {
          changes.push({
            field: "description_attr",
            before: descAttrText,
            after: attrDescFix.text,
          });
          const existing = updateAttributes.find((a) => a.id === OZON_DESCRIPTION_ATTR_ID);
          if (existing) {
            existing.values = [{ value: attrDescFix.text }];
          } else {
            updateAttributes.push({
              id: OZON_DESCRIPTION_ATTR_ID,
              complex_id: 0,
              values: [{ value: attrDescFix.text }],
            });
          }
        }
      } else if (!descFix.changed && descAttrText) {
        const attrDescFix = fixWashTemperatureInText(descAttrText);
        if (attrDescFix.changed) {
          changes.push({
            field: "description_attr",
            before: descAttrText,
            after: attrDescFix.text,
          });
          updateAttributes.push({
            id: OZON_DESCRIPTION_ATTR_ID,
            complex_id: 0,
            values: [{ value: attrDescFix.text }],
          });
        }
      }

      if (needsOzonWashTempAttrFix(attributes)) {
        const before = (attributes.find((a) => a.id === 6780)?.values ?? [])
          .map((v) => v.value)
          .join("; ");
        const afterAttr = buildOzonWashTempAttribute();
        changes.push({
          field: "wash_temp_attr",
          before,
          after: afterAttr.values.map((v) => v.value).join("; "),
        });
        updateAttributes.push(afterAttr);
      }

      if (changes.length === 0) continue;

      items.push({
        platform: "ozon",
        offer_id: product.offer_id,
        product_id: product.id,
        name: product.name,
        changes,
        updateAttributes,
      });
    }
  }

  return items;
}

/**
 * @param {WbApi} api
 */
async function getWbCharMetaMap(api, subjectId, cache) {
  if (cache.has(subjectId)) return cache.get(subjectId);
  const response = await api.getSubjectCharacteristics(subjectId);
  const map = new Map();
  for (const row of response?.data ?? []) {
    map.set(row.charcID, { name: row.name, charcType: row.charcType });
  }
  cache.set(subjectId, map);
  return map;
}

/**
 * @param {WbApi} api
 */
async function scanWb(api) {
  const cards = await api.listAllCards();
  const charCache = new Map();
  /** @type {Array<any>} */
  const items = [];

  for (const card of cards) {
    const vendorCode = String(card.vendorCode ?? "");
    const cotton = isCottonBlanketArticle(vendorCode);
    const charMetaMap = await getWbCharMetaMap(api, card.subjectID, charCache);

    /** @type {Array<any>} */
    const changes = [];
    let description = String(card.description ?? "");
    const descTempFix = fixWashTemperatureInText(description);
    if (descTempFix.changed) {
      description = descTempFix.text;
      changes.push({
        field: "description",
        before: card.description,
        after: description,
      });
    }

    if (cotton) {
      const materialFix = fixCottonCoverMaterialInText(description);
      if (materialFix.changed) {
        changes.push({
          field: "description",
          before: description,
          after: materialFix.text,
        });
        description = materialFix.text;
      }
    }

    const characteristics = (card.characteristics ?? []).map((char) => {
      const meta = charMetaMap.get(char.id);
      const name = meta?.name ?? "";
      const before = characteristicValueToString(char.value);
      let value = Array.isArray(char.value) ? [...char.value] : char.value;
      let changed = false;

      if (isWashTemperatureCharacteristicName(name)) {
        const fixed = fixWashTemperatureCharacteristic(before, name);
        if (fixed.changed) {
          value = [fixed.value];
          changed = true;
          changes.push({
            field: `char:${name}`,
            before,
            after: fixed.value,
          });
        }
      }

      if (cotton && isCoverMaterialCharacteristicName(name)) {
        const fixed = fixCoverMaterialValue(before, name);
        if (fixed.changed) {
          value = [fixed.value];
          changed = true;
          changes.push({
            field: `char:${name}`,
            before,
            after: fixed.value,
          });
        }
      }

      if (cotton && isItemWidthOrHeightCharacteristicName(name)) {
        const fixed = fixDimension220To215(char.value);
        if (fixed.changed) {
          value = fixed.value;
          changed = true;
          changes.push({
            field: `char:${name}`,
            before,
            after: String(fixed.value),
          });
        }
      }

      return changed ? { id: char.id, value } : { id: char.id, value: char.value };
    });

    if (changes.length === 0) continue;

    items.push({
      platform: "wb",
      nmID: card.nmID,
      vendorCode,
      title: card.title,
      cotton,
      changes,
      updateCard: {
        nmID: card.nmID,
        vendorCode: card.vendorCode,
        brand: card.brand,
        title: card.title,
        description,
        dimensions: card.dimensions,
        characteristics: characteristics.map((char) => ({
          id: char.id,
          value: char.value,
        })),
        sizes: (card.sizes ?? []).map((size) => ({
          chrtID: size.chrtID,
          techSize: size.techSize,
          wbSize: size.wbSize,
          skus: size.skus,
        })),
      },
    });
  }

  return items;
}

async function applyOzon(api, items, dryRun) {
  let applied = 0;
  for (const item of items) {
    console.log(`\nOzon ${item.offer_id} (${item.name ?? ""})`);
    for (const change of item.changes) {
      console.log(`  [${change.field}]`);
      console.log(`    − ${String(change.before).slice(0, 160)}`);
      console.log(`    + ${String(change.after).slice(0, 160)}`);
    }

    if (dryRun) continue;

    const response = await api.updateAttributes([
      {
        offer_id: item.offer_id,
        attributes: item.updateAttributes,
      },
    ]);
    const taskId = response?.task_id;
    console.log(`  → task_id ${taskId}`);
    applied += 1;
  }
  return applied;
}

async function applyWb(api, items, dryRun) {
  let applied = 0;
  for (const item of items) {
    console.log(`\nWB ${item.vendorCode} nmID ${item.nmID}`);
    for (const change of item.changes) {
      console.log(`  [${change.field}]`);
      console.log(`    − ${String(change.before).slice(0, 160)}`);
      console.log(`    + ${String(change.after).slice(0, 160)}`);
    }

    if (dryRun) continue;

    await api.updateCards([item.updateCard]);
    applied += 1;
  }
  return applied;
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  if (!command) {
    usage();
    process.exit(1);
  }

  const platform = flags.platform ?? "all";
  const dryRun = Boolean(flags["dry-run"]);

  if (command === "scan") {
    /** @type {Array<any>} */
    const plan = [];
    if (platform === "all" || platform === "ozon") {
      const api = getOzonApi();
      plan.push(...(await scanOzon(api)));
    }
    if (platform === "all" || platform === "wb") {
      const api = getWbApi();
      plan.push(...(await scanWb(api)));
    }

    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(
      PLAN_PATH,
      JSON.stringify(
        {
          scanned_at: new Date().toISOString(),
          count: plan.length,
          items: plan,
        },
        null,
        2,
      ),
      "utf8",
    );

    console.log(`\nПлан: ${plan.length} карточек → ${PLAN_PATH}`);
    for (const item of plan) {
      const id =
        item.platform === "ozon"
          ? item.offer_id
          : `${item.vendorCode} (nmID ${item.nmID})`;
      console.log(`- ${item.platform}: ${id} — ${item.changes.length} правок`);
    }
    return;
  }

  if (command === "apply") {
    if (!existsSync(PLAN_PATH)) {
      console.error("Сначала: npm run market:scan");
      process.exit(1);
    }
    const plan = JSON.parse(readFileSync(PLAN_PATH, "utf8"));
    const ozonItems = plan.items.filter((item) => item.platform === "ozon");
    const wbItems = plan.items.filter((item) => item.platform === "wb");

    let applied = 0;
    if ((platform === "all" || platform === "ozon") && ozonItems.length > 0) {
      applied += await applyOzon(getOzonApi(), ozonItems, dryRun);
    }
    if ((platform === "all" || platform === "wb") && wbItems.length > 0) {
      applied += await applyWb(getWbApi(), wbItems, dryRun);
    }

    console.log(
      dryRun
        ? `\nDry-run: ${applied} карточек без отправки`
        : `\nПрименено: ${applied} карточек`,
    );
    return;
  }

  usage();
  process.exit(1);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
