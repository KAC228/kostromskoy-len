/**
 * Правки карточек WB/Ozon — только явно заданные поля.
 */

export const LINEN_SUFFIXES = new Set([
  "Одн",
  "У",
  "АкБ",
  "АкКр",
  "Пт",
  "Фн",
  "Лб",
]);

export const TARGET_COVER_MATERIAL = "хлопок 100% (поплин)";
export const TARGET_COVER_MATERIAL_LABEL = `Материал чехла: ${TARGET_COVER_MATERIAL}`;

export const OZON_WASH_TEMP_ATTR_ID = 6780;
export const OZON_WASH_TEMP_VALUE = "При 40 градусах";
export const OZON_WASH_TEMP_DICT_ID = 81208;
export const OZON_DESCRIPTION_ATTR_ID = 4191;

const WASH_TEMP_PATTERNS = [
  {
    re: /(температур[аы]?\s*стирк[^.!?\n<]{0,40}?)(\d{2})(\s*(?:°\s*[cсCС]|градус(?:ов)?))/gi,
    replace: (_m, prefix, _temp, suffix) => `${prefix}40${suffix}`,
  },
  {
    re: /(рекомендуемая\s+температура\s+стирк[^.!?\n<]{0,20}?[-–—:]?\s*)(\d{2})(\s*градус(?:ов)?)/gi,
    replace: (_m, prefix, _temp, suffix) => `${prefix}40${suffix}`,
  },
  {
    re: /(стирк[аи][^.!?\n<]{0,40}?до\s*)(\d{2})(\s*(?:°\s*[cсCС]|градус(?:ов)?))/gi,
    replace: (_m, prefix, _temp, suffix) => `${prefix}40${suffix}`,
  },
  {
    re: /(стирк[аи][^.!?\n<]{0,40}?при\s*)(\d{2})(\s*(?:°\s*[cсCС]|градус(?:ов)?))/gi,
    replace: (_m, prefix, _temp, suffix) => `${prefix}40${suffix}`,
  },
];

/**
 * @param {string} article
 */
export function isCottonBlanketArticle(article) {
  const normalized = String(article ?? "").trim();
  const parts = normalized.split("-");
  if (parts.length < 3) return false;
  const typ = parts[0];
  if (typ !== "Л" && typ !== "В") return false;
  const suffix = parts[2].split("/")[0];
  return !LINEN_SUFFIXES.has(suffix);
}

/**
 * @param {string} text
 * @returns {{ text: string; changed: boolean; snippets: string[] }}
 */
export function fixWashTemperatureInText(text) {
  let next = text;
  const snippets = [];
  let changed = false;

  for (const { re, replace } of WASH_TEMP_PATTERNS) {
    re.lastIndex = 0;
    next = next.replace(re, (...args) => {
      const full = args[0];
      const temp = args[2];
      if (temp === "40") return full;
      changed = true;
      snippets.push(full);
      return replace(...args);
    });
  }

  return { text: next, changed, snippets };
}

/**
 * @param {string} name
 */
export function isWashTemperatureCharacteristicName(name) {
  const lower = String(name ?? "").toLowerCase();
  return /температур.*стирк|стирк.*температур|режим\s*стирк|рекомендации\s*по\s*стирк/i.test(
    lower,
  );
}

/**
 * @param {string} name
 */
export function isCoverMaterialCharacteristicName(name) {
  const lower = String(name ?? "").toLowerCase();
  return (
    lower.includes("материал чехла") ||
    lower === "материал" ||
    lower.includes("материал покрытия") ||
    lower.includes("состав чехла")
  );
}

/**
 * @param {string} name
 */
export function isItemWidthOrHeightCharacteristicName(name) {
  const lower = String(name ?? "").toLowerCase();
  return lower.includes("ширина предмета") || lower.includes("высота предмета");
}

/**
 * @param {unknown} value
 */
