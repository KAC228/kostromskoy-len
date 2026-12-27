#!/usr/bin/env node
/**
 * Генерация рекомендаций «сопутствующих товаров» для VK Market.
 * npm run vk:related:build
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const EXPORT_PATH = resolve(__dirname, "data/vk-market-export.json");
const OUT_PATH = resolve(__dirname, "data/vk-related-recommendations.json");

const MAX_RELATED = 10;
const GLOBAL_USAGE_HARD_CAP = 14;

/** Максимум карточек, где один SKU может фигурировать как сопутствующий */
const TYPE_USAGE_CAPS = {
  pillow: 70,
  potholder: 18,
  apron: 16,
  tabletop: 8,
  curtain: 22,
  pelmet: 16,
  towel: 28,
  tablecloth: 14,
  runner: 18,
  napkin: 18,
  pled: 8,
  pled_set: 8,
  bedding_set: 20,
  pillowcase: 20,
  odeyalo: 18,
  food_gift: 50,
  shopper: 24,
};

const FOOD_SUB_CAPS = {
  honey: 50,
  salt: 40,
  tea: 40,
  food_other: 30,
};

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .trim();
}

function extractCollectionName(name) {
  const raw = String(name || "");
  const quoted = raw.match(/[«"]([^»"]+)[»"]/);
  if (quoted) return normalizeCollectionKey(quoted[1]);

  const n = normalize(raw);
  const kpb = n.match(/^кпб\s+(.+?)(?:\s+хлопок)?$/);
  if (kpb) return normalizeCollectionKey(kpb[1].trim());

  const linens = n.match(/^(?:простыни и наволочки|наволочки и простыни)(?:\s+из\s+льна)?\s+(.+)$/);
  if (linens) return normalizeCollectionKey(linens[1].trim());

  return null;
}

function normalizeCollectionKey(key) {
  let k = normalize(key).replace(/\s+/g, " ").trim();
  if (k.endsWith("ы") && k.length > 4) {
    const singular = k.slice(0, -1);
    if (["узор", "краск"].some((s) => singular.startsWith(s))) k = singular;
  }
  return k;
}

function matchesCollection(a, b) {
  const col = extractCollectionName(a);
  if (!col) return false;
  return normalize(b).includes(col);
}

function foodSubcategory(name) {
  const n = normalize(name);
  if (/^мед\s|(?:^|\s)мед[,.\s]|мед\s+[а-яё]|набор ассорти|мед\s*трио|варенье/.test(n)) return "honey";
  if (/соль|солонк|смесь\s*№/.test(n)) return "salt";
  if (/иван-чай|лист лесн|ферментир/.test(n)) return "tea";
  return "food_other";
}

function isSaleItem(item) {
  return /уценен|распродаж/.test(normalize(`${item.name} ${item.description || ""}`));
}

function isKnitted(name) {
  return /вязан/.test(normalize(name));
}

function isLinen(name, desc = "") {
  return /льнян|100% лен|из льна/.test(normalize(`${name} ${desc}`));
}

function isRibbonThemed(text) {
  return /лентами|лентой|ленты/.test(normalize(text));
}

function isKostromaThemed(text) {
  return /костром|достопримечательност|привет из костром|символ.*костром/.test(normalize(text));
}

function isHorseThemed(text) {
  return /лошад|коня|коник|дракон|лошадк|коняшк/.test(normalize(text));
}

function classify(item) {
  const name = normalize(item.name);
  const desc = normalize(item.description);
  const text = `${name} ${desc}`;

  if (
    /^мед\s|^мед,|(?:^|\s)мед[,.\s]|мед\s+[а-я]|варенье|набор ассорти|мед\s*трио/.test(name) ||
    /^мед\s|варенье/.test(desc)
  ) {
    return "food_gift";
  }
  if (/^соль|черная соль|соль\s|солонк|смесь\s*№/.test(name)) return "food_gift";
  if (/иван-чай|лист лесн|ферментир/.test(name)) return "food_gift";

  if (/шоппер/.test(name)) return "shopper";
  if (/прихват|рукавич/.test(name)) return "potholder";
  if (/столешниц/.test(name)) return "tabletop";
  if (/игрушк/.test(name)) return "toy";
  if (/подушк/.test(name) && !/подушк.*игрушк/.test(name)) return "pillow";
  if (/одеял/.test(name)) return "odeyalo";
  if (/(?:^|\s)кпб(?:\s|$)|постельн|комплект постель/.test(name)) return "bedding_set";
  if (/комплект.*плед|плед.*наволоч|покрывало\+|комплект.*покрыв/.test(name)) return "pled_set";
  if (/^плед\s|^плед[«"]|(?:^|\s)плед[,.\s]|пледы\s/.test(name) && !/игрушк/.test(name)) return "pled";
  if (/простыни и наволочки|простын.*наволоч/.test(name)) return "pillowcase";
  if (/наволоч|комплект.*наволоч/.test(name)) return "pillowcase";
  if (/дорожк/.test(name)) return "runner";
  if (/скатерт/.test(name)) return "tablecloth";
  if (/салфет/.test(name)) return "napkin";
  if (/фартук/.test(name)) return "apron";
  if (/полотенц/.test(name)) return "towel";
  if (/подзор/.test(name)) return "pelmet";
  if (/тюль|штор/.test(name)) return "curtain";
  if (/носк|сувенир|сидушк/.test(name)) return "souvenir";
  if (/декоративн/.test(name)) return "decor";

  return "textile_other";
}

function enrichItem(item) {
  const type = classify(item);
  const text = normalize(`${item.name} ${item.description || ""}`);
  return {
    ...item,
    type,
    foodSub: type === "food_gift" ? foodSubcategory(item.name) : null,
    collection: extractCollectionName(item.name),
    isLinenFabric: isLinen(item.name, item.description),
    isCottonKpb: type === "bedding_set" && /хлопок/.test(normalize(item.name)),
    isLinenKpb: type === "bedding_set" && !/хлопок/.test(normalize(item.name)),
    isKostroma: isKostromaThemed(text),
    isHorse: isHorseThemed(text),
    isRibbon: isRibbonThemed(text),
    isKnitted: isKnitted(item.name),
    isDecorNav: /декоративн/.test(normalize(item.name)),
    isSale: isSaleItem(item),
    isTowelSet3: /полотен/.test(text) && /набор полотен|набор из 3|3 шт/.test(text),
    isNovinka: /новинк/.test(text),
  };
}

const TABLE_TYPES = new Set(["tablecloth", "runner", "napkin", "tabletop", "apron"]);
const SLEEP_TYPES = new Set(["odeyalo", "bedding_set", "pillow", "pillowcase", "pled_set"]);
const FOOD_TYPES = new Set(["food_gift"]);

const ODEYALO_WEIGHT_MARKERS =
  /(?:облегченн?|облегч|всесезонн?|демисезонн?|межсезонн?|зимн?|стандартн?|уцененн?)(?:ое|ая|ый|ие|ее|ий)?/gi;

function detectOdeyaloWeight(text) {
  const n = normalize(text);
  if (/облегчен|облегч/.test(n)) return "light";
  if (/всесезон|демисезон|межсезон|зимн|стандарт/.test(n)) return "standard";
  return "neutral";
}

function stripOdeyaloNoise(name) {
  return normalize(name)
    .replace(/одеяло[- ]?покрывало/g, " ")
    .replace(/льнян(?:ое|ая|ый|ые)/g, " ")
    .replace(/хлопков(?:ое|ая|ый|ые)/g, " ")
    .replace(/одеяло/g, " ")
    .replace(ODEYALO_WEIGHT_MARKERS, " ")
    .replace(/[^a-zа-я0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseOdeyaloMeta(name) {
  const raw = String(name || "");
  if (!/одеял/.test(normalize(raw))) return null;
  const weight = detectOdeyaloWeight(raw);
  const quoted = raw.match(/[«"]([^»"]+)[»"]/);
  if (quoted) return { collectionKey: normalizeCollectionKey(quoted[1]), weight };
  return { collectionKey: normalizeCollectionKey(stripOdeyaloNoise(raw)), weight };
}

function isVariantPair(a, b, nameA, nameB) {
  if (a.collectionKey !== b.collectionKey || a.weight === b.weight) return false;
  return (
    (a.weight === "light" && (b.weight === "standard" || b.weight === "neutral")) ||
    (b.weight === "light" && (a.weight === "standard" || a.weight === "neutral")) ||
    (a.weight === "standard" && b.weight === "neutral") ||
    (b.weight === "standard" && a.weight === "neutral")
  );
}

function getOdeyaloVariants(source, pool) {
  const meta = parseOdeyaloMeta(source.name);
  if (!meta) return [];
  return pool.filter((c) => {
    if (c.type !== "odeyalo") return false;
    const o = parseOdeyaloMeta(c.name);
    return o && isVariantPair(meta, o, source.name, c.name);
  });
}

function blocksPair(source, candidate) {
  if (source.item_id === candidate.item_id) return true;

  const s = source.type;
  const c = candidate.type;

  // Еда: только своя подкатегория (мед→мед, соль→соль, чай→чай). Никаких шопперов и текстиля.
  if (s === "food_gift") {
    return c !== "food_gift" || source.foodSub !== candidate.foodSub;
  }

  // Стол ↔ спаль
  if (TABLE_TYPES.has(s) && (SLEEP_TYPES.has(c) || c === "pled")) return true;
  if (SLEEP_TYPES.has(s) && TABLE_TYPES.has(c)) return true;
  if ((s === "bedding_set" || s === "pillowcase" || s === "pillow" || s === "odeyalo") && TABLE_TYPES.has(c)) {
    return true;
  }

  // Плед: максимум 1 стол
  if (s === "pled" && TABLE_TYPES.has(c) && c !== "tablecloth") return true;

  // Полотенца: без спальника и пледов
  if (s === "towel" && (c === "bedding_set" || c === "pillow" || c === "odeyalo" || c === "pillowcase" || c === "pled_set" || c === "pled")) {
    return true;
  }

  // Подушки/постель штучно: без стола
  if ((s === "pillow" || s === "pillowcase") && TABLE_TYPES.has(c)) return true;

  // Салфетки/дорожки/скатерти: без пледов и одеял
  if ((s === "napkin" || s === "runner" || s === "tablecloth") && (c === "pled" || c === "odeyalo" || c === "pled_set")) {
    return true;
  }

  // Фартуки: без спального
  if (s === "apron" && (SLEEP_TYPES.has(c) || c === "pled")) return true;

  return false;
}

const OVERUSED_PENALTY_PATTERNS = [
  /скатерти новогодн/,
  /^плед 100% лен$/,
  /^наволочки и простыни из льна$/,
  /скатерть льняная "полевые маки"/,
  /^прихватки лен вышивка$/,
  /^рукавичка для горячего лен с вышивкой$/,
  /^столешница вязаная/,
  /^фартук с /,
  /^фартуки /,
  /^шторы вязаные льняные$/,
  /^льняные шторы в клеточку$/,
  /^тюль лен$/,
];

function isOverusedSpam(name, source) {
  const n = normalize(name);
  if (source.type === "tablecloth" && /скатерт/.test(n)) return false;
  if (source.type === "pled" && /^плед/.test(n)) return false;
  if (source.type === "potholder" && /прихват|рукавич/.test(n)) return false;
  if (source.type === "apron" && /фартук/.test(n)) return false;
  if (source.type === "tabletop" && /столешниц/.test(n)) return false;
  if (source.type === "curtain" && /штор|тюль/.test(n)) return false;
  if ((source.type === "pillowcase" || source.type === "bedding_set") && /простын|наволоч/.test(n)) {
    return false;
  }
  return OVERUSED_PENALTY_PATTERNS.some((p) => p.test(n));
}

function usageCapFor(candidate) {
  if (candidate.type === "food_gift" && candidate.foodSub) {
    return FOOD_SUB_CAPS[candidate.foodSub] ?? TYPE_USAGE_CAPS.food_gift;
  }
  return TYPE_USAGE_CAPS[candidate.type] ?? GLOBAL_USAGE_HARD_CAP;
}

function topUpRelated(source, picked, pool, usage) {
  if (picked.length >= MAX_RELATED || picked.length >= 8) return;

  const tableInPicked = picked.filter((p) => TABLE_TYPES.has(p.type)).length;
  const pledInPicked = picked.filter((p) => isPledLike(p)).length;
  const maxPled = maxPledSlots(source);

  const allowed = (c) => {
    if (blocksPair(source, c) || c.item_id === source.item_id) return false;
    if (source.type === "pled" && TABLE_TYPES.has(c.type) && tableInPicked >= 1) return false;
    if (SLEEP_TYPES.has(source.type) && TABLE_TYPES.has(c.type)) return false;
    if (TABLE_TYPES.has(source.type) && (SLEEP_TYPES.has(c.type) || isPledLike(c))) {
      return false;
    }
    if (source.type === "towel" && (SLEEP_TYPES.has(c.type) || isPledLike(c))) return false;
    if (source.type === "food_gift" && c.type !== "food_gift") return false;
    if (source.type === "odeyalo" && TABLE_TYPES.has(c.type)) return false;
    if ((source.type === "curtain" || source.type === "pelmet") && TABLE_TYPES.has(c.type)) return false;
    if (source.type === "tablecloth" && (c.type === "pled" || c.type === "odeyalo")) return false;
    if (isPledLike(c) && pledInPicked >= maxPled) return false;
    return true;
  };

  commit(
    picked,
    pickRanked(source, pool, (c) => allowed(c) && c.type === source.type, MAX_RELATED - picked.length, usage, picked),
    usage,
  );
  if (picked.length >= MAX_RELATED) return;

  commit(
    picked,
    pickRanked(source, pool, allowed, MAX_RELATED - picked.length, usage, picked),
    usage,
  );
}

function isUsageBlocked(usage, candidate) {
  const count = usage.get(candidate.item_id) || 0;
  return count >= usageCapFor(candidate);
}

function usagePenalty(usage, itemId, candidate) {
  const count = usage.get(itemId) || 0;
  const cap = candidate ? usageCapFor(candidate) : GLOBAL_USAGE_HARD_CAP;
  if (count >= cap) return 999;
  // Пледы быстро «залипают» в одни и те же SKU — сильнее штрафуем повторы
  if (candidate && (candidate.type === "pled" || candidate.type === "pled_set")) {
    return Math.min(count * 14, 70);
  }
  return Math.min(count * 5, 30);
}

function maxPledSlots(source) {
  if (source.type === "pled" || source.type === "pled_set") return 2;
  if (source.type === "odeyalo" || source.type === "bedding_set" || source.type === "curtain" || source.type === "pelmet") {
    return 1;
  }
  if (SLEEP_TYPES.has(source.type)) return 1;
  return 0;
}

function isPledLike(item) {
  return item.type === "pled" || item.type === "pled_set" || /^плед/.test(normalize(item.name));
}

function trimExcessPleds(source, picked) {
  const max = maxPledSlots(source);
  let pledCount = 0;
  const out = [];
  for (const item of picked) {
    if (isPledLike(item)) {
      if (pledCount >= max) continue;
      pledCount += 1;
    }
    out.push(item);
  }
  return out;
}

function scoreItem(source, candidate, usage) {
  if (blocksPair(source, candidate)) return -1;

  let score = 10;
  if (matchesCollection(source.name, candidate.name)) score += 90;
  if (source.collection && candidate.collection && source.collection === candidate.collection) score += 70;
  if (source.isRibbon && candidate.isRibbon) score += 50;
  if (source.isKostroma && candidate.isKostroma) score += 45;
  if (source.isHorse && candidate.isHorse) score += 45;
  if (source.isLinenFabric && candidate.isLinenFabric) score += 25;
  if (source.isSale && candidate.isSale) score += 30;

  if (!source.isSale && candidate.isSale) score -= 12;
  if (isOverusedSpam(candidate.name, source)) score -= 22;

  score -= usagePenalty(usage, candidate.item_id, candidate);
  return score;
}

function uniqueById(items) {
  const seen = new Set();
  return items.filter((i) => {
    if (seen.has(i.item_id)) return false;
    seen.add(i.item_id);
    return true;
  });
}

function pickRanked(source, pool, pred, limit, usage, picked) {
  const pickedIds = new Set(picked.map((p) => p.item_id));
  const candidates = pool.filter(
    (c) => !pickedIds.has(c.item_id) && pred(c) && !isUsageBlocked(usage, c),
  );
  let ranked = candidates
    .map((c) => ({ c, s: scoreItem(source, c, usage) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s || a.c.item_id - b.c.item_id);

  const out = [];
  const usedCollections = new Set();
  for (const { c } of ranked) {
    if (out.length >= limit) break;
    if (isUsageBlocked(usage, c)) continue;
    const col = c.collection;
    if (col && usedCollections.has(col) && limit > 1) continue;
    out.push(c);
    if (col) usedCollections.add(col);
  }
  if (out.length < limit) {
    for (const { c } of ranked) {
      if (out.length >= limit) break;
      if (isUsageBlocked(usage, c)) continue;
      if (!out.some((x) => x.item_id === c.item_id)) out.push(c);
    }
  }
  if (!out.length && candidates.length) {
    const fallback = [...candidates].sort(
      (a, b) => (usage.get(a.item_id) || 0) - (usage.get(b.item_id) || 0) || a.item_id - b.item_id,
    );
    out.push(fallback[0]);
  }
  return out;
}

function commit(picked, items, usage) {
  for (const item of items) {
    if (picked.length >= MAX_RELATED) return;
    if (picked.some((p) => p.item_id === item.item_id)) continue;
    picked.push(item);
    usage.set(item.item_id, (usage.get(item.item_id) || 0) + 1);
  }
}

function poolWithout(source, all) {
  return all.filter((c) => c.item_id !== source.item_id);
}

// --- Правила по категориям ---

function pickFood(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const sub = source.foodSub;

  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "food_gift" && c.foodSub === sub, MAX_RELATED, usage, picked),
    usage,
  );

  return finalizePick(source, picked, all, usage);
}

function pickShopper(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);

  commit(picked, pickRanked(source, pool, (c) => c.type === "shopper", 1, usage, picked), usage);
  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) => c.isKostroma && (c.type === "potholder" || c.type === "napkin" || c.type === "runner"),
      3,
      usage,
      picked,
    ),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "food_gift" && c.foodSub === "honey", 2, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "food_gift" && c.foodSub === "salt", 2, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "food_gift" && c.foodSub === "tea", 2, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "towel" && c.isKostroma, 2, usage, picked), usage);

  return finalizePick(source, picked, all, usage);
}

function pickTableFamily(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const kostroma = source.isKostroma;

  if (kostroma) {
    commit(picked, pickRanked(source, pool, (c) => c.type === "food_gift" && c.foodSub === "honey", 1, usage, picked), usage);
    commit(picked, pickRanked(source, pool, (c) => c.type === "food_gift" && c.foodSub === "salt", 1, usage, picked), usage);
    commit(picked, pickRanked(source, pool, (c) => c.type === "food_gift" && c.foodSub === "tea", 1, usage, picked), usage);
    commit(picked, pickRanked(source, pool, (c) => c.type === "shopper", 1, usage, picked), usage);
  }

  if (source.isRibbon) {
    commit(
      picked,
      pickRanked(
        source,
        pool,
        (c) =>
          (c.type === "napkin" || c.type === "runner" || c.type === "tablecloth" || c.type === "tabletop") &&
          c.isRibbon,
        3,
        usage,
        picked,
      ),
      usage,
    );
    commit(
      picked,
      pickRanked(source, pool, (c) => c.type === "decor" || (c.type === "pillowcase" && c.isRibbon), 2, usage, picked),
      usage,
    );
  }

  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === source.type && matchesCollection(source.name, c.name), 2, usage, picked),
    usage,
  );
  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) =>
        (c.type === "tablecloth" || c.type === "runner" || c.type === "napkin" ||
          (c.type === "tabletop" && source.type === "tabletop")) &&
        c.type !== source.type,
      3,
      usage,
      picked,
    ),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "apron", 1, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "potholder", 1, usage, picked), usage);
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "towel" && !c.isHorse, 1, usage, picked),
    usage,
  );
  if (source.isRibbon) {
    commit(
      picked,
      pickRanked(source, pool, (c) => c.type === "pillowcase" && c.isDecorNav && c.isRibbon, 1, usage, picked),
      usage,
    );
  }

  return finalizePick(source, picked, all, usage);
}

