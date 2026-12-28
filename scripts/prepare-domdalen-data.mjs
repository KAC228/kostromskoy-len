import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VK_FULL_PATH = path.join(ROOT, 'scripts', 'data', 'vk-market-full.json');
const VK_REL_PATH = path.join(ROOT, 'scripts', 'data', 'vk-related-recommendations.json');
const PHOTOS_DIR = path.join(ROOT, 'public', 'photos');
const STORE_DIR = path.join(ROOT, 'Магазин');
const OUT_IMG_DIR = path.join(ROOT, 'public', 'catalog-img');
const OUT_VID_DIR = path.join(ROOT, 'public', 'videos');
const OUT_JSON_PATH = path.join(ROOT, 'src', 'data', 'catalog.json');
const CUSTOM_CATALOG_PATH = path.join(ROOT, 'src', 'data', 'custom-catalog.json');

const CATEGORY_MAP = {
  'Одеяла': { slug: 'blankets', label: 'Одеяла', fulfillment: 'instant', weightKg: 2.4 },
  'Электроодеяла': { slug: 'blankets', label: 'Одеяла', fulfillment: 'instant', weightKg: 2.4 },
  'Подушки': { slug: 'pillows', label: 'Подушки', fulfillment: 'instant', weightKg: 1.2 },
  'Подушки декоративные': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.6 },
  'Постельное бельё': { slug: 'bedding', label: 'Постельное бельё', fulfillment: 'instant', weightKg: 2.2 },
  'Наволочки, простыни, пододеяльники': { slug: 'bedding', label: 'Постельное бельё', fulfillment: 'instant', weightKg: 1.1 },
  'Пледы': { slug: 'plaids', label: 'Пледы и покрывала', fulfillment: 'confirm', weightKg: 1.8 },
  'Покрывала': { slug: 'plaids', label: 'Пледы и покрывала', fulfillment: 'confirm', weightKg: 1.9 },
  'Одеяла, пледы и покрывала': { slug: 'plaids', label: 'Пледы и покрывала', fulfillment: 'confirm', weightKg: 1.8 },
  'Скатерти': { slug: 'table', label: 'Скатерти и салфетки', fulfillment: 'confirm', weightKg: 0.8 },
  'Салфетки': { slug: 'table', label: 'Скатерти и салфетки', fulfillment: 'confirm', weightKg: 0.35 },
  'Полотенца, халаты': { slug: 'towels', label: 'Полотенца и халаты', fulfillment: 'confirm', weightKg: 0.65 },
  'Полотенца кухонные': { slug: 'towels', label: 'Полотенца и халаты', fulfillment: 'confirm', weightKg: 0.3 },
  'Фартуки кухонные': { slug: 'kitchen', label: 'Кухонный текстиль', fulfillment: 'confirm', weightKg: 0.4 },
  'Прихватки и рукавицы': { slug: 'kitchen', label: 'Кухонный текстиль', fulfillment: 'confirm', weightKg: 0.25 },
  'Грелки для чайников': { slug: 'kitchen', label: 'Кухонный текстиль', fulfillment: 'confirm', weightKg: 0.3 },
  'Шторы и тюль': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 1.5 },
  'Куклы для декора': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.5 },
  'Сувениры и подарки': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.4 },
  'Сумки': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.4 },
  'Носки, чулки и колготки': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.2 },
  'Мягкие игрушки': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.45 },
  'Мёд и варенья': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.6 },
  'Чай': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.25 },
  'Соль': { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.5 },
};

const CATEGORY_FALLBACK = {
  blankets: '/store/cat-blankets.webp',
  pillows: '/store/cat-pillows.webp',
  bedding: '/store/cat-bedding.webp',
  plaids: '/store/cat-plaids.webp',
  table: '/store/cat-table.webp',
  towels: '/store/cat-towels.webp',
  kitchen: '/store/cat-kitchen.webp',
  home: '/store/window-tea.webp',
};

