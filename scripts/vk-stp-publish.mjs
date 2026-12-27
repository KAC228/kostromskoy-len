#!/usr/bin/env node
/**
 * Загрузка визуала и публикация стартовых постов в vk.com/stp_kotov
 */

import { chromium } from "playwright";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROFILE_DIR = resolve(__dirname, "data/vk-browser-profile");
const GROUP_ID = 240134142;
const API = "5.199";

const ASSETS = {
  avatar: resolve(__dirname, "../../КСД Илья/ksd-site/public/images/social/vk-avatar.png"),
  cover: resolve(__dirname, "../../КСД Илья/ksd-site/public/images/social/vk-cover.jpg"),
};

const POSTS = [
  `Что такое КСД?

Камера статического давления — это скрытая система распределения воздуха в потолке. Вместо громоздких воздуховодов — аккуратные теневые щели и врезки, которые вписываются в архитектуру помещения.

СТП-КОТОВ производит КСД для:
• натяжных потолков
• ГКЛ и сложных потолочных конструкций
• коммерческих и жилых объектов

Конфигуратор на сайте → стп-котов.рф
☎ +7 (800) 555-00-00`,

  `50 000 ₽ за погонный метр — что входит в цену?

Единая стоимость КСД от СТП-КОТОВ уже включает:
✓ тип потолка (натяжной, ГКЛ и др.)
✓ врезки и узлы под ваш проект
✓ комплект для монтажа «из коробки»

Без скрытых доплат за «сложный потолок» — цена фиксируется на этапе расчёта.

Рассчитать метраж → стп-котов.рф
☎ +7 (800) 555-00-00`,

  `Гарантия 25 лет — на что распространяется?

Мы отвечаем за качество КСД на весь срок эксплуатации системы. Это не маркетинговая цифра, а реальное обязательство производителя.

На объектах показываем результат: монтаж, готовые решения, кейсы до/после.

Следите за обновлениями — здесь будем публиковать выполненные работы.

Заявка инженеру → стп-котов.рф/contacts
☎ +7 (800) 555-00-00`,
];

async function getToken(page) {
  return page.evaluate(() => {
    try {
      for (const k of Object.keys(localStorage)) {
        const v = localStorage.getItem(k);
        if (v && /access_token/i.test(k) && v.length > 20) return v;
      }
      for (const k of Object.keys(localStorage)) {
        try {
          const p = JSON.parse(localStorage.getItem(k) || "");
          if (p?.access_token) return p.access_token;
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* ignore */
    }
    return null;
  });
}

async function vkCall(token, method, params = {}) {
  const body = new URLSearchParams({
    access_token: token,
    v: API,
    ...Object.fromEntries(
      Object.entries(params)
        .filter(([, v]) => v !== undefined && v !== null)
        .map(([k, v]) => [k, String(v)]),
    ),
  });
  const res = await fetch(`https://api.vk.com/method/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await res.json();
  if (data.error) {
    throw new Error(`${method}: ${data.error.error_code} ${data.error.error_msg}`);
  }
  return data.response;
}

async function uploadOwnerPhoto(token, groupId, filePath) {
  const server = await vkCall(token, "photos.getOwnerPhotoUploadServer", { group_id: groupId });
  const form = new FormData();
  const blob = new Blob([readFileSync(filePath)], { type: "image/png" });
  form.append("photo", blob, "avatar.png");
  const uploadRes = await fetch(server.upload_url, { method: "POST", body: form });
  const uploaded = await uploadRes.json();
  if (!uploaded?.hash) throw new Error("upload avatar failed: " + JSON.stringify(uploaded));
  return vkCall(token, "photos.saveOwnerPhoto", {
    group_id: groupId,
    server: uploaded.server,
    photo: uploaded.photo,
    hash: uploaded.hash,
  });
}

async function uploadCover(token, groupId, filePath) {
  const server = await vkCall(token, "photos.getOwnerCoverPhotoUploadServer", {
    group_id: groupId,
    crop_x: 0,
    crop_y: 0,
    crop_x2: 1920,
    crop_y2: 768,
  });
  const form = new FormData();
  const blob = new Blob([readFileSync(filePath)], { type: "image/jpeg" });
  form.append("photo", blob, "cover.jpg");
  const uploadRes = await fetch(server.upload_url, { method: "POST", body: form });
  const uploaded = await uploadRes.json();
  if (!uploaded?.hash) throw new Error("upload cover failed: " + JSON.stringify(uploaded));
  return vkCall(token, "photos.saveOwnerCoverPhoto", {
    group_id: groupId,
    server: uploaded.server,
    photo: uploaded.photo,
    hash: uploaded.hash,
  });
}

async function main() {
  for (const [k, p] of Object.entries(ASSETS)) {
    if (!existsSync(p)) throw new Error(`Нет файла ${k}: ${p}`);
  }

  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: true,
    locale: "ru-RU",
  });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto("https://vk.com/feed", { waitUntil: "domcontentloaded" });
  const token = await getToken(page);
  await context.close();

  if (!token) throw new Error("Токен VK не найден");

  console.log("Загрузка аватара...");
  await uploadOwnerPhoto(token, GROUP_ID, ASSETS.avatar);
  console.log("Аватар: OK");

  console.log("Загрузка обложки...");
  await uploadCover(token, GROUP_ID, ASSETS.cover);
  console.log("Обложка: OK");

  console.log("Публикация постов...");
  for (let i = 0; i < POSTS.length; i++) {
    const post = await vkCall(token, "wall.post", {
      owner_id: -GROUP_ID,
      message: POSTS[i],
      from_group: 1,
    });
    console.log(`Пост ${i + 1}: id ${post.post_id}`);
    await new Promise((r) => setTimeout(r, 1500));
  }

  console.log("\nГотово: https://vk.com/stp_kotov");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
