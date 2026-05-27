import type { CategoryId } from "./categories";

export type Product = {
  slug: string;
  name: string;
  category: CategoryId;
  shortDescription: string;
  description: string;
  composition?: string;
  sizes?: string[];
  colors?: string[];
  priceFrom: number;
  priceNote?: string;
  image: string;
  inStore: boolean;
  wbUrl?: string;
  ozonUrl?: string;
  wbArticle?: string;
  ozonArticle?: string;
  care?: string;
};

export const products: Product[] = [
  {
    slug: "odeyalo-uzor",
    name: "Одеяло облегчённое «Узор»",
    category: "bedding",
    shortDescription: "Льняное волокно в наполнителе, чехол 100% хлопок",
    description:
      "Облегчённое одеяло с льняным наполнителем. Чехол из 100% хлопка. В наполнителе 60% льняного волокна и 40% полиэфирного волокна для долговечности. Подходит для стирки при 40°C.",
    composition: "Чехол: 100% хлопок. Наполнитель: 60% лён, 40% ПЭВ",
    sizes: ["215×240 см"],
    priceFrom: 4000,
    priceNote: "Цена при заказе через VK может отличаться от маркетплейса",
    image:
      "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80",
    inStore: true,
    ozonUrl:
      "https://www.ozon.ru/seller/kostromskoy-len/",
    wbUrl:
      "https://www.wildberries.ru/brands/311011792-kostromskoy-len",
    care: "Стирка до 40°C, деликатный режим",
  },
  {
    slug: "podushka-len-50x70",
    name: "Подушка льняная",
    category: "bedding",
    shortDescription: "Гипоаллергенная, регулирует температуру",
    description:
      "Чехол 70% лён, 30% хлопок. Наполнитель: 60% лён, 40% ПЭВ, внутри — искусственный лебяжий пух. Все материалы гипоаллергенны.",
    composition: "Чехол: 70% лён, 30% хлопок",
    sizes: ["50×70 см", "70×70 см"],
    priceFrom: 1400,
    image:
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&q=80",
    inStore: true,
    wbArticle: "256290722",
    ozonArticle: "1590140186",
    wbUrl:
      "https://www.wildberries.ru/brands/311011792-kostromskoy-len",
    ozonUrl: "https://www.ozon.ru/seller/kostromskoy-len/",
    care: "Деликатная стирка, сушка в расправленном виде",
  },
  {
    slug: "pled-muslin",
    name: "Плед муслиновый",
    category: "blankets",
    shortDescription: "100% хлопок, мягкость и нежность",
    description:
      "Пледы из муслина — настоящая мягкость. Состав 100% хлопок. Размеры могут варьироваться в зависимости от партии.",
    composition: "100% хлопок",
    sizes: ["200×230 см"],
    colors: ["бежевый", "молочный", "серый", "другие — уточняйте"],
    priceFrom: 4000,
    image:
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    inStore: true,
    wbUrl:
      "https://www.wildberries.ru/brands/311011792-kostromskoy-len",
    ozonUrl: "https://www.ozon.ru/seller/kostromskoy-len/",
  },
  {
    slug: "pled-steganiy-bahroma",
    name: "Плед стёганый с бахромой",
    category: "blankets",
    shortDescription: "80% хлопок, 20% вискоза",
    description:
      "Стёганые пледы с бахромой по краям. Очень приятные на ощупь, уютные расцветки для любого интерьера.",
    composition: "80% хлопок, 20% вискоза",
    sizes: ["235×235 см"],
    colors: ["молочный", "беж", "серо-голубой", "пудра"],
    priceFrom: 4500,
    image:
      "https://images.unsplash.com/photo-1616628182508-836e68e3e0e5?w=800&q=80",
    inStore: true,
    wbUrl:
      "https://www.wildberries.ru/brands/311011792-kostromskoy-len",
    ozonUrl: "https://www.ozon.ru/seller/kostromskoy-len/",
  },
  {
    slug: "skatert-bezhevaya",
    name: "Скатерть льняная",
    category: "table",
    shortDescription: "Прямоугольные и круглые размеры",
    description:
      "Скатерти в тон с салфетками. Доступны бежевый и зелёный цвета. Размеры от 100×150 до 180×360 см, круги и овалы — уточняйте наличие.",
    composition: "Лён и хлопок (уточняйте по модели)",
    sizes: [
      "круг 150–220 см",
      "прямоугольник 110×150 — 180×360 см",
    ],
    colors: ["бежевый", "зелёный"],
    priceFrom: 3000,
    image:
      "https://images.unsplash.com/photo-1615874959473-d37f41ebc44f?w=800&q=80",
    inStore: true,
    wbUrl:
      "https://www.wildberries.ru/brands/311011792-kostromskoy-len",
    ozonUrl: "https://www.ozon.ru/seller/kostromskoy-len/",
  },
  {
    slug: "navolochka-dekor",
    name: "Декоративная наволочка",
    category: "decor",
    shortDescription: "45×45 см, вышивка или вязка",
    description:
      "Большой выбор декоративных наволочек для интерьера. Размер 45×45 см.",
    composition: "Лён и хлопок (уточняйте по модели)",
    sizes: ["45×45 см"],
    priceFrom: 600,
    priceNote: "Вышивка — от 600 ₽, вязка — от 800 ₽",
    image:
      "https://images.unsplash.com/photo-1584100936595-c0654b9a2f91?w=800&q=80",
    inStore: true,
    wbUrl:
      "https://www.wildberries.ru/brands/311011792-kostromskoy-len",
    ozonUrl: "https://www.ozon.ru/seller/kostromskoy-len/",
  },
  {
    slug: "polotentse-goroshek",
    name: "Полотенце махровое «Горошек»",
    category: "towels",
    shortDescription: "100% хлопок",
    description: "Махровые полотенца с рисунком «горошек». Мягкие и впитывающие.",
    composition: "100% хлопок",
    sizes: ["50×90 см", "70×140 см"],
    colors: ["белый", "беж", "серый", "коричневый", "розовый", "синий"],
    priceFrom: 600,
    priceNote: "50×90 — от 600 ₽, 70×140 — от 1200 ₽",
    image:
      "https://images.unsplash.com/photo-1616628188465-4c44f8a840e0?w=800&q=80",
    inStore: true,
    wbUrl:
      "https://www.wildberries.ru/brands/311011792-kostromskoy-len",
    ozonUrl: "https://www.ozon.ru/seller/kostromskoy-len/",
  },
  {
    slug: "noski-kostromskie",
    name: "Костромские носочки",
    category: "socks",
    shortDescription: "Традиционное изделие с характером",
    description:
      "Носочки из ассортимента магазина — уютный подарок и повседневная носка.",
    composition: "Натуральные волокна (уточняйте по модели)",
    priceFrom: 300,
    image:
      "https://images.unsplash.com/photo-1586350977771-b3b0e50d0c38?w=800&q=80",
    inStore: true,
    wbUrl:
      "https://www.wildberries.ru/brands/311011792-kostromskoy-len",
    ozonUrl: "https://www.ozon.ru/seller/kostromskoy-len/",
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getProductsByCategory(category: CategoryId): Product[] {
  return products.filter((p) => p.category === category);
}

export const featuredSlugs = [
  "odeyalo-uzor",
  "podushka-len-50x70",
  "pled-muslin",
  "skatert-bezhevaya",
  "polotentse-goroshek",
  "pled-steganiy-bahroma",
];