function pickOnePillow(source, pool, usage, picked) {
  const prefer50 = source.item_id % 2 === 0;
  const primary = prefer50 ? /50х70|50x70/ : /70х70|70x70/;
  const secondary = prefer50 ? /70х70|70x70/ : /50х70|50x70/;
  let items = pickRanked(source, pool, (c) => c.type === "pillow" && primary.test(normalize(c.name)), 1, usage, picked);
  if (!items.length) {
    items = pickRanked(source, pool, (c) => c.type === "pillow" && secondary.test(normalize(c.name)), 1, usage, picked);
  }
  return items;
}

function pickOdeyalo(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const col = source.collection;

  commit(picked, getOdeyaloVariants(source, pool), usage);
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "pillow" && /50х70|50x70/.test(normalize(c.name)), 1, usage, picked),
    usage,
  );
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "pillow" && /70х70|70x70/.test(normalize(c.name)), 1, usage, picked),
    usage,
  );
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "bedding_set" && col && matchesCollection(source.name, c.name), 2, usage, picked),
    usage,
  );
  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) => (c.type === "pled" || c.type === "pled_set") && col && matchesCollection(source.name, c.name),
      1,
      usage,
      picked,
    ),
    usage,
  );
  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) =>
        c.type === "pled" &&
        c.collection &&
        (!col || !matchesCollection(source.name, c.name)) &&
        !/^плед 100% лен$/.test(normalize(c.name)),
      1,
      usage,
      picked,
    ),
    usage,
  );
  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) => c.type === "pillowcase" && col && matchesCollection(source.name, c.name),
      2,
      usage,
      picked,
    ),
    usage,
  );
  if (picked.some((p) => p.type === "bedding_set" && col && matchesCollection(source.name, p.name))) {
    commit(
      picked,
      pickRanked(
        source,
        pool,
        (c) => c.type === "bedding_set" && c.collection && col && c.collection !== col,
        1,
        usage,
        picked,
      ),
      usage,
    );
  }
  if (picked.some((p) => p.type === "pillowcase" && col && matchesCollection(source.name, p.name))) {
    commit(
      picked,
      pickRanked(
        source,
        pool,
        (c) => c.type === "pillowcase" && c.collection && col && c.collection !== col,
        1,
        usage,
        picked,
      ),
      usage,
    );
  }
  commit(picked, pickRanked(source, pool, (c) => c.type === "towel", 2, usage, picked), usage);

  return finalizePick(source, picked, all, usage);
}