export function characteristicValueToString(value) {
  if (Array.isArray(value)) {
    return value.map((v) => String(v)).join(", ");
  }
  return String(value ?? "");
}

/**
 * @param {unknown} value
 */
export function fixDimension220To215(value) {
  if (typeof value === "number") {
    if (value === 220) {
      return { value: 215, changed: true };
    }
    return { value, changed: false };
  }

  const text = String(value ?? "");
  if (!/\b220\b/.test(text)) {
    return { value, changed: false };
  }

  const nextText = text.replace(/\b220\b/g, "215");
  if (/^\d+$/.test(nextText.trim())) {
    return { value: Number(nextText), changed: true };
  }

  return { value: nextText, changed: nextText !== text };
}

/**
 * @param {string} text
 * @returns {{ text: string; changed: boolean }}
 */
export function fixCottonCoverMaterialInText(text) {
  let next = text;
  let changed = false;

  const labeled = /материал\s+чехла\s*:\s*[^.<\n]+/i;
  const match = next.match(labeled);
  if (match) {
    const before = match[0];
    if (!/хлопок\s*100\s*%.*поплин/i.test(before)) {
      next = next.replace(labeled, TARGET_COVER_MATERIAL_LABEL);
      changed = true;
    }
    return { text: next, changed };
  }

  if (!/хлопок\s*100\s*%.*поплин/i.test(next)) {
    const insertion = `${TARGET_COVER_MATERIAL_LABEL}.`;
    next = next.trimEnd() + (next.endsWith(".") ? " " : ". ") + insertion;
    changed = true;
  }

  return { text: next, changed };
}

/**
 * @param {string} value
 * @param {string} charName
 */
export function fixCoverMaterialValue(value, charName) {
  if (!isCoverMaterialCharacteristicName(charName)) {
    return { value, changed: false };
  }
  const current = value.trim();
  if (/^хлопок\s*100\s*%.*поплин$/i.test(current)) {
    return { value: current, changed: false };
  }
  return {
    value: TARGET_COVER_MATERIAL,
    changed: current.toLowerCase() !== TARGET_COVER_MATERIAL.toLowerCase(),
  };
}

/**
 * @param {string} value
 * @param {string} charName
 */
export function fixWashTemperatureCharacteristic(value, charName) {
  if (!isWashTemperatureCharacteristicName(charName)) {
    return { value, changed: false };
  }

  if (/при\s*40|40\s*градус|40\s*°/i.test(value)) {
    return { value, changed: false };
  }

  if (/деликатн/i.test(value) || /^\d{2}$/.test(value.trim())) {
    return { value: OZON_WASH_TEMP_VALUE, changed: true };
  }

  const textFix = fixWashTemperatureInText(value);
  return { value: textFix.text, changed: textFix.changed };
}

/**
 * @param {Array<{ id: number; values?: Array<{ value?: string; dictionary_value_id?: number }> }>} attributes
 */
export function needsOzonWashTempAttrFix(attributes) {
  const attr = (attributes ?? []).find((a) => a.id === OZON_WASH_TEMP_ATTR_ID);
  if (!attr) return false;
  const values = attr.values ?? [];
  const has40 = values.some((v) => /40/.test(String(v.value ?? "")));
  const hasNon40Care = values.some(
    (v) => /деликатн/i.test(String(v.value ?? "")) && !/40/.test(String(v.value ?? "")),
  );
  return hasNon40Care || (!has40 && values.length > 0);
}

/**
 * @returns {{ id: number; complex_id: number; values: Array<{ dictionary_value_id: number; value: string }> }}
 */
export function buildOzonWashTempAttribute() {
  return {
    id: OZON_WASH_TEMP_ATTR_ID,
    complex_id: 0,
    values: [
      {
        dictionary_value_id: OZON_WASH_TEMP_DICT_ID,
        value: OZON_WASH_TEMP_VALUE,
      },
    ],
  };
}
