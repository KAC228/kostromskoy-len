/**
 * Выгрузка фото из группы linen44, связанных с офлайн-магазином.
 * Берёт выдачу поиска по стене и скачивает уникальные фото.
 */

import { createWriteStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";
import { chromium } from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT_DIR = resolve(ROOT, "public/store/vk");
const META_PATH = resolve(__dirname, "data/vk-store-photos.json");
const GROUP_ID = "195767844";

const QUERIES = [
  "Красные ряды",
  "Дом да Лен",
  "офлайн",
  "витрина",
  "вживую",
  "уголок наполнен",
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function searchUrl(query, offset = 0) {
  const params = new URLSearchParams({ q: query, search: "1" });
  if (offset) params.set("offset", String(offset));
  return `https://m.vk.ru/wall-${GROUP_ID}?${params.toString()}`;
}

async function extractPosts(page) {
  return page.evaluate(() => {
    return [...document.querySelectorAll(".wall_item")].map((item) => {
      const wallHref =
        [...item.querySelectorAll("a[href*='/wall-']")]
          .map((a) => a.getAttribute("href") || "")
          .find((href) => /wall-\d+_\d+/.test(href)) || "";
      const idMatch = wallHref.match(/wall-(\d+)_(\d+)/);
      const photos = [...item.querySelectorAll("a[href*='/photo-']")]
        .map((a) => {
          const href = a.getAttribute("href") || "";
          const m = href.match(/photo-(\d+)_(\d+)/);
          return m
            ? {
                ownerId: m[1],
                photoId: m[2],
                href: new URL(href, location.origin).href,
              }
            : null;
        })
        .filter(Boolean);
      return {
        postId: idMatch ? Number(idMatch[2]) : null,
        href: wallHref ? new URL(wallHref, location.origin).href : "",
        text: (item.innerText || "").replace(/\s+/g, " ").trim().slice(0, 800),
        photos,
      };
    });
  });
}

async function collectQuery(page, query) {
  const posts = [];
  const seen = new Set();
  let offset = 0;
  let empty = 0;

  while (empty < 2 && offset < 200) {
    await page.goto(searchUrl(query, offset), {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page.waitForTimeout(1500);
    const batch = await extractPosts(page);
    let added = 0;
    for (const post of batch) {
      const key = post.postId || post.href || post.text.slice(0, 80);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      posts.push({ ...post, query });
      added += 1;
    }
    console.log(`q="${query}" offset=${offset} batch=${batch.length} new=${added}`);
    if (added === 0) empty += 1;
    else empty = 0;
    offset += batch.length || 20;
    await sleep(300);
  }
  return posts;
}

async function largestPhotoUrl(page, photoHref) {
  await page.goto(photoHref, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    const og = document.querySelector('meta[property="og:image"]')?.getAttribute("content");
    const imgs = [...document.querySelectorAll("img")]
      .map((img) => ({
        src: img.currentSrc || img.src,
        w: img.naturalWidth || img.width || 0,
        h: img.naturalHeight || img.height || 0,
      }))
      .filter((img) => /userapi\.com|vkuserphoto/i.test(img.src));
    imgs.sort((a, b) => b.w * b.h - a.w * a.h);
    return imgs[0]?.src || og || "";
  });
}

async function downloadFile(url, dest) {
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36",
    },
  });
  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status}`);
  }
  await pipeline(response.body, createWriteStream(dest));
}

function looksLikeStorePost(text) {
  const t = text.toLowerCase();
  const strong = [
    "вживую",
    "уголок наполнен",
    "у нас много всего",
    "ждет вас ежедневно",
    "ждёт вас ежедневно",
    "где же нас найти",
    "своё уютное местечко",
    "свое уютное местечко",
    "окна нашего магазина",
    "витрин",
    "офлайн",
    "приходите",
  ];
  return strong.some((s) => t.includes(s));
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  mkdirSync(dirname(META_PATH), { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    locale: "ru-RU",
    userAgent:
      "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36",
    viewport: { width: 430, height: 900 },
  });

  const allPosts = [];
  const seenPosts = new Set();
  for (const query of QUERIES) {
    const posts = await collectQuery(page, query);
    for (const post of posts) {
      const key = post.postId || post.href;
      if (!key || seenPosts.has(key)) continue;
      seenPosts.add(key);
      allPosts.push(post);
    }
  }

  const storeFirst = allPosts.filter((p) => looksLikeStorePost(p.text) && p.photos.length);
  const withPhotos = allPosts.filter((p) => p.photos.length);
  console.log(`Постов: ${allPosts.length}, с фото: ${withPhotos.length}, явно про магазин: ${storeFirst.length}`);

  const photoMap = new Map();
  for (const post of withPhotos) {
    const priority = looksLikeStorePost(post.text) ? 2 : 1;
    for (const photo of post.photos) {
      const id = `${photo.ownerId}_${photo.photoId}`;
      const prev = photoMap.get(id);
      if (!prev || priority > prev.priority) {
        photoMap.set(id, { ...photo, post, priority });
      }
    }
  }

  const downloaded = [];
  for (const [id, item] of photoMap) {
    const filename = `vk-${id}.jpg`;
    const dest = resolve(OUT_DIR, filename);
    if (existsSync(dest)) {
      downloaded.push({ id, file: filename, skipped: true, priority: item.priority, postId: item.post.postId });
      continue;
    }
    try {
      const src = await largestPhotoUrl(page, item.href);
      if (!src) {
        console.warn("Нет URL", id);
        continue;
      }
      await downloadFile(src, dest);
      downloaded.push({
        id,
        file: filename,
        src,
        priority: item.priority,
        postId: item.post.postId,
        query: item.post.query,
        text: item.post.text.slice(0, 280),
      });
      console.log(`OK p${item.priority}`, filename);
      await sleep(180);
    } catch (error) {
      console.warn("FAIL", id, error.message);
    }
  }

  writeFileSync(
    META_PATH,
    JSON.stringify(
      {
        collectedAt: new Date().toISOString(),
        posts: allPosts.length,
        photos: downloaded.length,
        storeLikePosts: storeFirst.map((p) => ({
          postId: p.postId,
          href: p.href,
          text: p.text.slice(0, 400),
          photos: p.photos.map((ph) => `${ph.ownerId}_${ph.photoId}`),
        })),
        files: downloaded,
      },
      null,
      2,
    ),
    "utf8",
  );

  await browser.close();
  console.log(`Готово: ${downloaded.length} фото → ${OUT_DIR}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