function pickPled(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const col = source.collection;

  commit(picked, pickRanked(source, pool, (c) => c.type === "curtain" || c.type === "pelmet", 2, usage, picked), usage);
  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) => c.type === "pled" && c.item_id !== source.item_id && col && c.collection && c.collection !== col,
      1,
      usage,
      picked,
    ),
    usage,
  );
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "pled" && c.item_id !== source.item_id, 1, usage, picked),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "odeyalo", 1, usage, picked), usage);
  commit(picked, pickOnePillow(source, pool, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "pillowcase" && c.isDecorNav, 2, usage, picked), usage);
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "tablecloth" && !/новогодн/.test(normalize(c.name)), 1, usage, picked),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "towel" && !c.isHorse, 1, usage, picked), usage);

  return finalizePick(source, picked, all, usage);
}

function pickPledSet(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const col = source.collection;

  commit(picked, pickOnePillow(source, pool, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "curtain" || c.type === "pelmet", 3, usage, picked), usage);
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "bedding_set", 1, usage, picked),
    usage,
  );
  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) => c.type === "pillowcase" && c.collection && (!col || c.collection !== col),
      2,
      usage,
      picked,
    ),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "pled" || c.type === "pled_set", 1, usage, picked), usage);

  return finalizePick(source, picked, all, usage);
}

