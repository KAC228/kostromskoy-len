#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VkApi } from './lib/vk-api.mjs';
import { loadEnv } from './lib/load-env.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_PATH = path.join(ROOT, 'scripts', 'data', 'vk-market-full.json');

loadEnv(ROOT);

function pickMaxPhotoUrl(photoObj) {
  if (!photoObj || !Array.isArray(photoObj.sizes) || photoObj.sizes.length === 0) {
    return '';
  }
  const sorted = [...photoObj.sizes].sort(
    (a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0),
  );
  return sorted[0]?.url || '';
}

async function main() {
  const accessToken = process.env.VK_ACCESS_TOKEN?.trim();
  const groupInput = process.env.VK_GROUP_ID?.trim() || 'linen44';
  if (!accessToken) {
    throw new Error('VK_ACCESS_TOKEN не задан в .env.local');
  }

  let prevIds = new Set();
  if (fs.existsSync(OUT_PATH)) {
    const prev = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8'));
    for (const it of prev.items || []) {
      prevIds.add(Number(it.id));
    }
  }

  const api = new VkApi({ accessToken });
  const groupId = await api.resolveGroupId(groupInput);

  const rawItems = [];
  const count = 50;
  let offset = 0;

  while (true) {
    let resp = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        resp = await api.call('market.get', {
          owner_id: -Math.abs(groupId),
          count,
          offset,
          extended: 1,
        });
        break;
      } catch (err) {
        if (attempt === 3) throw err;
        console.warn(`Повтор запроса offset=${offset} (попытка ${attempt + 1}/3): ${err.message}`);
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    const batch = resp?.items ?? [];
    rawItems.push(...batch);
    console.log(`Загружено ${rawItems.length}${resp?.count ? ` из ${resp.count}` : ''}...`);
    if (batch.length < count) {
      break;
    }
    offset += count;
  }

  const items = rawItems.map((item) => {
    const photos = (Array.isArray(item.photos) ? item.photos : [])
      .map(pickMaxPhotoUrl)
      .filter(Boolean);
    if (photos.length === 0 && item.thumb_photo) {
      photos.push(item.thumb_photo);
    }
    const photo = photos[0] || item.thumb_photo || '';
    const thumb = item.thumb_photo || photo;

    return {
      id: item.id,
      name: (item.title || '').trim(),
      price: item.price?.amount ? Math.round(Number(item.price.amount) / 100) : 0,
      category: item.category?.name || '',
      category_id: item.category?.id ?? null,
      availability: item.availability ?? 0,
      desc: item.description || '',
      photo,
      photos,
      url: `https://vk.com/market-${groupId}?w=product-${groupId}_${item.id}`,
      thumb,
    };
  });

  const nextIds = new Set(items.map((it) => Number(it.id)));
  const added = items.filter((it) => !prevIds.has(Number(it.id)));
  const removedCount = [...prevIds].filter((id) => !nextIds.has(id)).length;
  const unavailableCount = items.filter((it) => it.availability !== 0).length;
  const categories = [...new Set(items.map((it) => it.category).filter(Boolean))].sort();

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(
    OUT_PATH,
    JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        group_id: groupId,
        count: items.length,
        items,
      },
      null,
      2,
    ),
    'utf8',
  );

  console.log(`Выгрузка VK Market завершена: было ${prevIds.size}, стало ${items.length}`);
  console.log(`Новых товаров: ${added.length}, удалено: ${removedCount}, недоступных (availability!=0): ${unavailableCount}`);
  if (added.length > 0) {
    console.log('Новые ID:', added.slice(0, 15).map((x) => `${x.id} (${x.name})`).join('; '));
  }
  console.log('Категории VK:', JSON.stringify(categories));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
