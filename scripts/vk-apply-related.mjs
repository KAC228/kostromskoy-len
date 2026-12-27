#!/usr/bin/env node
/**
 * Проставление «сопутствующих товаров» в VK Market через браузер.
 *
 * Перед первым запуском:
 * 1. npm run vk:related:build
 * 2. npm run vk:related:apply -- --login
 *    → войдите в VK в открывшемся окне, затем нажмите Enter в терминале
 * 3. npm run vk:related:apply -- --dry-run --limit 3
 * 4. npm run vk:related:apply
 *
 * Перепроставить уже обработанные (новая логика):
 *   npm run vk:related:apply -- --force --types food_gift,odeyalo
 * Оставшиеся + ошибки:
 *   npm run vk:related:apply -- --retry-failed
 *   npm run vk:related:apply
 */

import { chromium } from "playwright";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const PROFILE_DIR = resolve(__dirname, "data/vk-browser-profile");
const RECOMMENDATIONS_PATH = resolve(__dirname, "data/vk-related-recommendations.json");
const EXPORT_PATH = resolve(__dirname, "data/vk-market-export.json");
const PROGRESS_PATH = resolve(__dirname, "data/vk-related-progress.json");

const GROUP_ID = process.env.VK_GROUP_ID?.replace(/\D/g, "") || "195767844";
const MARKET_BASE = `https://vk.com/market-${GROUP_ID}`;

function parseArgs(argv) {
  const flags = {};
  const positional = [];
  const valueFlags = new Set(["limit", "from", "item", "types", "ids"]);

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }

    const eq = arg.indexOf("=");
    if (eq !== -1) {
      flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      continue;
    }

    const key = arg.slice(2);
    if (valueFlags.has(key) && i + 1 < argv.length && !argv[i + 1].startsWith("--")) {
      flags[key] = argv[++i];
    } else {
      flags[key] = true;
    }
  }

  return { flags, positional };
}

function loadProgress() {
  if (!existsSync(PROGRESS_PATH)) return { done: {}, failed: {} };
  return JSON.parse(readFileSync(PROGRESS_PATH, "utf8"));
}

function pruneProgress(progress) {
  let removed = 0;
  for (const id of Object.keys(progress.failed || {})) {
    if (progress.done?.[id]) {
      delete progress.done[id];
      removed += 1;
    }
  }
  return removed;
}

function saveProgress(progress) {
  mkdirSync(dirname(PROGRESS_PATH), { recursive: true });
  writeFileSync(PROGRESS_PATH, JSON.stringify(progress, null, 2), "utf8");
}

function buildNameIndex(exportItems) {
  const byId = new Map();
  const byName = new Map();
  for (const item of exportItems) {
    byId.set(item.item_id, item.name);
    byName.set(item.name.trim().toLowerCase(), item);
  }
  return { byId, byName };
}

function buildRelatedEntries(item, nameIndex) {
  return item.related_item_ids.map((id, index) => ({
    id,
    name: nameIndex.byId.get(id) || item.related_names[index] || String(id),
  }));
}

async function getRelatedPicker(page, timeout = 20000) {
  const picker = page.locator('[role="dialog"]').filter({ hasText: /выберите до 10 товаров/i }).last();
  await picker.waitFor({ state: "visible", timeout });
  return picker;
}

const SCRIPT_VERSION = "2026-08-10-picker-v19-browse";
const MAX_SCROLL_PER_CANDIDATE = 12;

async function findRelatedOpenButton(editor) {
  const block = editor.locator("*").filter({ hasText: /^сопутствующие товар/i }).first();
  await block.scrollIntoViewIfNeeded().catch(() => {});
  await editor.getByText(/сопутствующие товары/i).first().scrollIntoViewIfNeeded().catch(() => {});

  // VK: рабочая кнопка — обычная «Редактировать»/«Выбрать» (~150px) под списком,
  // иконка 16×16 рядом с заголовком пикер не открывает.
  const handle = await editor.evaluateHandle((root) => {
    const norm = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

    let heading = null;
    for (const el of root.querySelectorAll("h2, h3, span, div, p, legend")) {
      const t = norm(el.textContent).slice(0, 40);
      if (/^сопутствующие товар/.test(t) && norm(el.textContent).length < 50) {
        heading = el;
        break;
      }
    }
    if (!heading) return null;

    let section = heading;
    for (let i = 0; i < 10 && section; i++) {
      section = section.parentElement;
      if (!section) break;
      const text = norm(section.innerText).slice(0, 500);
      if (!text.includes("сопутствующие товар")) continue;

      const buttons = [...section.querySelectorAll("button, [role='button']")].filter((b) => {
        const label = norm(b.innerText || b.getAttribute("aria-label") || "");
        if (!/^(выбрать|редактировать|изменить)$/.test(label)) return false;
        if (b.disabled || b.getAttribute("aria-disabled") === "true") return false;
        const r = b.getBoundingClientRect();
        return r.width >= 12 && r.height >= 12;
      });
      if (!buttons.length) continue;

      // Сначала крупная кнопка, потом иконка
      buttons.sort((a, b) => {
        const ar = a.getBoundingClientRect();
        const br = b.getBoundingClientRect();
        const aBig = ar.width >= 40 ? 0 : 1;
        const bBig = br.width >= 40 ? 0 : 1;
        return aBig - bBig || br.width - ar.width;
      });
      return buttons[0];
    }
    return null;
  });

  const el = handle.asElement();
  if (!el) {
    await handle.dispose().catch(() => {});
    return null;
  }
  return el;
}

async function openRelatedPickerViaDom(page, editor) {
  const clicked = await editor.evaluate((root) => {
    const norm = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

    let heading = null;
    for (const el of root.querySelectorAll("h2, h3, span, div, p, legend")) {
      const t = norm(el.textContent).slice(0, 40);
      if (/^сопутствующие товар/.test(t) && norm(el.textContent).length < 50) {
        heading = el;
        break;
      }
    }
    if (!heading) return false;

    let section = heading;
    for (let i = 0; i < 10 && section; i++) {
      section = section.parentElement;
      if (!section) break;
      const buttons = [...section.querySelectorAll("button, [role='button']")].filter((b) => {
        const label = norm(b.innerText || b.getAttribute("aria-label") || "");
        if (!/^(выбрать|редактировать|изменить)$/.test(label)) return false;
        const r = b.getBoundingClientRect();
        return r.width >= 12 && r.height >= 12;
      });
      if (!buttons.length) continue;
      buttons.sort((a, b) => {
        const ar = a.getBoundingClientRect();
        const br = b.getBoundingClientRect();
        return (ar.width >= 40 ? 0 : 1) - (br.width >= 40 ? 0 : 1) || br.width - ar.width;
      });
      buttons[0].click();
      return true;
    }
    return false;
  });
  if (!clicked) return null;
  await page.waitForTimeout(2200);
  return getRelatedPicker(page, 15000);
}