function pickSleepTextile(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const col = source.collection;

  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) => (c.type === source.type || c.type === "bedding_set" || c.type === "pillowcase") && matchesCollection(source.name, c.name),
      2,
      usage,
      picked,
    ),
    usage,
  );
  if (source.type !== "pillow") {
    commit(picked, pickOnePillow(source, pool, usage, picked), usage);
  }
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "odeyalo" && col && matchesCollection(source.name, c.name), 2, usage, picked),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "bedding_set" && !matchesCollection(source.name, c.name) && c.collection && col && c.collection !== col, 1, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "pled" || c.type === "pled_set", 1, usage, picked), usage);
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "pillowcase" && c.collection && col && c.collection !== col, 1, usage, picked),
    usage,
  );

  return finalizePick(source, picked, all, usage);
}

function pickKpbCotton(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const col = source.collection;

  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "bedding_set" && c.isCottonKpb && c.item_id !== source.item_id, 3, usage, picked),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "pillowcase" && col && matchesCollection(source.name, c.name), 2, usage, picked), usage);
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "odeyalo" && col && matchesCollection(source.name, c.name), 2, usage, picked),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "pled", 1, usage, picked), usage);

  return finalizePick(source, picked, all, usage);
}

function pickKpbLinen(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const col = source.collection;

  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "pillowcase" && col && matchesCollection(source.name, c.name), 3, usage, picked),
    usage,
  );
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "bedding_set" && c.isLinenKpb && col && matchesCollection(source.name, c.name), 1, usage, picked),
    usage,
  );
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "bedding_set" && c.isLinenKpb && !matchesCollection(source.name, c.name), 1, usage, picked),
    usage,
  );
  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) => c.type === "pillowcase" && c.collection && col && c.collection !== col,
      1,
      usage,
      picked,
    ),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "pled" && col && matchesCollection(source.name, c.name), 1, usage, picked), usage);
  // второй плед не добавляем — иначе у КПБ/новинок одни и те же пледы

  return finalizePick(source, picked, all, usage);
}

