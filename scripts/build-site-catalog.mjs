/**
 * Прайс Яндекс Карт / VK Market → src/data/catalog.json для витрины.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CANDIDATES = [
  path.join(ROOT, "scripts", "data", "price-list-yandex-maps.yml"),
  path.join(process.env.USERPROFILE || "", "Downloads", "price-list-yandex-maps.yml"),
];

const CATEGORY_MAP = {
  Одеяла: "bedding",
  Подушки: "bedding",
  Электроодеяла: "bedding",
  "Постельное бельё": "bedlinen",
  "Наволочки, простыни, пододеяльники": "bedlinen",
  Пледы: "blankets",
  Покрывала: "blankets",
  "Одеяла, пледы и покрывала": "blankets",
  Скатерти: "table",
  Салфетки: "table",
  "Фартуки кухонные": "kitchen",
  "Полотенца кухонные": "kitchen",
  "Грелки для чайников": "kitchen",
  "Прихватки и рукавицы": "kitchen",
  "Полотенца, халаты": "towels",
};

const FEATURED_NAMES = [
  'Одеяло льняное "Италия"',
  'Одеяло льняное "Фиона"',
  "КПБ Фиона",
  'Плед стеганый евро "Версаль"',
  "Одеяло льняное однотонное",
  "Скатерть льняная Фиалочка",
  "Подушка льняная 50х70 см",
  "КПБ Подснежник",
  'Одеяло льняное "Подснежник"',
  'Одеяло льняное "Опера" всеесезонное',
  'Одеяло льняное "Опера" всесезонное',
];

const CYR_MAP = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "j",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "c",
  ч: "ch",
  ш: "sh",
  щ: "sch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

function decodeXml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function tag(block, name) {
  const match = block.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return match ? decodeXml(match[1]).trim() : "";
}

function tags(block, name) {
  return [...block.matchAll(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, "g"))].map(
    (match) => decodeXml(match[1]).trim(),
  );
}

function attr(block, name) {
  const match = block.match(new RegExp(`${name}="([^"]*)"`));
  return match ? decodeXml(match[1]) : "";
}

function normalizeName(value) {
  return (value || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[«»""]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(name, id) {
  const translit = name
    .toLowerCase()
    .replace(/ё/g, "е")
    .split("")
    .map((ch) => CYR_MAP[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${translit || "tovar"}-${id}`;
}

function isSpecLine(line) {
  return /^(состав|наполнитель|плотность|уход|ткань)([:\s]|$)/i.test(line);
}

function parseDetails(description) {
  const [leadRaw, pricesRaw] = description.split(/Размеры и цены:\s*/);
  const lines = (leadRaw || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const specLines = [];
  const bodyLines = [];
  for (const line of lines) {
    if (isSpecLine(line)) specLines.push(line);
    else bodyLines.push(line);
  }

  const composition = specLines
    .filter((line) => /^(состав|наполнитель|плотность|ткань)/i.test(line))
    .join(". ");
  const careLine = specLines.find((line) => /^уход/i.test(line));
  const care = careLine ? careLine.replace(/^уход:\s*/i, "") : undefined;

  const variants = [];
  let season = "";
  for (const raw of (pricesRaw || "").split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    if (
      /^(летн|всесезон|межсезон|демисезон|облегч)/i.test(line) &&
      !/₽/.test(line)
    ) {
      season = line.replace(/\(.*?\)/g, "").replace(/[:.]+$/g, "").trim();
      continue;
    }
    const match = line.match(/^(.+?)\s+[—–-]\s+(\d[\d\s]*)\s*₽/);
    if (!match) continue;
    const size = match[1].trim();
    variants.push({
      label: season ? `${season}, ${size}` : size,
      price: Number(match[2].replace(/\s/g, "")),
    });
  }

  return {
    description: bodyLines.join("\n\n"),
    composition: composition || undefined,
    care,
    variants,
    sizes: variants.map((item) => item.label),
  };
}

function photoKey(url) {
  try {
    return decodeURIComponent(new URL(url).pathname);
  } catch {
    return url;
  }
}

function orderPhotos(ymlPhotos, vkItem) {
  const seen = new Set();
  const ordered = [];
  const add = (url) => {
    if (!url || typeof url !== "string") return;
    const key = photoKey(url);
    if (seen.has(key)) return;
    seen.add(key);
    ordered.push(url);
  };
  add(vkItem?.photo);
  for (const url of vkItem?.photos || []) add(url);
  for (const url of ymlPhotos) add(url);
  return ordered;
}

