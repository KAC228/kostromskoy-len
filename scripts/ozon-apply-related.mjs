#!/usr/bin/env node
/**
 * Создание групп «Похожие товары» в Ozon Seller через браузер.
 *
 * npm run ozon:related:build
 * npm run ozon:related:apply -- --login
 * npm run ozon:related:apply -- --dry-run
 * npm run ozon:related:apply -- --limit 3
 * npm run ozon:related:apply
 */

import { chromium } from "playwright";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = dirname(fileURLToPath(import.meta.url));
const RECOMMENDATIONS_PATH = resolve(__dirname, "data/ozon-related-recommendations.json");
const PROFILE_DIR = resolve(__dirname, "data/ozon-browser-profile");
const PROGRESS_PATH = resolve(__dirname, "data/ozon-related-progress.json");
const SIMILAR_URL = "https://seller.ozon.ru/app/products/merge/similar";

function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const eq = arg.indexOf("=");
    if (eq !== -1) {
      flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      continue;
    }
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      flags[key] = next;
      i += 1;
    } else {
      flags[key] = true;
    }
  }
  return { flags };
}

function loadProgress() {
  if (!existsSync(PROGRESS_PATH)) return { done: {}, failed: {} };
  return JSON.parse(readFileSync(PROGRESS_PATH, "utf8"));
}

function saveProgress(progress) {
  mkdirSync(dirname(PROGRESS_PATH), { recursive: true });
  writeFileSync(PROGRESS_PATH, JSON.stringify(progress, null, 2), "utf8");
}

async function isLoggedIn(page) {
  const url = page.url();
  if (/seller\.ozon\.ru\/app\//i.test(url)) return true;
  const body = ((await page.textContent("body").catch(() => "")) || "").toLowerCase();
  if (/создать группу|каталог|товары|заказы|финансы/i.test(body) && !/войти в личный кабинет/i.test(body)) {
    return true;
  }
  return false;
}

async function waitForLogin(page, { timeoutMs = 10 * 60 * 1000 } = {}) {
  console.log("\nОткроется браузер. Войдите в Ozon Seller.");
  console.log("Скрипт сам продолжит, когда увидит вход (до 10 минут)...\n");
  await page.goto("https://seller.ozon.ru/", { waitUntil: "domcontentloaded", timeout: 60000 });

  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await isLoggedIn(page)) {
      console.log("Вход обнаружен.");
      return;
    }
    await page.waitForTimeout(3000);
    // Пользователь мог уйти на другую вкладку — проверяем активную страницу
    const pages = page.context().pages();
    for (const p of pages) {
      if (p === page) continue;
      if (await isLoggedIn(p).catch(() => false)) {
        console.log("Вход обнаружен на другой вкладке.");
        return;
      }
    }
  }
  throw new Error("Таймаут ожидания входа в Ozon Seller (10 минут).");
}

async function openSimilarPage(page) {
  await page.goto(SIMILAR_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2500);

  const body = (await page.textContent("body")) || "";
  if (/включите JavaScript|not a robot|не робот/i.test(body)) {
    throw new Error(
      "Ozon показал проверку (антибот). Войдите вручную в открывшемся браузере, пройдите проверку, затем запустите снова.",
    );
  }
  if (/войти|авториз/i.test(body) && !/создать группу/i.test(body)) {
    throw new Error("Нужен вход в Ozon Seller. Запустите: npm run ozon:related:apply -- --login");
  }
}

async function clickCreateGroup(page) {
  const btn = page
    .getByRole("button", { name: /создать группу/i })
    .or(page.getByText(/создать группу/i))
    .first();
  await btn.waitFor({ state: "visible", timeout: 20000 });
  await btn.click();
  await page.waitForTimeout(1500);
}

async function fillGroupName(page, name) {
  const inputEl = page
    .getByPlaceholder(/название/i)
    .or(page.locator('input[type="text"]').filter({ has: page.locator("xpath=..") }))
    .first();

  if (await inputEl.isVisible({ timeout: 5000 }).catch(() => false)) {
    await inputEl.fill(name);
    return;
  }

  const labeled = page.getByLabel(/название/i).first();
  if (await labeled.isVisible({ timeout: 3000 }).catch(() => false)) {
    await labeled.fill(name);
    return;
  }

  const anyInput = page.locator('[role="dialog"] input, form input[type="text"]').first();
  await anyInput.waitFor({ state: "visible", timeout: 10000 });
  await anyInput.fill(name);
}