function pickCurtain(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);

  commit(
    picked,
    pickRanked(source, pool, (c) => (c.type === "curtain" || c.type === "pelmet") && c.item_id !== source.item_id, 3, usage, picked),
    usage,
  );
  if (source.isKnitted) {
    commit(picked, pickRanked(source, pool, (c) => c.type === "pled_set" && c.isKnitted, 2, usage, picked), usage);
  }
  commit(
    picked,
    pickRanked(
      source,
      pool,
      (c) => c.type === "pled" && !/^плед 100% лен$/.test(normalize(c.name)),
      1,
      usage,
      picked,
    ),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "odeyalo", 1, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "bedding_set", 1, usage, picked), usage);

  return finalizePick(source, picked, all, usage);
}

function pickTowel(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const horse = source.isHorse;

  if (source.isTowelSet3) {
    commit(picked, pickRanked(source, pool, (c) => c.type === "towel" && c.isTowelSet3, 4, usage, picked), usage);
  }
  commit(
    picked,
    pickRanked(source, pool, (c) => c.type === "towel" && (horse ? c.isHorse : !c.isHorse || c.isLinenFabric), 4, usage, picked),
    usage,
  );
  commit(picked, pickRanked(source, pool, (c) => c.type === "tablecloth", 1, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "runner", 1, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "napkin", 1, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "potholder", 1, usage, picked), usage);

  return finalizePick(source, picked, all, usage);
}