const VIDEO_KEYWORDS = [
  { file: 'аврора.mp4', slug: 'avrora.mp4', keyword: 'аврора' },
  { file: 'адажио.mp4', slug: 'adazhio.mp4', keyword: 'адажио' },
  { file: 'классика.mp4', slug: 'klassika.mp4', keyword: 'классика' },
  { file: 'кружево-150.mp4', slug: 'kruzhevo-150.mp4', keyword: 'кружево' },
  { file: 'кружево-300.mp4', slug: 'kruzhevo-300.mp4', keyword: 'кружево' },
  { file: 'луара-150.mp4', slug: 'luara-150.mp4', keyword: 'луара' },
  { file: 'фиона-300.mp4', slug: 'fiona-300.mp4', keyword: 'фиона' },
  { file: 'ясмина.mp4', slug: 'yasmina.mp4', keyword: 'ясмина' },
];

function cleanDescription(desc = '') {
  return desc
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractComposition(desc = '', categorySlug = '') {
  const m = desc.match(/(?:состав|ткань|чехол|наполнитель)[^.\n]{3,90}/i);
  if (m) return m[0].trim();
  if (categorySlug === 'blankets' || categorySlug === 'pillows') {
    return 'Натуральный костромской лён, дышащее волокно';
  }
  if (categorySlug === 'home') {
    return 'Натуральные материалы, ручной отбор';
  }
  return '100% натуральный костромской лён';
}

function extractSizes(name = '', desc = '', basePrice = 0, categorySlug = '') {
  const text = `${name}\n${desc}`;
  const sizes = [];

  // Ищем явные размеры вида 150х220, 145*205, 50x70
  const dimMatches = [...text.matchAll(/(\d{2,3})\s*[хx×*]\s*(\d{2,3})\s*(?:см)?/gi)];
  const seen = new Set();
  for (const m of dimMatches) {
    const label = `${m[1]}×${m[2]} см`;
    if (!seen.has(label) && sizes.length < 4) {
      seen.add(label);
      sizes.push({ label, price: basePrice });
    }
  }

  // Для одеял и постельного добавляем типовые варианты, если не нашли размеров
  if (sizes.length === 0 && (categorySlug === 'blankets' || categorySlug === 'bedding')) {
    return [
      { label: '1.5-спальное', price: basePrice },
      { label: '2-спальное', price: basePrice + 400 },
      { label: 'Евро', price: basePrice + 800 },
    ];
  }

  if (sizes.length === 0) {
    return [{ label: 'Стандарт', price: basePrice }];
  }

  return sizes;
}

async function optimizeImage(srcPath, destPath) {
  await sharp(srcPath)
    .rotate()
    .resize({ width: 640, height: 800, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 65, effort: 6, smartSubsample: true })
    .toFile(destPath);
}

async function main() {
  fs.mkdirSync(OUT_IMG_DIR, { recursive: true });
  fs.mkdirSync(OUT_VID_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });

  const vkRaw = JSON.parse(fs.readFileSync(VK_FULL_PATH, 'utf8'));
  const items = vkRaw.items || [];

  let relMap = new Map();
  if (fs.existsSync(VK_REL_PATH)) {
    const relRaw = JSON.parse(fs.readFileSync(VK_REL_PATH, 'utf8'));
    for (const r of relRaw.items || []) {
      relMap.set(String(r.item_id), (r.related_item_ids || []).map(String));
    }
  }

  // Подготовка видео (копируем только <= 8 MB)
  const availableVideos = [];
  if (fs.existsSync(STORE_DIR)) {
    for (const v of VIDEO_KEYWORDS) {
      const src = path.join(STORE_DIR, v.file);
      if (fs.existsSync(src)) {
        const stat = fs.statSync(src);
        if (stat.size <= 8 * 1024 * 1024) {
          const dest = path.join(OUT_VID_DIR, v.slug);
          if (!fs.existsSync(dest)) {
            fs.copyFileSync(src, dest);
          }
          availableVideos.push({ ...v, publicUrl: `/videos/${v.slug}` });
        }
      }
    }
  }

  console.log(`Найдено товаров ВК: ${items.length}, видео <= 8MB: ${availableVideos.length}`);

  const catalog = [];
  let imgCount = 0;
  let missingCount = 0;
  let downloadedCount = 0;
  const usedImgFiles = new Set();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.availability === 1) {
      continue;
    }
    const id = String(item.id);
    let meta = CATEGORY_MAP[item.category] || {
      slug: 'home',
      label: 'Для дома и подарков',
      fulfillment: 'confirm',
      weightKg: 0.6,
    };

    if (
      item.category === 'Одеяла, пледы и покрывала' &&
      /^одеял/i.test((item.name || '').trim()) &&
      !/покрывал/i.test(item.name || '')
    ) {
      meta = { slug: 'blankets', label: 'Одеяла', fulfillment: 'instant', weightKg: 2.4 };
    }

    if (/сидушк/i.test(item.name || '')) {
      meta = { slug: 'home', label: 'Для дома и подарков', fulfillment: 'confirm', weightKg: 0.6 };
    }

    const images = [];
    const suffixes = ['', '-2', '-3'];
    const vkPhotos = Array.isArray(item.photos) ? item.photos : [];
    for (let sIdx = 0; sIdx < suffixes.length; sIdx++) {
      const suf = suffixes[sIdx];
      const srcWebp = path.join(PHOTOS_DIR, `${id}${suf}.webp`);
      const outName = `${id}${suf}.webp`;
      const destWebp = path.join(OUT_IMG_DIR, outName);

      if (!fs.existsSync(srcWebp) && vkPhotos[sIdx]) {
        try {
          const res = await fetch(vkPhotos[sIdx], { signal: AbortSignal.timeout(15000) });
          if (res.ok) {
            const buf = Buffer.from(await res.arrayBuffer());
            await sharp(buf).rotate().webp({ quality: 86 }).toFile(srcWebp);
            downloadedCount++;
            if (downloadedCount % 20 === 0) {
              console.log(`Скачано новых фото из VK: ${downloadedCount}...`);
            }
          }
        } catch (err) {
          console.warn(`Не удалось скачать фото ${id}${suf}: ${err.message}`);
        }
      }

      if (fs.existsSync(srcWebp)) {
        if (!fs.existsSync(destWebp)) {
          await optimizeImage(srcWebp, destWebp);
        }
        images.push(`/catalog-img/${outName}`);
        usedImgFiles.add(outName);
        imgCount++;
      }
    }

    if (images.length === 0) {
      missingCount++;
      images.push(CATEGORY_FALLBACK[meta.slug] || '/store/cat-bedding.webp');
    }

    const nameLower = (item.name || '').toLowerCase();
    const matchedVideo = availableVideos.find((v) => nameLower.includes(v.keyword));

    const cleanDesc = cleanDescription(item.desc || '');
    const price = Number(item.price) || 0;
    const isFeatured =
      meta.fulfillment === 'instant' &&
      (/подснежник|фиона|италия|опера|классика|кружево|аврора|подушка льняная 50/i.test(item.name) || i < 15);

    const stock =
      item.availability === 2
        ? 0
        : meta.fulfillment === 'instant'
          ? 6 + (Number(id.slice(-2)) % 9)
          : null;

    catalog.push({
      id,
      name: (item.name || '').trim(),
      price,
      category: meta.slug,
      categoryLabel: meta.label,
      vkCategory: item.category || meta.label,
      fulfillment: meta.fulfillment,
      stock,
      weightKg: meta.weightKg,
      composition: extractComposition(cleanDesc, meta.slug),
      sizes: extractSizes(item.name, cleanDesc, price, meta.slug),
      description: cleanDesc,
      images,
      video: matchedVideo ? matchedVideo.publicUrl : null,
      vkUrl: item.url || `https://vk.com/market/product/dom-da-len-${id}`,
      featured: Boolean(isFeatured),
      relatedIds: [],
    });
  }

  // Подмешиваем ручные правки и отдельные товары сайта из src/data/custom-catalog.json
  let customCount = 0;
  let overrideCount = 0;
  if (fs.existsSync(CUSTOM_CATALOG_PATH)) {
    try {
      const customData = JSON.parse(fs.readFileSync(CUSTOM_CATALOG_PATH, 'utf8'));
      const overrides = customData.overrides || {};
      const catLabels = {
        blankets: 'Одеяла',
        pillows: 'Подушки',
        bedding: 'Постельное бельё',
        plaids: 'Пледы и покрывала',
        table: 'Скатерти и салфетки',
        towels: 'Полотенца и халаты',
        kitchen: 'Кухонный текстиль',
        home: 'Для дома и подарков',
      };

      for (let idx = 0; idx < catalog.length; idx++) {
        const p = catalog[idx];
        const ov = overrides[p.id];
        if (!ov) continue;
        overrideCount++;
        const nextCategory = ov.category || p.category;
        catalog[idx] = {
          ...p,
          ...ov,
          category: nextCategory,
          categoryLabel: ov.category ? (catLabels[nextCategory] || p.categoryLabel) : p.categoryLabel,
          sizes: Array.isArray(ov.sizes) && ov.sizes.length > 0 ? ov.sizes : p.sizes,
          images: Array.isArray(ov.images) && ov.images.length > 0 ? ov.images : p.images,
        };
      }

      const existingIds = new Set(catalog.map((p) => p.id));
      for (const cp of customData.customProducts || []) {
        if (!cp || !cp.id || existingIds.has(String(cp.id))) continue;
        const catSlug = cp.category || 'home';
        catalog.unshift({
          id: String(cp.id),
          name: String(cp.name || 'Новый товар').trim(),
          price: Number(cp.price) || 0,
          category: catSlug,
          categoryLabel: catLabels[catSlug] || 'Для дома и подарков',
          vkCategory: catLabels[catSlug] || 'Для дома и подарков',
          fulfillment: cp.fulfillment || 'instant',
          stock: cp.stock === undefined ? 5 : cp.stock,
          weightKg: Number(cp.weightKg) || 1.2,
          composition: cp.composition || '100% натуральный костромской лён',
          sizes:
            Array.isArray(cp.sizes) && cp.sizes.length > 0
              ? cp.sizes
              : [{ label: 'Стандарт', price: Number(cp.price) || 0 }],
          colors: Array.isArray(cp.colors) ? cp.colors : [],
          description: cp.description || '',
          images:
            Array.isArray(cp.images) && cp.images.length > 0
              ? cp.images
              : [CATEGORY_FALLBACK[catSlug] || '/store/cat-bedding.webp'],
          video: cp.video || null,
          vkUrl: cp.vkUrl || '',
          featured: Boolean(cp.featured),
          relatedIds: Array.isArray(cp.relatedIds) ? cp.relatedIds : [],
          hidden: Boolean(cp.hidden),
          isCustom: true,
        });
        customCount++;
      }
    } catch (err) {
      console.warn(`Не удалось прочитать custom-catalog.json: ${err.message}`);
    }
  }

  // Заполняем relatedIds (4 штуки на каждый товар)
  const idSet = new Set(catalog.map((p) => p.id));
  const byCategory = new Map();
  for (const p of catalog) {
    if (p.hidden) continue;
    if (!byCategory.has(p.category)) byCategory.set(p.category, []);
    byCategory.get(p.category).push(p.id);
  }

  for (const p of catalog) {
    const rec = (relMap.get(p.id) || []).filter((rid) => rid !== p.id && idSet.has(rid));
    const result = [...new Set(rec)].slice(0, 4);

    if (result.length < 4) {
      // Добираем из смежных или той же категории
      const pool = [
        ...(byCategory.get('pillows') || []),
        ...(byCategory.get('bedding') || []),
        ...(byCategory.get(p.category) || []),
        ...(byCategory.get('plaids') || []),
      ];
      for (const candidate of pool) {
        if (candidate !== p.id && !result.includes(candidate)) {
          result.push(candidate);
          if (result.length >= 4) break;
        }
      }
    }
    p.relatedIds = result;
  }

  let removedImgs = 0;
  for (const file of fs.readdirSync(OUT_IMG_DIR)) {
    if (!usedImgFiles.has(file)) {
      fs.unlinkSync(path.join(OUT_IMG_DIR, file));
      removedImgs++;
    }
  }

  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify(catalog, null, 2), 'utf8');
  console.log(`Готово: ${catalog.length} товаров в src/data/catalog.json (своих: ${customCount}, с ручными правками: ${overrideCount})`);
  console.log(`Изображений в public/catalog-img: ${imgCount} (скачано новых: ${downloadedCount}, удалено устаревших: ${removedImgs}), fallback без фото: ${missingCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