async function openRelatedPicker(page, editor) {
  await editor.getByText(/сопутствующие товары/i).first().scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(600);

  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const openBtn = await findRelatedOpenButton(editor);
      if (openBtn) {
        await openBtn.evaluate((el) => el.scrollIntoView({ block: "center" })).catch(() => {});
        await page.waitForTimeout(400);
        await openBtn.click({ force: true });
        await page.waitForTimeout(2200);
        const picker = await getRelatedPicker(page, 15000).catch(() => null);
        if (picker) return picker;
      }

      const viaDom = await openRelatedPickerViaDom(page, editor);
      if (viaDom) return viaDom;

      throw new Error("Кнопка «Выбрать» / «Редактировать» для сопутствующих не найдена");
    } catch (error) {
      lastError = error;
      // Не жмём Escape — он закрывает весь редактор товара
      await page.locator(".vkuiPopoutWrapper__overlay").waitFor({ state: "hidden", timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(700);
      await editor.getByText(/сопутствующие товары/i).first().scrollIntoViewIfNeeded().catch(() => {});
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Не открылось окно «Выберите до 10 товаров»");
}

function normalizePickerText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[«»""'']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function relatedNameCandidates(name) {
  const raw = name.trim();
  const candidates = new Set([raw]);
  candidates.add(raw.replace(/[«»]/g, '"'));
  candidates.add(raw.replace(/^["']|["']$/g, ""));

  const quoted = raw.match(/[«"']([^»"']+)[»"']/);
  if (quoted) candidates.add(quoted[1].trim());

  const inner = (quoted?.[1] || raw.replace(/^["']|["']$/g, "")).trim();
  if (inner.length >= 10) candidates.add(inner);

  const n = normalizePickerText(raw);
  const kpb = n.match(/^кпб\s+(.+?)(?:\s+хлопок)?$/);
  if (kpb) candidates.add(kpb[1]);

  const tea = n.match(/иван-чай\s+(.+)/);
  if (tea) candidates.add(tea[1].slice(0, 50));

  const odeyalo = n.match(/одеяло[^"]*["']?([^"']+)["']?/);
  if (odeyalo) candidates.add(odeyalo[1].trim());

  if (/^мед/.test(n)) candidates.add("мед");
  if (/соль/.test(n)) {
    candidates.add("соль");
    const weight = raw.match(/\d+\s*г\b/i);
    if (weight) candidates.add(weight[0]);
    const mix = n.match(/смесь\s*№?\s*(\d+)/);
    if (mix) {
      candidates.add(`смесь №${mix[1]}`);
      candidates.add(`смесь ${mix[1]}`);
    }
    if (/четвергов/.test(n)) candidates.add("четверговая");
    if (/черная соль/.test(n)) candidates.add("черная соль");
    const flavor = n.match(/с\s+([а-яё-]{4,})/);
    if (flavor) candidates.add(flavor[1].slice(0, 24));
  }

  return [...candidates].filter((c) => c.length >= 3);
}

async function getSelectedCount(picker) {
  const text = await picker.innerText();
  const matches = [...text.matchAll(/выбрано\s+(\d+)\s+из\s+10/gi)];
  if (!matches.length) return 0;
  return Number(matches[matches.length - 1][1] || 0);
}

async function uncheckOneSelected(picker, page) {
  const selectedTab = picker.getByRole("tab", { name: /выбранные/i });
  if (await selectedTab.isVisible({ timeout: 800 }).catch(() => false)) {
    await selectedTab.click({ force: true });
    await page.waitForTimeout(300);
  }
  return picker.evaluate((root) => {
    const cb = root.querySelector('[role="checkbox"][aria-checked="true"], input[type="checkbox"]:checked');
    if (cb) {
      cb.click();
      return true;
    }
    const row = [...root.querySelectorAll("div, label, li")].find(
      (el) => el.innerText?.includes("₽") && el.innerText.length < 400 && el.innerText.length > 12,
    );
    if (row) {
      const box = row.querySelector('[role="checkbox"], input[type="checkbox"]');
      (box || row).click();
      return true;
    }
    return false;
  });
}

async function clampSelectedToMax(picker, page, max = 10) {
  for (let i = 0; i < 20; i++) {
    const n = await getSelectedCount(picker);
    if (n <= max) return n;
    const ok = await uncheckOneSelected(picker, page);
    await page.waitForTimeout(300);
    if (!ok) break;
  }
  return getSelectedCount(picker);
}

function isFoodProductName(name) {
  const n = normalizePickerText(name);
  if (/салфет|скатерт|полотен|одеял|плед|подушк|кпб|штор|фартук|прихват|наволоч|ангелок|шоппер|дорожк|простын|тюль/.test(n)) {
    return false;
  }
  // Не использовать \b — в JS граница слова не работает с кириллицей
  return (
    /^мед(\s|,|$)/.test(n) ||
    /^соль(\s|,|$)/.test(n) ||
    /^черная соль/.test(n) ||
    /^иван-?чай/.test(n) ||
    /^лист лесн/.test(n) ||
    /набор ассорти/.test(n) ||
    /варенье/.test(n) ||
    /ферментир/.test(n)
  );
}

function isFoodTargetName(name) {
  return isFoodProductName(name);
}

function namesLookLikeTarget(selectedName, targetName) {
  const s = normalizePickerText(selectedName);
  const t = normalizePickerText(targetName);
  if (!s || !t || s.length < 4) return false;
  if (s.includes(t.slice(0, Math.min(18, t.length))) || t.includes(s.slice(0, Math.min(18, s.length)))) {
    return true;
  }
  // same food subcategory keywords
  if (/^мед/.test(t) && /^мед/.test(s)) return true;
  if (/соль/.test(t) && /соль/.test(s)) return true;
  if (/(иван-?чай|лист лесн|ферментир)/.test(t) && /(иван-?чай|лист лесн|ферментир)/.test(s)) {
    return true;
  }
  return false;
}

async function readSelectedNamesInPicker(picker, page) {
  const selectedTab = picker.getByRole("tab", { name: /выбранные/i });
  if (await selectedTab.isVisible({ timeout: 1500 }).catch(() => false)) {
    await selectedTab.click({ force: true });
    await page.waitForTimeout(450);
  }

  return picker.evaluate((root) => {
    const noise =
      /выбрано|все товары|выбранные|поиск|добавить|отмен|меню действий|старая цена|перенести|закладк|промокод|пополните/i;
    const out = [];
    for (const el of root.querySelectorAll("div, label, li")) {
      const t = el.innerText?.trim();
      if (!t || !t.includes("₽") || t.length > 220 || t.length < 10) continue;
      if (noise.test(t)) continue;
      const line = t
        .split("\n")
        .map((row) => row.trim())
        .find((row) => row.length > 8 && !/^\d[\d\s]*₽$/.test(row) && !noise.test(row));
      if (line && !out.includes(line) && !/^\d[\d\s]*₽$/.test(line)) out.push(line);
    }
    return out.slice(0, 12);
  });
}

async function scrollPicker(picker, page) {
  const scroll = picker.locator(".vkuiCustomScrollView__host").first();
  if (await scroll.count()) {
    await scroll.evaluate((el) => {
      el.scrollTop += 480;
    });
  } else {
    await page.mouse.wheel(0, 480);
  }
}

async function resetPickerSearch(picker, page) {
  const search = picker
    .getByPlaceholder(/поиск/i)
    .or(picker.locator('input[type="search"]'))
    .or(picker.locator('input[placeholder*="оиск" i]'))
    .first();
  if (await search.isVisible({ timeout: 400 }).catch(() => false)) {
    await search.click({ force: true }).catch(() => {});
    await search.fill("");
    await page.waitForTimeout(250);
  }
}

async function searchInPicker(picker, page, query, { longerWait = false } = {}) {
  const search = picker
    .getByPlaceholder(/поиск/i)
    .or(picker.locator('input[type="search"]'))
    .or(picker.locator('input[placeholder*="оиск" i]'))
    .first();
  if (!(await search.isVisible({ timeout: 800 }).catch(() => false))) return false;
  await search.click({ force: true }).catch(() => {});
  await search.fill("");
  await page.waitForTimeout(120);
  const q = query.slice(0, 50);
  await search.fill(q);
  await page.waitForTimeout(longerWait ? 2200 : 1400);
  return true;
}

function searchQueriesForName(name) {
  const queries = new Set();
  const raw = name.trim();
  queries.add(raw.slice(0, 45));

  const quoted = raw.match(/[«"']([^»"']+)[»"']/);
  if (quoted) queries.add(quoted[1].trim());

  const size = raw.match(/\d+\s*[хx×]\s*\d+/i);
  if (size) queries.add(size[0].replace(/\s+/g, ""));

  const n = normalizePickerText(raw);
  const kpb = n.match(/^кпб\s+(.+?)(?:\s+хлопок)?$/);
  if (kpb) queries.add(kpb[1]);

  const tea = n.match(/иван-?чай\s+(.+)/);
  if (tea) {
    queries.add(tea[1].slice(0, 35));
    queries.add("иван-чай");
    queries.add("иван чай");
    const flavor = tea[1].match(/(?:с\s+)?([а-я-]{4,})/);
    if (flavor) queries.add(flavor[1].slice(0, 20));
  }

  if (/^мед/.test(n)) queries.add("мед");
  if (/соль/.test(n)) {
    queries.add("соль");
    queries.add("четверговая");
    queries.add("черная соль");
    const mix = n.match(/смесь\s*№?\s*(\d+)/);
    if (mix) queries.add(`смесь ${mix[1]}`);
  }
  if (/шоппер/.test(n)) {
    queries.add("шоппер");
    queries.add("костром");
  }
  if (/фильтр-пакет/.test(n)) queries.add("фильтр");
  if (/^подушка/i.test(n)) {
    queries.add("подушка");
    queries.add("50х70");
    queries.add("70х70");
  }

  return [...queries].filter((q) => q.length >= 3).slice(0, 6);
}

async function ensureAllProductsTab(picker, page) {
  const allTab = picker.getByRole("tab", { name: /все товары/i });
  if (await allTab.isVisible({ timeout: 800 }).catch(() => false)) {
    await allTab.click({ force: true });
    await page.waitForTimeout(450);
  }
}

async function trySelectFoodRow(picker, name) {
  const n = normalizePickerText(name);
  let mustInclude = null;
  if (/^мед/.test(n) || /набор ассорти|варенье|трио/.test(n)) mustInclude = "мед";
  else if (/соль/.test(n)) mustInclude = "соль";
  else if (/иван-?чай/.test(n)) mustInclude = "иван";
  else if (/лист лесн|ферментир|малин/.test(n)) mustInclude = "малин";
  else return false;

  const needles = [
    name.trim(),
    name.trim().replace(/[–—]/g, "-").slice(0, 40),
    name.trim().split(",")[0].trim(),
  ];
  const mix = n.match(/смесь\s*№?\s*(\d+)/);
  if (mix) needles.push(`смесь №${mix[1]}`, `смесь ${mix[1]}`);
  if (/солонк/.test(n)) needles.push("в солонке");
  if (/мешоч/.test(n) && /500/.test(n)) needles.push("мешочке, 500");
  if (/мешоч/.test(n) && /100/.test(n)) needles.push("мешочке, 100");
  if (/баноч/.test(n)) needles.push("подарочной баночке");
  if (/четвергов/.test(n) && /40/.test(n)) needles.push("четверговая, 40");
  if (/четвергов/.test(n) && /100/.test(n) && !/мешоч/.test(n)) needles.push("пищевая четверговая, 100");
  if (/фильтр/.test(n)) needles.push(name.trim().split("(")[0].trim().slice(0, 40));

  for (const needle of [...new Set(needles)].filter((s) => s && s.length >= 5)) {
    const nameNode = picker.getByText(needle, { exact: false }).first();
    if (!(await nameNode.isVisible({ timeout: 500 }).catch(() => false))) continue;
    const rowText = ((await nameNode.innerText().catch(() => "")) || "").split("\n")[0];
    const rn = normalizePickerText(rowText || needle);
    if (!rn.includes(mustInclude) && !normalizePickerText(needle).includes(mustInclude)) continue;
    if (/салфет|скатерт|полотен|одеял|плед|подушк|кпб|ангелок|шоппер|фартук|прихват/.test(rn)) continue;

    const row = nameNode.locator('xpath=ancestor::*[contains(., "₽") or contains(., "руб")][1]');
    const target = (await row.count()) ? row.first() : nameNode;
    const cb = target.locator('[role="checkbox"], input[type="checkbox"]').first();
    if (await cb.isVisible({ timeout: 250 }).catch(() => false)) {
      await cb.click({ force: true });
    } else {
      await target.click({ force: true });
    }
    return true;
  }

  // DOM: лучшее совпадение среди видимых строк еды
  return picker.evaluate(
    (root, args) => {
      const norm = (s) =>
        String(s || "")
          .toLowerCase()
          .replace(/ё/g, "е")
          .replace(/[«»""'']/g, "")
          .replace(/[–—]/g, "-")
          .replace(/\s+/g, " ")
          .trim();
      const target = norm(args.name);
      const needle = args.mustInclude;
      const textile = /салфет|скатерт|полотен|одеял|плед|подушк|кпб|штор|фартук|прихват|наволоч|ангелок|шоппер/;
      const candidates = [];

      for (const el of root.querySelectorAll("div, span, label, li, p")) {
        const text = (el.innerText || "").trim();
        if (!text || text.length > 280) continue;
        const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
        const first = norm(lines[0] || "");
        if (!first || first.length < 6 || first.length > 140) continue;
        if (!first.includes(needle)) continue;
        if (textile.test(first)) continue;
        if (!text.includes("₽") && !/руб/i.test(text) && lines.length < 2) continue;

        let score = 0;
        if (first === target) score = 1000;
        else if (first.includes(target.slice(0, Math.min(24, target.length)))) score = 750;
        else if (target.includes(first.slice(0, Math.min(20, first.length)))) score = 600;
        else {
          const head = target.split(",")[0];
          if (head.length >= 10 && first.includes(head.slice(0, 18))) score = 500;
          else if (/смесь/.test(target) && /смесь/.test(first)) {
            const tm = target.match(/№?\s*(\d+)/);
            const fm = first.match(/№?\s*(\d+)/);
            score = tm && fm && tm[1] === fm[1] ? 800 : 200;
          } else if (/солонк/.test(target) && /солонк/.test(first)) score = 700;
          else if (/мешоч/.test(target) && /мешоч/.test(first)) {
            const tw = target.match(/(\d+)\s*г/);
            const fw = first.match(/(\d+)\s*г/);
            score = tw && fw && tw[1] === fw[1] ? 750 : 300;
          } else score = 100;
        }
        if (score < 200) continue;

        let row = el;
        for (let i = 0; i < 8 && row; i++) {
          const t = row.innerText || "";
          if (t.includes("₽") || /руб/i.test(t)) break;
          row = row.parentElement;
        }
        if (!row) row = el;
        candidates.push({ el: row, score, len: first.length });
      }

      candidates.sort((a, b) => b.score - a.score || a.len - b.len);
      const seen = new Set();
      for (const { el, score } of candidates) {
        if (score < 200) continue;
        if (seen.has(el)) continue;
        seen.add(el);
        const cb = el.querySelector('[role="checkbox"], input[type="checkbox"]');
        if (cb) {
          cb.click();
          return true;
        }
        el.click();
        return true;
      }
      return false;
    },
    { name, mustInclude },
  );
}

async function trySelectByPlaywright(picker, name) {
  const terms = [...relatedNameCandidates(name)].filter((t) => t.length >= 6).sort((a, b) => b.length - a.length);
  for (const term of terms) {
    const row = picker.locator("div").filter({ hasText: term }).filter({ hasText: /₽/ }).first();
    if (!(await row.isVisible({ timeout: 600 }).catch(() => false))) continue;
    const rowText = ((await row.innerText().catch(() => "")) || "").split("\n")[0];
    if (!namesLookLikeTarget(rowText, name) && !normalizePickerText(rowText).includes(normalizePickerText(term).slice(0, 12))) {
      continue;
    }
    if (/салфет|скатерт|полотен|одеял|плед|подушк|кпб|штор|фартук|прихват|наволоч|ангелок|шоппер/i.test(rowText)) {
      continue;
    }
    const cb = row.locator('[role="checkbox"], input[type="checkbox"]').first();
    if (await cb.isVisible({ timeout: 300 }).catch(() => false)) {
      await cb.click({ force: true });
    } else {
      await row.click({ force: true });
    }
    return true;
  }
  return false;
}

async function trySelectByDom(picker, name) {
  // Сначала длинные кандидаты — меньше ложных кликов
  const candidates = [...relatedNameCandidates(name)].sort((a, b) => b.length - a.length);
  for (const cand of candidates) {
    if (cand.length < 6) continue;
    const ok = await picker.evaluate((root, candidate) => {
      const norm = (s) =>
        String(s || "")
          .toLowerCase()
          .replace(/ё/g, "е")
          .replace(/[«»""'']/g, "")
          .replace(/\s+/g, " ")
          .trim();
      const target = norm(candidate);
      if (!target || target.length < 6) return false;

      const matches = [];
      for (const el of root.querySelectorAll("div, label, li, button")) {
        const text = el.innerText?.trim();
        if (!text || !text.includes("₽") || text.length > 420) continue;
        const n = norm(text);
        const firstLine = norm(text.split("\n")[0] || "");
        if (/салфет|скатерт|полотен|одеял|плед|подушк|кпб|штор|фартук|прихват|наволоч|ангелок|шоппер/.test(firstLine)) {
          continue;
        }
        const ok =
          firstLine === target ||
          firstLine.includes(target) ||
          n.includes(target) ||
          (target.length >= 12 && target.includes(firstLine.slice(0, Math.min(24, firstLine.length))));
        if (!ok) continue;
        matches.push({ el, len: firstLine.length || text.length });
      }

      matches.sort((a, b) => a.len - b.len);
      for (const { el } of matches.slice(0, 5)) {
        const cb = el.querySelector('[role="checkbox"], input[type="checkbox"]');
        const clickTarget = cb || el.closest('[role="button"]') || el;
        clickTarget.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        if (cb) cb.click();
        else clickTarget.click();
        return true;
      }
      return false;
    }, cand);
    if (ok) return true;
  }
  return false;
}

async function browsePickerForProduct(picker, page, name) {
  const before = await getSelectedCount(picker);
  await ensureAllProductsTab(picker, page);
  await resetPickerSearch(picker, page);

  const scroll = picker.locator(".vkuiCustomScrollView__host").first();
  if (await scroll.count()) {
    await scroll.evaluate((el) => {
      el.scrollTop = 0;
    });
    await page.waitForTimeout(150);
  }

  for (let i = 0; i < 40; i++) {
    if (await trySelectByPlaywright(picker, name)) {
      await page.waitForTimeout(350);
      if ((await getSelectedCount(picker)) > before) return true;
    }
    if (await trySelectByDom(picker, name)) {
      await page.waitForTimeout(350);
      if ((await getSelectedCount(picker)) > before) return true;
    }
    await scrollPicker(picker, page);
    await page.waitForTimeout(160);
  }
  return false;
}

async function selectProductInPicker(picker, page, name, { foodOnly = false } = {}) {
  const before = await getSelectedCount(picker);
  await ensureAllProductsTab(picker, page);
  await resetPickerSearch(picker, page);

  const scroll = picker.locator(".vkuiCustomScrollView__host").first();
  if (await scroll.count()) {
    await scroll.evaluate((el) => {
      el.scrollTop = 0;
    });
    await page.waitForTimeout(150);
  }

  const preferExact = relatedNameCandidates(name).filter((c) => c.length >= 8);
  let queries = [...new Set([...preferExact, ...searchQueriesForName(name)])].slice(0, 8);
  // Для еды — сначала короткий ключ категории (так VK стабильнее отдаёт выдачу)
  if (foodOnly) {
    const n = normalizePickerText(name);
    const foodQueries = [];
    if (/^мед/.test(n) || /набор ассорти|варенье|трио/.test(n)) foodQueries.push("мед");
    if (/соль/.test(n)) foodQueries.push("соль", "черная соль", "четверговая");
    if (/иван-?чай/.test(n)) foodQueries.push("иван-чай", "иван чай");
    if (/лист лесн|ферментир|малин/.test(n)) foodQueries.push("малины", "лист лесной");

    foodQueries.push(name.trim().slice(0, 45));
    if (/^мед/.test(n) || /набор ассорти|варенье|трио/.test(n)) {
      foodQueries.push(name.trim().slice(0, 28));
      const kind = n.match(/^мед\s+([а-яё-]+)/);
      if (kind) {
        foodQueries.push(`мед ${kind[1]}`);
        foodQueries.push(kind[1]);
      }
      if (/трио/.test(n)) foodQueries.push("трио");
      if (/ассорти/.test(n)) foodQueries.push("ассорти");
    }
    if (/соль/.test(n)) {
      foodQueries.push(name.trim().slice(0, 35));
      const mix = n.match(/смесь\s*№?\s*(\d+)/);
      if (mix) foodQueries.push(`смесь №${mix[1]}`, `смесь ${mix[1]}`);
      if (/солонк/.test(n)) foodQueries.push("солонке");
      if (/мешоч/.test(n)) foodQueries.push("мешочке");
      if (/баноч/.test(n)) foodQueries.push("баночке");
      const weight = name.match(/\d+\s*г/i);
      if (weight) foodQueries.push(weight[0]);
    }
    if (/иван-?чай/.test(n)) {
      const flavor = n.match(/иван-?чай\s+(.+)/);
      if (flavor) {
        foodQueries.push(flavor[1].slice(0, 30));
        const word = flavor[1].match(/(?:с\s+)?([а-яё-]{4,})/);
        if (word) foodQueries.push(word[1]);
      }
      if (/фильтр/.test(n)) foodQueries.push("фильтр");
    }
    queries = [...new Set(foodQueries.filter((q) => q && q.length >= 3))].slice(0, 8);
  }

  const foodScrollLimit = foodOnly ? 3 : MAX_SCROLL_PER_CANDIDATE;

  for (const query of queries) {
    await resetPickerSearch(picker, page);
    await searchInPicker(picker, page, query, { longerWait: foodOnly });

    if (foodOnly || isFoodTargetName(name)) {
      if (await trySelectFoodRow(picker, name)) {
        await page.waitForTimeout(350);
        if ((await getSelectedCount(picker)) > before) return true;
      }
      for (let i = 0; i < foodScrollLimit; i++) {
        if (await trySelectFoodRow(picker, name)) {
          await page.waitForTimeout(300);
          if ((await getSelectedCount(picker)) > before) return true;
        }
        await scrollPicker(picker, page);
        await page.waitForTimeout(160);
      }
      continue;
    }

    if (await trySelectByPlaywright(picker, name)) {
      await page.waitForTimeout(350);
      if ((await getSelectedCount(picker)) > before) return true;
    }
    if (await trySelectByDom(picker, name)) {
      await page.waitForTimeout(350);
      if ((await getSelectedCount(picker)) > before) return true;
    }

    for (let i = 0; i < MAX_SCROLL_PER_CANDIDATE; i++) {
      if (await trySelectByPlaywright(picker, name)) {
        await page.waitForTimeout(300);
        if ((await getSelectedCount(picker)) > before) return true;
      }
      if (await trySelectByDom(picker, name)) {
        await page.waitForTimeout(300);
        if ((await getSelectedCount(picker)) > before) return true;
      }
      await scrollPicker(picker, page);
      await page.waitForTimeout(160);
    }
  }

  // Не скроллим весь каталог вслепую для текстиля — так попадает мусор.
  // Для еды VK-поиск часто пустой (соль), поэтому листаем каталог только с food-фильтром.
  if (foodOnly || isFoodTargetName(name)) {
    await resetPickerSearch(picker, page);
    await ensureAllProductsTab(picker, page);
    if (await scroll.count()) {
      await scroll.evaluate((el) => {
        el.scrollTop = 0;
      });
      await page.waitForTimeout(200);
    }
    for (let i = 0; i < 45; i++) {
      if (await trySelectFoodRow(picker, name)) {
        await page.waitForTimeout(300);
        if ((await getSelectedCount(picker)) > before) return true;
      }
      await scrollPicker(picker, page);
      await page.waitForTimeout(140);
    }
  }

  await resetPickerSearch(picker, page);
  return false;
}

async function clearSelectedInPicker(picker, page) {
  const selectedTab = picker.getByRole("tab", { name: /выбранные/i });
  if (!(await selectedTab.isVisible({ timeout: 2000 }).catch(() => false))) {
    if ((await getSelectedCount(picker)) === 0) return;
  }

  for (let attempt = 0; attempt < 30; attempt++) {
    if (await selectedTab.isVisible().catch(() => false)) {
      await selectedTab.click({ force: true });
      await page.waitForTimeout(400);
    }

    const count = await getSelectedCount(picker);
    if (count === 0) {
      const names = await readSelectedNamesInPicker(picker, page);
      if (!names.length) return;
    }

    const clicked = await picker.evaluate((root) => {
      const checked = [
        ...root.querySelectorAll('[role="checkbox"][aria-checked="true"], input[type="checkbox"]:checked'),
      ];
      if (checked.length) {
        checked[0].click();
        return true;
      }
      const row = [...root.querySelectorAll("div, label, li")].find(
        (el) => el.innerText?.includes("₽") && el.innerText.length < 400 && el.innerText.length > 12,
      );
      if (row) {
        const cb = row.querySelector('[role="checkbox"], input[type="checkbox"]');
        (cb || row).click();
        return true;
      }
      return false;
    });

    if (!clicked) {
      await page.waitForTimeout(350);
      if ((await getSelectedCount(picker)) === 0) {
        const names = await readSelectedNamesInPicker(picker, page);
        if (!names.length) return;
      }
      break;
    }
    await page.waitForTimeout(400);
  }

  const left = await getSelectedCount(picker);
  const leftNames = await readSelectedNamesInPicker(picker, page);
  if (left > 0 || leftNames.length) {
    throw new Error(
      `Не удалось очистить выбранные сопутствующие (осталось ${left}: ${leftNames.join(", ") || "—"})`,
    );
  }
}

async function confirmRelatedPicker(page, picker) {
  const selected = await getSelectedCount(picker);
  const addBtn = picker.getByRole("button", { name: /^добавить$/i }).first();
  if (!(await addBtn.isVisible({ timeout: 3000 }).catch(() => false))) {
    throw new Error("Кнопка «Добавить» в окне сопутствующих не найдена");
  }

  const enabled = await addBtn.isEnabled().catch(() => false);
  if (selected === 0 || !enabled) {
    const cancelBtn = picker.getByRole("button", { name: /^отмен(а|ить)?$/i }).first();
    if (await cancelBtn.isVisible().catch(() => false)) {
      await cancelBtn.click({ force: true, timeout: 3000 });
    } else {
      await page.keyboard.press("Escape").catch(() => {});
    }
    await page.waitForTimeout(400);
    throw new Error(
      `Выбрано ${selected} из 10 — VK не принял ни одного сопутствующего (кнопка «Добавить» неактивна)`,
    );
  }

  await addBtn.click({ timeout: 8000 });
  await page.waitForTimeout(1500);
}

async function waitForLogin(page) {
  const rl = readline.createInterface({ input, output });
  console.log("\nОткроется браузер. Войдите в VK под админом группы linen44.");
  console.log("После входа откройте любую страницу vk.com и нажмите Enter здесь...\n");
  await page.goto("https://vk.com/", { waitUntil: "domcontentloaded" });
  await rl.question("Enter после входа в VK: ");
  rl.close();
}

async function getEditorScope(page) {
  const editor = page
    .locator('[role="dialog"]')
    .filter({ hasText: /редактирование товара/i })
    .last();
  await editor.waitFor({ state: "visible", timeout: 15000 });
  return editor;
}

async function openItemEditor(page, itemId) {
  let lastError;

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await page.goto(`${MARKET_BASE}_${itemId}`, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      await page.waitForTimeout(attempt === 0 ? 3500 : 5000);
      await dismissOverlays(page).catch(() => {});

      const manageBtn = page.locator('[data-testid="market_item_page_open_owner_actions"]').first();
      const menuBtn = page.getByRole("button", { name: /меню действий с товаром/i }).first();

      if (await manageBtn.isVisible({ timeout: 10000 }).catch(() => false)) {
        await manageBtn.click({ force: true });
      } else if (await menuBtn.isVisible({ timeout: 6000 }).catch(() => false)) {
        await menuBtn.click({ force: true });
      } else {
        throw new Error(`Нет кнопки управления товаром #${itemId}. Вы админ группы?`);
      }
      await page.waitForTimeout(1500);

      const editBtn = page
        .getByRole("menuitem", { name: /редактировать/i })
        .or(page.getByRole("button", { name: /^редактировать$/i }))
        .or(page.locator('[role="menuitem"], [role="option"], button, a').filter({ hasText: /^редактировать$/i }))
        .or(page.getByText(/^редактировать$/i))
        .last();

      if (!(await editBtn.isVisible({ timeout: 10000 }).catch(() => false))) {
        throw new Error(`Не найдена кнопка «Редактировать» для товара #${itemId}`);
      }

      await editBtn.click({ force: true });
      await page.waitForTimeout(4000);

      const editor = await getEditorScope(page);
      const body = await editor.innerText().catch(() => "");
      if (!/сопутствующие товары/i.test(body)) {
        throw new Error(`Редактор товара #${itemId} открылся без блока «Сопутствующие товары»`);
      }

      return page.url();
    } catch (error) {
      lastError = error;
      await dismissOverlays(page).catch(() => {});
      await page.waitForTimeout(1200);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function dismissOverlays(page) {
  await page.keyboard.press("Escape").catch(() => {});
  await page.waitForTimeout(350);
  await page.locator(".vkuiPopoutWrapper__overlay").waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});
}

async function waitPickerClosed(page) {
  await page
    .locator('[role="dialog"]')
    .filter({ hasText: /выберите до 10 товаров/i })
    .waitFor({ state: "hidden", timeout: 12000 })
    .catch(() => {});
  await page.waitForTimeout(600);
}

async function browseSelectByNames(picker, page, namesWanted, { foodOnly = false } = {}) {
  const remaining = new Map();
  for (const name of namesWanted) {
    const key = normalizePickerText(name);
    if (key) remaining.set(key, name);
  }
  if (!remaining.size) return 0;

  await ensureAllProductsTab(picker, page);
  await resetPickerSearch(picker, page);
  const scroll = picker.locator(".vkuiCustomScrollView__host").first();
  if (await scroll.count()) {
    await scroll.evaluate((el) => {
      el.scrollTop = 0;
    });
    await page.waitForTimeout(200);
  }

  let added = 0;
  for (let i = 0; i < 70 && remaining.size; i++) {
    const before = await getSelectedCount(picker);
    if (before >= 10) break;

    const matchedKey = await picker.evaluate(
      (root, args) => {
        const norm = (s) =>
          String(s || "")
            .toLowerCase()
            .replace(/ё/g, "е")
            .replace(/[«»""'']/g, "")
            .replace(/[–—]/g, "-")
            .replace(/\s+/g, " ")
            .trim();
        const textile =
          /салфет|скатерт|полотен|одеял|плед|подушк|кпб|штор|фартук|прихват|наволоч|ангелок|шоппер|дорожк|простын/;
        const foodRe = /^(мед|соль|черная соль|иван-?чай|лист лесн)|ферментир|варенье|набор ассорти/;

        const rows = [];
        for (const el of root.querySelectorAll("div, label, li, span")) {
          const text = (el.innerText || "").trim();
          if (!text || text.length > 280 || (!text.includes("₽") && !/руб/i.test(text))) continue;
          const first = norm(text.split("\n")[0] || "");
          if (!first || first.length < 6 || first.length > 140) continue;
          if (args.foodOnly) {
            if (textile.test(first) || !foodRe.test(first)) continue;
          }
          rows.push({ el, first });
        }

        for (const key of args.wantedKeys) {
          let best = null;
          let bestScore = 0;
          for (const { el, first } of rows) {
            let score = 0;
            if (first === key) score = 1000;
            else if (first.includes(key.slice(0, Math.min(28, key.length)))) score = 850;
            else if (key.includes(first.slice(0, Math.min(28, first.length)))) score = 750;
            else {
              const kh = key.split(",")[0].replace(/["«»]/g, "").trim();
              if (kh.length >= 10 && first.includes(kh.slice(0, 16))) score = 650;
              else if (/кпб/.test(key) && /кпб/.test(first)) {
                const a = key.replace(/^кпб\s+/, "");
                const b = first.replace(/^кпб\s+/, "");
                if (a.slice(0, 10) && b.includes(a.slice(0, 10))) score = 700;
              } else if (/одеяло/.test(key) && /одеяло/.test(first)) {
                const qa = key.match(/[«"]([^»"]+)[»"]/);
                const qb = first.match(/[«"]([^»"]+)[»"]/);
                if (qa && first.includes(norm(qa[1]))) score = 800;
                else if (qb && key.includes(qb[1])) score = 720;
              } else if (/плед/.test(key) && /плед/.test(first)) {
                const qa = key.match(/[«"]([^»"]+)[»"]/);
                if (qa && first.includes(norm(qa[1]))) score = 800;
              } else if (/подушк/.test(key) && /подушк/.test(first)) {
                if (/50/.test(key) && /50/.test(first)) score = 780;
                else if (/70/.test(key) && /70/.test(first) && !/50/.test(first)) score = 780;
              }
            }
            if (score > bestScore) {
              bestScore = score;
              best = { el, key };
            }
          }
          if (best && bestScore >= 650) {
            let row = best.el;
            for (let d = 0; d < 8 && row; d++) {
              if ((row.innerText || "").includes("₽")) break;
              row = row.parentElement;
            }
            const clickEl = row || best.el;
            const cb = clickEl.querySelector('[role="checkbox"], input[type="checkbox"]');
            if (cb) cb.click();
            else clickEl.click();
            return best.key;
          }
        }
        return null;
      },
      { wantedKeys: [...remaining.keys()], foodOnly },
    );

    if (matchedKey) {
      await page.waitForTimeout(350);
      let now = await getSelectedCount(picker);
      if (now > 10) {
        now = await clampSelectedToMax(picker, page, 10);
        await ensureAllProductsTab(picker, page);
      }
      if (now > before) {
        remaining.delete(matchedKey);
        added += 1;
        continue;
      }
    }
    await scrollPicker(picker, page);
    await page.waitForTimeout(140);
  }

  if (remaining.size) {
    console.warn(`  browse: не найдены — ${[...remaining.values()].slice(0, 6).join(" | ")}`);
  }
  return added;
}

async function browseSelectFoodBatch(picker, page, namesWanted) {
  return browseSelectByNames(picker, page, namesWanted, { foodOnly: true });
}

async function setRelatedProducts(page, relatedEntries, currentItemId, itemType = null) {
  const editor = await getEditorScope(page);
  await editor.locator("text=Сопутствующие товары").first().scrollIntoViewIfNeeded().catch(() => {});

  const picker = await openRelatedPicker(page, editor);

  await clearSelectedInPicker(picker, page);

  const afterClear = await getSelectedCount(picker);
  if (afterClear > 0) {
    throw new Error(`После очистки в пикере всё ещё выбрано ${afterClear}`);
  }

  const allTab = picker.getByRole("tab", { name: /все товары/i });
  if (await allTab.isVisible({ timeout: 2000 }).catch(() => false)) {
    await allTab.click({ force: true });
    await page.waitForTimeout(500);
  }

  const foodOnly = itemType === "food_gift";
  const targets = relatedEntries.filter((r) => r.id !== currentItemId).slice(0, 10);
  let added = 0;
  let selectedCount = 0;

  if (foodOnly) {
    // Для еды: сразу browse каталога — поиск VK не находит соль
    added = await browseSelectFoodBatch(
      picker,
      page,
      targets.map((t) => t.name),
    );
    selectedCount = await getSelectedCount(picker);

    // Добор поиском (мёд/чай обычно находятся)
    if (selectedCount < Math.min(3, targets.length)) {
      for (const related of targets) {
        if (selectedCount >= 10) break;
        const before = selectedCount;
        const ok = await selectProductInPicker(picker, page, related.name, { foodOnly: true });
        const now = await getSelectedCount(picker);
        if (ok && now > before) {
          selectedCount = now;
          added += 1;
        }
      }
    }
  } else {
    for (const related of targets) {
      selectedCount = await getSelectedCount(picker);
      if (selectedCount >= 10) break;
      const before = selectedCount;
      const ok = await selectProductInPicker(picker, page, related.name, { foodOnly: false });
      const now = await getSelectedCount(picker);
      if (ok && now > before) {
        if (now > 10) {
          selectedCount = await clampSelectedToMax(picker, page, 10);
          await ensureAllProductsTab(picker, page);
        } else {
          selectedCount = now;
        }
        added += 1;
        continue;
      }
      console.warn(`  пропуск: не найден в списке VK — ${related.name} (#${related.id})`);
    }

    // Поиск VK часто пустой — добираем прокруткой каталога по точным именам
    selectedCount = await getSelectedCount(picker);
    if (selectedCount < Math.min(5, targets.length)) {
      const have = new Set(
        (await readSelectedNamesInPicker(picker, page)).map((n) => normalizePickerText(n)),
      );
      const missing = targets
        .map((t) => t.name)
        .filter((name) => {
          const key = normalizePickerText(name);
          return ![...have].some(
            (h) => h.includes(key.slice(0, 18)) || key.includes(h.slice(0, 18)),
          );
        });
      if (missing.length) {
        console.log(`  browse добор: ${missing.length} шт.`);
        added += await browseSelectByNames(picker, page, missing, { foodOnly: false });
      }
    }
  }

  selectedCount = await clampSelectedToMax(picker, page, 10);
  console.log(`  в пикере выбрано: ${selectedCount}`);

  async function cancelPicker(reason) {
    const cancelBtn = picker.getByRole("button", { name: /^отмен(а|ить)?$/i }).first();
    if (await cancelBtn.isVisible().catch(() => false)) {
      await cancelBtn.click({ force: true, timeout: 3000 }).catch(() => {});
    } else {
      await page.keyboard.press("Escape").catch(() => {});
    }
    throw new Error(reason);
  }

  if (added === 0 || selectedCount === 0) {
    await cancelPicker("Не удалось выбрать ни одного сопутствующего товара");
  }

  // Жёсткая проверка для еды: только мёд/соль/чай, минимум 3 по счётчику VK
  if (foodOnly) {
    const selectedNames = await readSelectedNamesInPicker(picker, page);
    const bad = selectedNames.filter((n) => !isFoodProductName(n));
    console.log(`  проверка еды: ${selectedNames.join(" | ") || "(пусто)"}`);
    if (bad.length) {
      await cancelPicker(`В еду попало не-еда: ${bad.join("; ")}`);
    }
    if (selectedCount < 3) {
      await cancelPicker(`Для еды нужно ≥3 сопутствующих, сейчас ${selectedCount}`);
    }
    if (!selectedNames.length) {
      await cancelPicker("После выбора список «Выбранные» пуст или не прочитан");
    }
  }

  await confirmRelatedPicker(page, picker);
  await waitPickerClosed(page);
}

async function saveItem(page) {
  let editor = page.locator('[role="dialog"]').filter({ hasText: /редактирование товара/i }).last();
  if (!(await editor.isVisible({ timeout: 5000 }).catch(() => false))) {
    await page.waitForTimeout(1500);
    editor = page.locator('[role="dialog"]').filter({ hasText: /редактирование товара/i }).last();
    await editor.waitFor({ state: "visible", timeout: 20000 });
  }

  const saveBtn = editor
    .getByRole("button", { name: /сохранить товар|сохранить изменения|^сохранить$/i })
    .first();
  if (await saveBtn.isVisible({ timeout: 8000 }).catch(() => false)) {
    await saveBtn.click({ force: true });
    await page.waitForTimeout(2500);
    return;
  }

  const pageSave = page.getByRole("button", { name: /сохранить товар|сохранить изменения|^сохранить$/i }).first();
  if (await pageSave.isVisible({ timeout: 3000 }).catch(() => false)) {
    await pageSave.click({ force: true });
    await page.waitForTimeout(2500);
  }
}

async function applyOne(page, item, nameIndex, { dryRun }) {
  console.log(`\n→ #${item.item_id} ${item.name}`);
  const relatedEntries = buildRelatedEntries(item, nameIndex);
  if (dryRun) {
    console.log("  dry-run:", relatedEntries.map((r) => r.name).join(" | "));
    return;
  }

  await openItemEditor(page, item.item_id);
  await setRelatedProducts(page, relatedEntries, item.item_id, item.type);
  await saveItem(page);
  console.log("  OK");
}

async function main() {
  const { flags } = parseArgs(process.argv.slice(2));
  const dryRun = Boolean(flags["dry-run"]);
  const loginOnly = Boolean(flags.login);
  const limit = flags.limit ? Number(flags.limit) : undefined;
  const itemId = flags.item ? Number(flags.item) : undefined;
  const retryFailed = Boolean(flags["retry-failed"]);
  const force = Boolean(flags.force);
  const typesFilter = flags.types
    ? String(flags.types)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : null;

  if (!existsSync(RECOMMENDATIONS_PATH)) {
    console.error("Сначала: npm run vk:related:build");
    process.exit(1);
  }

  const recommendations = JSON.parse(readFileSync(RECOMMENDATIONS_PATH, "utf8"));
  const exportData = JSON.parse(readFileSync(EXPORT_PATH, "utf8"));
  const nameIndex = buildNameIndex(exportData.items);

  mkdirSync(PROFILE_DIR, { recursive: true });
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: false,
    viewport: { width: 1400, height: 900 },
    locale: "ru-RU",
  });
  const page = await context.newPage();

  try {
    if (loginOnly) {
      await waitForLogin(page);
      console.log("Сессия сохранена в", PROFILE_DIR);
      return;
    }

    // quick auth check
    await page.goto(MARKET_BASE, { waitUntil: "domcontentloaded" });
    if (/войти|sign in/i.test((await page.textContent("body")) || "")) {
      console.error("Не авторизованы. Запустите: npm run vk:related:apply -- --login");
      process.exit(1);
    }

    const progress = loadProgress();
    const pruned = pruneProgress(progress);
    if (pruned) {
      saveProgress(progress);
      console.log(`Сброшен done для повторной обработки: ${pruned}`);
    }
    let items = recommendations.items;
    const idsFilter = flags.ids
      ? String(flags.ids)
          .split(",")
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isFinite(n))
      : null;

    if (idsFilter?.length) {
      const idSet = new Set(idsFilter);
      items = items.filter((i) => idSet.has(i.item_id));
      if (force) {
        for (const id of idsFilter) delete progress.done[String(id)];
        saveProgress(progress);
      }
    } else if (itemId) {
      items = items.filter((i) => i.item_id === itemId);
      if (force) {
        delete progress.done[String(itemId)];
        saveProgress(progress);
      }
    } else if (typesFilter?.length) {
      items = items.filter((i) => typesFilter.includes(i.type));
      if (flags.from) items = items.filter((i) => i.item_id >= Number(flags.from));
      if (!force) items = items.filter((i) => !progress.done[String(i.item_id)]);
      if (limit) items = items.slice(0, limit);
    } else if (retryFailed) {
      const failedIds = new Set(Object.keys(progress.failed || {}));
      items = items.filter((i) => failedIds.has(String(i.item_id)));
      for (const item of items) {
        delete progress.done[String(item.item_id)];
      }
      if (items.length) saveProgress(progress);
      if (limit) items = items.slice(0, limit);
    } else {
      if (flags.from) items = items.filter((i) => i.item_id >= Number(flags.from));
      if (!force) items = items.filter((i) => !progress.done[String(i.item_id)]);
      if (force) {
        for (const item of items) {
          delete progress.done[String(item.item_id)];
        }
        saveProgress(progress);
      }
      if (limit) items = items.slice(0, limit);
    }

    if (!items.length) {
      console.log("Нет товаров для обработки.");
      return;
    }

    console.log(`К обработке: ${items.length} товар(ов) [${SCRIPT_VERSION}]`);

    let ok = 0;
    let fail = 0;
    let skipped = 0;

    for (const item of items) {
      if (!force && progress.done[String(item.item_id)]) {
        console.log(`skip #${item.item_id} (уже готово)`);
        skipped += 1;
        continue;
      }
      try {
        await applyOne(page, item, nameIndex, { dryRun });
        if (!dryRun) {
          progress.done[String(item.item_id)] = new Date().toISOString();
          delete progress.failed[String(item.item_id)];
          saveProgress(progress);
        }
        ok += 1;
      } catch (error) {
        fail += 1;
        const message = error instanceof Error ? error.message : String(error);
        console.error(`  FAIL: ${message}`);
        delete progress.done[String(item.item_id)];
        progress.failed[String(item.item_id)] = message;
        saveProgress(progress);
        await dismissOverlays(page).catch(() => {});
      }
      await page.waitForTimeout(800);
    }

    console.log(
      `\nГотово: ${ok} успешно, ${fail} ошибок${skipped ? `, ${skipped} пропущено` : ""}${dryRun ? " (dry-run)" : ""}`,
    );
  } finally {
    await context.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