function pickApron(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);

  commit(picked, pickRanked(source, pool, (c) => c.type === "potholder", 3, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "apron" && c.item_id !== source.item_id, 2, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "tablecloth" || c.type === "runner" || c.type === "napkin", 3, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.type === "towel", 2, usage, picked), usage);

  return finalizePick(source, picked, all, usage);
}

function pickPotholder(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);

  if (source.isKostroma) {
    commit(picked, pickRanked(source, pool, (c) => c.type === "food_gift" && c.foodSub === "salt", 1, usage, picked), usage);
    commit(picked, pickRanked(source, pool, (c) => c.type === "food_gift" && c.foodSub === "tea", 1, usage, picked), usage);
    commit(picked, pickRanked(source, pool, (c) => c.type === "shopper", 1, usage, picked), usage);
    commit(picked, pickRanked(source, pool, (c) => c.type === "potholder" && c.isKostroma, 2, usage, picked), usage);
  } else if (source.isHorse) {
    commit(picked, pickRanked(source, pool, (c) => c.type === "towel" && c.isHorse, 5, usage, picked), usage);
  } else {
    commit(picked, pickRanked(source, pool, (c) => c.type === "tablecloth", 2, usage, picked), usage);
    commit(picked, pickRanked(source, pool, (c) => c.type === "apron", 2, usage, picked), usage);
    commit(picked, pickRanked(source, pool, (c) => c.type === "towel", 2, usage, picked), usage);
    commit(picked, pickRanked(source, pool, (c) => c.type === "potholder", 2, usage, picked), usage);
  }

  return finalizePick(source, picked, all, usage);
}

