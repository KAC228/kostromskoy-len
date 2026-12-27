#!/usr/bin/env node
/**
 * Донастройка сообщества СТП-КОТОВ через VK API + профиль браузера.
 */

import { chromium } from "playwright";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROFILE_DIR = resolve(__dirname, "data/vk-browser-profile");
const GROUP_ID = 240134142;
const API = "5.199";

const META = {
  title: "СТП-КОТОВ",
  screenName: "stp_kotov",
  description: `Камеры статического давления (КСД) нового поколения для натяжных потолков, ГКЛ и сложных архитектурных решений.

✓ Единая цена 50 000 ₽ за погонный метр
✓ Тип потолка и врезки уже включены в стоимость
✓ Гарантия 25 лет
✓ Монтаж «из коробки»

Конфигуратор и каталог: стп-котов.рф
Заявка: +7 (800) 555-00-00`,
  website: "https://стп-котов.рф",
};

async function getToken(page) {
  return page.evaluate(() => {
    try {
      for (const k of Object.keys(localStorage)) {
        const v = localStorage.getItem(k);
        if (v && /access_token|vk_access_token/i.test(k) && v.length > 20) return v;
      }
      for (const k of Object.keys(localStorage)) {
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

async function setGroupPhoto(token, groupId) {
  const logoPath = resolve(__dirname, "../../КСД Илья/ksd-site/public/images/logo.svg");
  if (!existsSync(logoPath)) {
    console.log("Логотип не найден, пропускаем фото");
    return;
  }

  const uploadServer = await vkCall(token, "photos.getOwnerCoverPhotoUploadServer", {
    group_id: groupId,
    crop_x: 0,
    crop_y: 0,
    crop_x2: 1080,
    crop_y2: 1080,
  });

  const form = new FormData();
  const blob = new Blob([readFileSync(logoPath)], { type: "image/svg+xml" });
  form.append("photo", blob, "logo.svg");

  const uploadRes = await fetch(uploadServer.upload_url, { method: "POST", body: form });
  const uploaded = await uploadRes.json();
  if (!uploaded?.hash) {
    console.log("Загрузка лого не удалась:", uploaded);
    return;
  }

  await vkCall(token, "photos.saveOwnerCoverPhoto", {
    group_id: groupId,
    photo: uploaded.photo,
    hash: uploaded.hash,
  });
  console.log("Обложка/фото: попытка загрузки выполнена");
}

async function main() {
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: true,
    locale: "ru-RU",
  });
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto("https://vk.com/feed", { waitUntil: "domcontentloaded" });

  const token = await getToken(page);
  await context.close();

  if (!token) {
    console.error("Токен VK не найден в профиле браузера");
    process.exit(1);
  }

  try {
    await vkCall(token, "groups.edit", {
      group_id: GROUP_ID,
      title: META.title,
      description: META.description,
      website: META.website,
      screen_name: META.screenName,
      public_category: 2201,
    });
    console.log("groups.edit: OK");
  } catch (e) {
    console.log("groups.edit screen_name:", e.message);
    await vkCall(token, "groups.edit", {
      group_id: GROUP_ID,
      title: META.title,
      description: META.description,
      website: META.website,
    });
    console.log("groups.edit без screen_name: OK");
  }

  const info = await vkCall(token, "groups.getById", {
    group_ids: String(GROUP_ID),
    fields: "description,screen_name,site",
  });
  const group = Array.isArray(info) ? info[0] : info?.groups?.[0];
  console.log("\nГруппа:");
  console.log("  ID:", group?.id ?? GROUP_ID);
  console.log("  Адрес:", group?.screen_name ? `https://vk.com/${group.screen_name}` : `https://vk.com/club${GROUP_ID}`);
  console.log("  Название:", group?.name);

  try {
    await setGroupPhoto(token, GROUP_ID);
  } catch (e) {
    console.log("Фото:", e.message);
  }

  const wallPost = `Что такое КСД и как рассчитать стоимость → стп-котов.рф

Единая цена 50 000 ₽/м — тип потолка и врезки включены.
Гарантия 25 лет.

☎ +7 (800) 555-00-00`;

  try {
    const post = await vkCall(token, "wall.post", {
      owner_id: -GROUP_ID,
      message: wallPost,
      from_group: 1,
    });
    console.log("Закреплённый пост создан, id:", post?.post_id);

    await vkCall(token, "wall.pin", {
      owner_id: -GROUP_ID,
      post_id: post.post_id,
    });
    console.log("Пост закреплён");
  } catch (e) {
    console.log("wall.post:", e.message);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