function shortText(vkCategory, details) {
  if (details.composition) {
    const first = details.composition
      .split(". ")[0]
      .replace(/^состав чехла:\s*/i, "")
      .replace(/^состав:\s*/i, "")
      .trim();
    if (first && first.length < 90) return first;
  }
  return vkCategory;
}

const CAT_ORDER = [
  "bedding",
  "bedlinen",
  "blankets",
  "table",
  "kitchen",
  "towels",
  "gifts",
];

function resolveSource() {
  for (const file of CANDIDATES) {
    if (file && fs.existsSync(file)) return file;
  }
  throw new Error("Не найден price-list-yandex-maps.yml");
}

function localGallery(vkId) {
  const dir = path.join(ROOT, "public", "photos");
  const cover = path.join(dir, `${vkId}.webp`);
  if (!fs.existsSync(cover)) return null;
  const extras = [];
  for (let i = 2; i <= 5; i += 1) {
    const file = path.join(dir, `${vkId}-${i}.webp`);
    if (fs.existsSync(file)) extras.push(`/photos/${vkId}-${i}.webp`);
  }
  return {
    image: `/photos/${vkId}.webp`,
    gallery: [`/photos/${vkId}.webp`, ...extras],
  };
}

function main() {
  const source = resolveSource();
  const yml = fs.readFileSync(source, "utf8");
  const vkPath = path.join(ROOT, "scripts", "data", "vk-market-full.json");
  const vkItems = fs.existsSync(vkPath)
    ? Object.fromEntries(
        JSON.parse(fs.readFileSync(vkPath, "utf8")).items.map((item) => [
          item.id,
          item,
        ]),
      )
    : {};

  const categories = new Map(
    [...yml.matchAll(/<category id="(\d+)">([^<]+)<\/category>/g)].map((match) => [
      match[1],
      decodeXml(match[2]),
    ]),
  );

  const featuredSet = new Set(FEATURED_NAMES.map(normalizeName));
  const usedSlugs = new Set();
  const products = [];

  for (const match of yml.matchAll(/<offer\b[^>]*>[\s\S]*?<\/offer>/g)) {
    const block = match[0];
    const vkId = Number(attr(block, "id"));
    const name = tag(block, "name");
    const vkCategory = categories.get(tag(block, "categoryId")) || "Товары";
    const category = CATEGORY_MAP[vkCategory] || "gifts";
    const priceFrom = Number(tag(block, "price")) || 0;
    const ymlPhotos = tags(block, "picture").filter(Boolean);
    const gallery = orderPhotos(ymlPhotos, vkItems[vkId]);
    const local = localGallery(vkId);
    const fullDescription = tag(block, "description");
    const details = parseDetails(fullDescription);
    let slug = slugify(name, vkId);
    if (usedSlugs.has(slug)) slug = `${slug}-${vkId}`;
    usedSlugs.add(slug);

    products.push({
      slug,
      vkId,
      name,
      category,
      vkCategory,
      shortDescription: shortText(vkCategory, details),
      description: details.description || fullDescription,
      composition: details.composition,
      care: details.care,
      variants: details.variants,
      sizes: details.sizes.length ? details.sizes : undefined,
      priceFrom,
      image: local?.image || gallery[0] || "",
      gallery: local?.gallery || (gallery.length ? gallery : undefined),
      inStore: attr(block, "available") === "true",
      vkUrl: tag(block, "url"),
      featured: featuredSet.has(normalizeName(name)),
    });
  }

  products.sort((a, b) => {
    const cat = CAT_ORDER.indexOf(a.category) - CAT_ORDER.indexOf(b.category);
    if (cat !== 0) return cat;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return a.name.localeCompare(b.name, "ru");
  });

  const featured = products.filter((item) => item.featured);
  const output = {
    source: path.relative(ROOT, source).replaceAll("\\", "/"),
    generatedAt: new Date().toISOString().slice(0, 10),
    count: products.length,
    products,
  };

  const dest = path.join(ROOT, "src", "data", "catalog.json");
  fs.writeFileSync(dest, JSON.stringify(output, null, 2), "utf8");

  const byCategory = {};
  for (const item of products) {
    byCategory[item.category] = (byCategory[item.category] || 0) + 1;
  }

  console.log(`source=${source}`);
  console.log(`products=${products.length} featured=${featured.length}`);
  console.log(JSON.stringify(byCategory, null, 2));
  console.log(
    "featured names:",
    featured.map((item) => item.name).join(" | ") || "(none)",
  );
  console.log(`wrote=${dest}`);
}

main();