function pickRelated(source, all, usage) {
  switch (source.type) {
    case "food_gift":
      return pickFood(source, all, usage);
    case "napkin":
    case "runner":
    case "tablecloth":
    case "tabletop":
      return pickTableFamily(source, all, usage);
    case "odeyalo":
      return pickOdeyalo(source, all, usage);
    case "pled":
      return pickPled(source, all, usage);
    case "pled_set":
      return pickPledSet(source, all, usage);
    case "pillow":
    case "pillowcase":
      return pickSleepTextile(source, all, usage);
    case "bedding_set":
      return source.isCottonKpb ? pickKpbCotton(source, all, usage) : pickKpbLinen(source, all, usage);
    case "curtain":
    case "pelmet":
      return pickCurtain(source, all, usage);
    case "towel":
      return pickTowel(source, all, usage);
    case "apron":
      return pickApron(source, all, usage);
    case "potholder":
      return pickPotholder(source, all, usage);
    case "shopper":
      return pickShopper(source, all, usage);
    default:
      return pickGeneric(source, all, usage);
  }
}

function pickGeneric(source, all, usage) {
  const picked = [];
  const pool = poolWithout(source, all);
  const n = normalize(source.name);

  if (/плед|покрыв/.test(n)) return pickPled(source, all, usage);
  if (/полотенц/.test(n)) return pickTowel(source, all, usage);
  if (/скатерт|салфет|дорожк|столешниц|фартук|прихват|рукавич/.test(n)) {
    return pickTableFamily(source, all, usage);
  }

  commit(picked, pickRanked(source, pool, (c) => c.type === source.type && c.item_id !== source.item_id, 3, usage, picked), usage);
  commit(picked, pickRanked(source, pool, (c) => c.isLinenFabric === source.isLinenFabric, 3, usage, picked), usage);
  return finalizePick(source, picked, all, usage);
}

function finalizePick(source, picked, all, usage) {
  const trimmed = trimExcessPleds(source, picked);
  // Если выкинули пледы — освобождаем слоты под другие типы
  while (picked.length > trimmed.length) picked.pop();
  for (let i = 0; i < trimmed.length; i++) picked[i] = trimmed[i];
  picked.length = trimmed.length;

  const pool = poolWithout(source, all);
  topUpRelated(source, picked, pool, usage);
  return trimExcessPleds(source, picked).slice(0, MAX_RELATED);
}

