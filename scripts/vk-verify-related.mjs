#!/usr/bin/env node
/**
 * Проверка фактических сопутствующих в VK (редактор товара).
 * npm run vk:verify:related
 * npm run vk:verify:related -- --sample 15
 */

import { chromium } from "playwright";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROFILE_DIR = resolve(__dirname, "data/vk-browser-profile");
const RECOMMENDATIONS_PATH = resolve(__dirname, "data/vk-related-recommendations.json");
const OUT_PATH = resolve(__dirname, "data/vk-verify-related-report.json");
const GROUP_ID = "195767844";
const MARKET_BASE = `https://vk.com/market-${GROUP_ID}`;

const SAMPLE_IDS = [
  13074291, 13081032, 12812709, 13002576, 12155591,
  13074298, 8221262, 12971786, 12573059, 11543836,
  12155694, 11849103,
];

function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--sample" && argv[i + 1]) flags.sample = Number(argv[++i]);
    if (arg === "--ids" && argv[i + 1]) flags.ids = argv[++i];
  }
  return flags;
}

function normalizePickerName(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[«»""'']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function dismissOverlays(page) {
  await page.keyboard.press("Escape").catch(() => {});
  await page.waitForTimeout(350);
  await page.locator(".vkuiPopoutWrapper__overlay").waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});
}

