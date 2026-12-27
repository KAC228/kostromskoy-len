#!/usr/bin/env node
/**
 * Создание сообщества VK через сохранённый профиль браузера (vk-browser-profile).
 * Использование: node scripts/vk-create-group.mjs
 */

import { chromium } from "playwright";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROFILE_DIR = resolve(__dirname, "data/vk-browser-profile");

const GROUP = {
  title: "СТП-КОТОВ",
  screenName: "stp_kotov",
  description: `Камеры статического давления (КСД) нового поколения для натяжных потолков, ГКЛ и сложных архитектурных решений.

✓ Единая цена 50 000 ₽ за погонный метр
✓ Тип потолка и врезки уже включены в стоимость
✓ Гарантия 25 лет
✓ Монтаж «из коробки»

Конфигуратор и каталог: стп-котов.рф
Заявка: +7 (800) 555-00-00`,
  site: "https://стп-котов.рф",
};

async function isLoggedIn(page) {
  await page.goto("https://vk.com/feed", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2500);
  const url = page.url();
  if (/login|oauth|id\.vk\.com/i.test(url)) return false;
  const hasFeed = await page.locator("#page_layout, [data-testid='left_menu'], .side_bar").first().isVisible().catch(() => false);
  const hasLogin = await page.getByRole("heading", { name: /sign in|войти/i }).isVisible().catch(() => false);
  return hasFeed && !hasLogin;
}

async function tryApiCreate(page) {
  const token = await page.evaluate(() => {
    try {
      const keys = Object.keys(localStorage);
      for (const k of keys) {
        const v = localStorage.getItem(k);
        if (v && /access_token|vk_access_token/i.test(k) && v.length > 20) return v;
      }
      for (const k of keys) {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (parsed?.access_token) return parsed.access_token;
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* ignore */
    }
    return null;
  });

  if (!token) return null;

  const body = new URLSearchParams({
    access_token: token,
    v: "5.199",
    title: GROUP.title,
    description: GROUP.description,
    type: "public",
    subtype: "2",
  });

  const res = await fetch("https://api.vk.com/method/groups.create", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await res.json();
  if (data.error) {
    console.log("API groups.create:", data.error.error_code, data.error.error_msg);
    return null;
  }
  return data.response;
}

async function createViaUi(page) {
  await page.goto("https://vk.com/groups?act=create", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2000);

  if (/login|oauth|id\.vk\.com/i.test(page.url())) {
    throw new Error("NOT_LOGGED_IN");
  }

  const businessBtn = page.getByRole("button", { name: /бизнес|business|создать бизнес/i }).first();
  if (await businessBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await businessBtn.click();
    await page.waitForTimeout(1500);
  }

  const companyOption = page.getByText(/компани|бренд|company|brand|веб-сайт|website/i).first();
  if (await companyOption.isVisible({ timeout: 5000 }).catch(() => false)) {
    await companyOption.click();
    await page.waitForTimeout(1000);
  }

  const titleInput = page.locator('input[name="title"], input[placeholder*="назван"], input[placeholder*="Назван"]').first();
  if (await titleInput.isVisible({ timeout: 8000 }).catch(() => false)) {
    await titleInput.fill(GROUP.title);
  }

  const descInput = page.locator('textarea[name="description"], textarea').first();
  if (await descInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    await descInput.fill(GROUP.description);
  }

  const createBtn = page.getByRole("button", { name: /создать|create|далее|continue|готово/i }).last();
  if (await createBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await createBtn.click();
    await page.waitForTimeout(4000);
  }

  return page.url();
}

async function main() {
  console.log("Профиль браузера:", PROFILE_DIR);
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: true,
    locale: "ru-RU",
    viewport: { width: 1280, height: 900 },
  });

  const page = context.pages()[0] ?? (await context.newPage());

  try {
    const loggedIn = await isLoggedIn(page);
    console.log("Вход в VK:", loggedIn ? "ДА" : "НЕТ");

    if (!loggedIn) {
      console.log("\nСессия VK в профиле не найдена. Нужен повторный вход.");
      console.log("Запустите: npm run vk:related:apply -- --login");
      process.exitCode = 2;
      return;
    }

    const groupId = await tryApiCreate(page);
    if (groupId) {
      console.log("\nГруппа создана через API, id:", groupId);
      console.log("Ссылка: https://vk.com/club" + groupId);
      return;
    }

    const url = await createViaUi(page);
    console.log("\nUI-создание, текущий URL:", url);
    await page.screenshot({ path: resolve(__dirname, "data/vk-create-group-result.png"), fullPage: true });
    console.log("Скриншот: scripts/data/vk-create-group-result.png");
  } finally {
    await context.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