function buildRecommendations(items) {
  const enriched = items.map(enrichItem);
  const TYPE_BUILD_ORDER = {
    food_gift: 0,
    shopper: 1,
    odeyalo: 2,
    bedding_set: 3,
    pillowcase: 4,
    pillow: 5,
    pled: 6,
    pled_set: 7,
    curtain: 8,
    pelmet: 9,
    tablecloth: 10,
    runner: 11,
    napkin: 12,
    tabletop: 13,
    apron: 14,
    potholder: 15,
    decor: 16,
    towel: 17,
    toy: 18,
    souvenir: 19,
    textile_other: 20,
  };
  enriched.sort(
    (a, b) =>
      // Новинки раньше — чтобы не получать один и тот же «хвост» из пледов
      Number(b.isNovinka) - Number(a.isNovinka) ||
      (TYPE_BUILD_ORDER[a.type] ?? 15) - (TYPE_BUILD_ORDER[b.type] ?? 15) ||
      ((a.item_id * 7919) % 997) - ((b.item_id * 7919) % 997),
  );
  const usage = new Map();
  const results = [];

  for (const source of enriched) {
    const picked = pickRelated(source, enriched, usage);
    const meta = source.type === "odeyalo" ? parseOdeyaloMeta(source.name) : null;

    results.push({
      item_id: source.item_id,
      name: source.name,
      type: source.type,
      collection: meta?.collectionKey ?? source.collection,
      weight: meta?.weight ?? null,
      related_item_ids: picked.map((p) => p.item_id),
      related_names: picked.map((p) => p.name),
    });
  }

  return results;
}

function validate(recommendations, enriched) {
  const byId = new Map(enriched.map((i) => [i.item_id, i]));
  const bad = [];
  const foodBad = [];
  const overused = new Map();

  for (const r of recommendations) {
    const src = byId.get(r.item_id);
    for (const id of r.related_item_ids) {
      overused.set(id, (overused.get(id) || 0) + 1);
      const rel = byId.get(id);
      if (!rel) continue;
      if (src?.type === "food_gift" && (rel.type !== "food_gift" || rel.foodSub !== src.foodSub)) {
        foodBad.push(`${r.name} → ${rel.name}`);
      }
      if (
        src?.isRibbon &&
        TABLE_TYPES.has(src.type) &&
        rel.type === "pillowcase" &&
        rel.isDecorNav &&
        rel.isRibbon
      ) {
        continue;
      }
      if (blocksPair(src, rel)) {
        bad.push(`${r.name} → ${rel.name}`);
      }
    }
  }

  const topOver = [...overused.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  const overCap = topOver.filter(([id, n]) => {
    const rel = byId.get(Number(id));
    const cap = rel ? usageCapFor(rel) : GLOBAL_USAGE_HARD_CAP;
    return n > cap;
  });
  return { bad, foodBad, topOver, overCap };
}

const exportData = JSON.parse(readFileSync(EXPORT_PATH, "utf8"));
const enriched = exportData.items.map(enrichItem);
const recommendations = buildRecommendations(exportData.items);
const { bad, foodBad, topOver, overCap } = validate(recommendations, enriched);

mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(
  OUT_PATH,
  JSON.stringify(
    {
      generated_at: new Date().toISOString(),
      group_id: exportData.group_id,
      count: recommendations.length,
      max_related: MAX_RELATED,
      items: recommendations,
    },
    null,
    2,
  ),
  "utf8",
);

console.log(`Сохранено ${recommendations.length} карточек → ${OUT_PATH}`);
console.log("Нарушения:", bad.length ? bad.slice(0, 10).join("\n") : "нет");
console.log("Еда с не-едой:", foodBad.length ? foodBad.slice(0, 10).join("\n") : "нет");
console.log("Частые в сопутствующих (топ-12):", topOver.map(([id, n]) => `${n}× ${enriched.find((e) => e.item_id === id)?.name?.slice(0, 40)}`).join(" | "));
console.log("Выше лимита использования:", overCap.length ? overCap.map(([id, n]) => `${n}× ${enriched.find((e) => e.item_id === id)?.name?.slice(0, 40)}`).join(" | ") : "нет");

const show = (id) => {
  const r = recommendations.find((x) => x.item_id === id);
  if (!r) return;
  console.log(`\n${r.name} (${r.related_item_ids.length}):`);
  console.log(r.related_names.map((n, i) => `  ${i + 1}. ${n}`).join("\n") || "  (пусто)");
};

const empty = recommendations.filter((r) => !r.related_item_ids.length);
console.log(`Пустых карточек: ${empty.length}, среднее сопутствующих: ${(recommendations.reduce((s, r) => s + r.related_item_ids.length, 0) / recommendations.length).toFixed(1)}`);

[13074291, 13081032, 13074298, 12971786, 12573059, 11543836, 9858355, 8969465, 12155694].forEach(show);