async function addOfferId(page, offerId) {
  const search = page
    .getByPlaceholder(/артикул|название|sku|поиск/i)
    .or(page.locator('[role="dialog"] input[type="search"], [role="dialog"] input[type="text"]').last())
    .first();

  await search.waitFor({ state: "visible", timeout: 10000 });
  await search.fill("");
  await search.fill(offerId);
  await page.waitForTimeout(1200);

  const row = page
    .locator('[role="dialog"] tr, [role="dialog"] [data-test-id], [role="dialog"] div')
    .filter({ hasText: offerId })
    .first();

  if (await row.isVisible({ timeout: 5000 }).catch(() => false)) {
    const checkbox = row.locator('input[type="checkbox"]').first();
    if (await checkbox.count()) {
      await checkbox.check({ force: true }).catch(() => row.click({ force: true }));
    } else {
      await row.click({ force: true });
    }
    await page.waitForTimeout(400);
    return true;
  }

  const option = page.getByText(offerId, { exact: false }).first();
  if (await option.isVisible({ timeout: 3000 }).catch(() => false)) {
    await option.click({ force: true });
    await page.waitForTimeout(400);
    return true;
  }

  return false;
}

async function saveGroup(page) {
  const save = page
    .getByRole("button", { name: /сохранить|создать|готово|добавить/i })
    .last();
  await save.waitFor({ state: "visible", timeout: 10000 });
  await save.click();
  await page.waitForTimeout(2500);
}

async function applyGroup(page, group, { dryRun }) {
  console.log(`\n→ ${group.name} (${group.count} SKU)`);
  console.log(`  ${group.offer_ids.join(", ")}`);

  if (dryRun) return;

  await openSimilarPage(page);
  await clickCreateGroup(page);
  await fillGroupName(page, group.name);

  let added = 0;
  for (const offerId of group.offer_ids) {
    const ok = await addOfferId(page, offerId);
    if (ok) {
      added += 1;
    } else {
      console.warn(`  ⚠ не найден в поиске: ${offerId}`);
    }
  }

  if (added === 0) {
    throw new Error("Не удалось добавить ни одного товара в группу");
  }

  await saveGroup(page);
  console.log(`  OK (${added}/${group.count})`);
}

async function main() {
  const { flags } = parseArgs(process.argv.slice(2));
  const dryRun = Boolean(flags["dry-run"]);
  const loginOnly = Boolean(flags.login);
  const limit = flags.limit ? Number(flags.limit) : undefined;
  const suffix = flags.suffix ? String(flags.suffix) : undefined;
  const force = Boolean(flags.force);

  if (!existsSync(RECOMMENDATIONS_PATH)) {
    console.error("Сначала: npm run ozon:related:build");
    process.exit(1);
  }

  const data = JSON.parse(readFileSync(RECOMMENDATIONS_PATH, "utf8"));
  let groups = data.groups || [];
  if (!groups.length) {
    console.error("В JSON нет groups — пересоберите: npm run ozon:related:build");
    process.exit(1);
  }

  if (suffix) {
    groups = groups.filter((g) => g.suffix === suffix);
  }

  mkdirSync(PROFILE_DIR, { recursive: true });
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: false,
    viewport: { width: 1440, height: 960 },
    locale: "ru-RU",
  });
  const page = await context.newPage();

  try {
    if (loginOnly) {
      await waitForLogin(page);
      console.log("Сессия сохранена в", PROFILE_DIR);
      return;
    }

    await page.goto("https://seller.ozon.ru/", { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(2000);
    const body = (await page.textContent("body")) || "";
    if (/войти|вход|sign in/i.test(body) && !/seller\.ozon\.ru\/app/i.test(page.url())) {
      console.error("Не авторизованы. Запустите: npm run ozon:related:apply -- --login");
      process.exit(1);
    }

    const progress = loadProgress();
    let pending = groups.filter((g) => !progress.done[g.suffix] || force);
    if (limit) pending = pending.slice(0, limit);

    console.log(`Групп к обработке: ${pending.length}${dryRun ? " (dry-run)" : ""}`);

    for (const group of pending) {
      try {
        await applyGroup(page, group, { dryRun });
        if (!dryRun) {
          progress.done[group.suffix] = new Date().toISOString();
          delete progress.failed[group.suffix];
          saveProgress(progress);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`  ✗ ${message}`);
        if (!dryRun) {
          progress.failed[group.suffix] = message;
          saveProgress(progress);
        }
      }
    }

    console.log("\nГотово.");
  } finally {
    await context.close();
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