async function openEditor(page, itemId) {
  let lastError;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await page.goto(`${MARKET_BASE}_${itemId}`, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      await page.waitForTimeout(attempt === 0 ? 3000 : 4500);

      const manageBtn = page.locator('[data-testid="market_item_page_open_owner_actions"]').first();
      const menuBtn = page.getByRole("button", { name: /меню действий с товаром/i }).first();

      if (await manageBtn.isVisible({ timeout: 8000 }).catch(() => false)) {
        await manageBtn.click({ force: true });
      } else if (await menuBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await menuBtn.click({ force: true });
      } else {
        throw new Error(`Нет кнопки управления товаром #${itemId}. Вы админ группы?`);
      }
      await page.waitForTimeout(1200);

      const editBtn = page
        .getByRole("button", { name: /^редактировать$/i })
        .or(page.getByText(/^редактировать$/i))
        .last();

      if (!(await editBtn.isVisible({ timeout: 8000 }).catch(() => false))) {
        throw new Error(`Не найдена кнопка «Редактировать» для товара #${itemId}`);
      }

      await editBtn.click({ force: true });
      await page.waitForTimeout(3500);

      const editor = page
        .locator('[role="dialog"]')
        .filter({ hasText: /редактирование товара/i })
        .last();
      await editor.waitFor({ state: "visible", timeout: 15000 });
      return editor;
    } catch (error) {
      lastError = error;
      await dismissOverlays(page).catch(() => {});
      await page.waitForTimeout(1000);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function getRelatedPicker(page, timeout = 12000) {
  const picker = page.locator('[role="dialog"]').filter({ hasText: /выберите до 10 товаров/i }).last();
  await picker.waitFor({ state: "visible", timeout });
  return picker;
}

async function getSelectedCount(picker) {
  const text = await picker.innerText();
  const match = text.match(/выбрано\s+(\d+)\s+из\s+10/i);
  return Number(match?.[1] || 0);
}

async function findRelatedOpenButton(editor) {
  await editor.getByText(/сопутствующие товары/i).first().scrollIntoViewIfNeeded().catch(() => {});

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
      const buttons = [...section.querySelectorAll("button, [role='button']")].filter((b) => {
        const label = norm(b.innerText || b.getAttribute("aria-label") || "");
        if (!/^(выбрать|редактировать|изменить)$/.test(label)) return false;
        if (b.disabled || b.getAttribute("aria-disabled") === "true") return false;
        const r = b.getBoundingClientRect();
        return r.width >= 12 && r.height >= 12;
      });
      if (!buttons.length) continue;
      buttons.sort((a, b) => {
        const ar = a.getBoundingClientRect();
        const br = b.getBoundingClientRect();
        return (ar.width >= 40 ? 0 : 1) - (br.width >= 40 ? 0 : 1) || br.width - ar.width;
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
      buttons[0].scrollIntoView({ block: "center" });
      buttons[0].click();
      return true;
    }
    return false;
  });
  if (!clicked) return null;
  await page.waitForTimeout(2200);
  return getRelatedPicker(page, 15000);
}

async function readRelatedFromEditor(page, editor) {
  await editor.locator("text=Сопутствующие товары").first().scrollIntoViewIfNeeded().catch(() => {});
  await page.waitForTimeout(600);

  let picker = null;
  const openBtn = await findRelatedOpenButton(editor);
  if (openBtn) {
    await openBtn.click({ force: true });
    await page.waitForTimeout(1800);
    picker = await getRelatedPicker(page).catch(() => null);
  }
  if (!picker) {
    picker = await openRelatedPickerViaDom(page, editor).catch(() => null);
  }
  if (!picker) return { count: null, names: [] };

  const selectedTab = picker.getByRole("tab", { name: /выбранные/i });
  if (await selectedTab.isVisible({ timeout: 2000 }).catch(() => false)) {
    await selectedTab.click({ force: true });
    await page.waitForTimeout(500);
  }

  const count = await getSelectedCount(picker);
  const names = await picker.evaluate(() => {
    const noise =
      /выбрано|все товары|выбранные|поиск|добавить|отмен|меню действий|старая цена|перенести ячейку|удалить из закладок|добавить в закладки/i;
    const out = [];
    for (const el of document.querySelectorAll("div, label, li, span")) {
      const t = el.innerText?.trim();
      if (!t || !t.includes("₽") || t.length > 200 || t.length < 10) continue;
      if (noise.test(t)) continue;
      const line =
        t
          .split("\n")
          .map((row) => row.trim())
          .find((row) => row.length > 8 && !/^\d[\d\s]*₽$/.test(row) && !noise.test(row)) || t.split("\n")[0];
      if (line && !out.includes(line) && !/^\d[\d\s]*₽$/.test(line) && !noise.test(line)) out.push(line);
    }
    return out.slice(0, 12);
  });

  const cancelBtn = picker.getByRole("button", { name: /^отмен(а|ить)?$/i }).first();
  if (await cancelBtn.isVisible().catch(() => false)) {
    await cancelBtn.click({ force: true });
  } else {
    await page.keyboard.press("Escape").catch(() => {});
  }
  await page.waitForTimeout(500);

  return { count, names: names.slice(0, 10) };
}

const flags = parseArgs(process.argv.slice(2));
const recommendations = JSON.parse(readFileSync(RECOMMENDATIONS_PATH, "utf8"));
const byId = new Map(recommendations.items.map((i) => [i.item_id, i]));

let ids = SAMPLE_IDS.filter((id) => byId.has(id));
if (flags.ids) {
  ids = String(flags.ids)
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((id) => byId.has(id));
} else if (flags.sample) {
  ids = recommendations.items
    .filter((i) => i.type === "food_gift" || i.type === "bedding_set" || i.type === "odeyalo")
    .slice(0, flags.sample)
    .map((i) => i.item_id);
}

if (!existsSync(PROFILE_DIR)) {
  console.error("Нет профиля VK. Запустите: npm run vk:related:apply -- --login");
  process.exit(1);
}

const context = await chromium.launchPersistentContext(PROFILE_DIR, {
  headless: false,
  viewport: { width: 1400, height: 900 },
  locale: "ru-RU",
});
const page = await context.newPage();
const report = [];

try {
  await page.goto(MARKET_BASE, { waitUntil: "domcontentloaded" });
  if (/войти|sign in/i.test((await page.textContent("body")) || "")) {
    console.error("Не авторизованы в VK");
    process.exit(1);
  }

  console.log(`Проверка ${ids.length} карточек в VK...\n`);

  for (const itemId of ids) {
    const expected = byId.get(itemId);
    process.stdout.write(`#${itemId} ${expected.name.slice(0, 45)}… `);
    try {
      const editor = await openEditor(page, itemId);
      const actual = await readRelatedFromEditor(page, editor);
      await page.keyboard.press("Escape").catch(() => {});
      await page.waitForTimeout(800);
      await page.keyboard.press("Escape").catch(() => {});
      await page.waitForTimeout(500);

      const expNames = expected.related_names;
      const matched = expNames.filter((n) =>
        actual.names.some((a) => a.toLowerCase().includes(n.toLowerCase().slice(0, 12))),
      );

      const relatedOnly = actual.names.filter(
        (n) => !normalizePickerName(n).includes(normalizePickerName(expected.name).slice(0, 18)),
      );
      const foodBad =
        expected.type === "food_gift" &&
        relatedOnly.some((n) => {
          const nn = normalizePickerName(n);
          if (/салфет|скатерт|полотен|одеял|плед|подушк|кпб|штор|фартук|прихват|наволоч|ангелок|шоппер|дорожк|простын/.test(nn)) {
            return true;
          }
          const isFood =
            /^мед(\s|,|$)/.test(nn) ||
            /^соль(\s|,|$)/.test(nn) ||
            /^черная соль/.test(nn) ||
            /^иван-?чай/.test(nn) ||
            /^лист лесн/.test(nn) ||
            /набор ассорти/.test(nn) ||
            /варенье/.test(nn) ||
            /ферментир/.test(nn);
          return !isFood;
        });

      const row = {
        item_id: itemId,
        name: expected.name,
        type: expected.type,
        expected_count: expNames.length,
        vk_count: actual.count,
        vk_names: relatedOnly,
        matched_expected: matched.length,
        food_has_textile: foodBad,
        ok:
          !foodBad &&
          (actual.count ?? 0) > 0 &&
          matched.length >= Math.min(1, expNames.length),
      };
      report.push(row);
      const tag = row.food_has_textile ? "BAD-FOOD" : row.ok ? "OK" : "WARN";
      console.log(tag, `(vk:${actual.count ?? "?"}, совпало:${matched.length}/${expNames.length})`);
    } catch (error) {
      report.push({
        item_id: itemId,
        name: expected.name,
        error: error instanceof Error ? error.message : String(error),
        ok: false,
      });
      console.log("FAIL", error instanceof Error ? error.message : error);
    }
  }

  const ok = report.filter((r) => r.ok).length;
  const warn = report.filter((r) => !r.ok && !r.error && !r.food_has_textile).length;
  const foodBad = report.filter((r) => r.food_has_textile).length;
  const fail = report.filter((r) => r.error).length;

  writeFileSync(
    OUT_PATH,
    JSON.stringify({ checked_at: new Date().toISOString(), ok, warn, fail, foodBad, items: report }, null, 2),
    "utf8",
  );

  console.log(`\nИтог: ${ok} OK, ${warn} WARN, ${foodBad} еда+текстиль, ${fail} FAIL → ${OUT_PATH}`);
} finally {
  await context.close();
}
