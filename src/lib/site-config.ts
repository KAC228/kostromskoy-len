import type { CategorySlug } from '@/types/catalog';

export const SITE_CONFIG = {
  brandName: 'Дом да Лён',
  tagline: 'Натуральный костромской лён для дома',
  city: 'Кострома',
  address: 'г. Кострома, ул. Красные Ряды, 1',
  hours: 'Ежедневно 9:00–19:00',
  email: 'mhkasatkin@gmail.com',
  phone: '+7 (962) 184-40-76',
  phoneHref: 'tel:+79621844076',
  vkUrl: 'https://vk.com/linen44',
  vkMessagesUrl: 'https://vk.me/linen44',
  telegramHandle: '@ice_kac',
  telegramUrl: 'https://t.me/ice_kac',
  wildberriesUrl: 'https://www.wildberries.ru/brands/311011792-kostromskoy-len',
  ozonUrl: 'https://www.ozon.ru/seller/kostromskoy-len/',
  yandexOrgId: '130720305738',
  yandexMapsUrl: 'https://yandex.ru/maps/org/dom_da_lyon/130720305738/',
  legal: {
    owner: 'ИП Касаткина Л.В.',
    inn: '440108602871',
  },
} as const;

export const CATEGORIES: {
  slug: CategorySlug;
  label: string;
  shortDesc: string;
  image: string;
  fulfillmentNote: string;
}[] = [
  {
    slug: 'blankets',
    label: 'Одеяла',
    shortDesc: 'Дышащие всесезонные и облегчённые одеяла с натуральным льняным волокном',
    image: '/store/cat-blankets.webp',
    fulfillmentNote: 'Точные остатки · оплата сразу',
  },
  {
    slug: 'pillows',
    label: 'Подушки',
    shortDesc: 'Льняные подушки 50×70 и 70×70 с комфортной поддержкой головы',
    image: '/store/cat-pillows.webp',
    fulfillmentNote: 'Точные остатки · оплата сразу',
  },
  {
    slug: 'bedding',
    label: 'Постельное бельё',
    shortDesc: 'Комплекты из умягчённого костромского льна, простыни и наволочки',
    image: '/store/cat-bedding.webp',
    fulfillmentNote: 'Точные остатки · оплата сразу',
  },
  {
    slug: 'plaids',
    label: 'Пледы и покрывала',
    shortDesc: 'Уютные пледы и стёганые покрывала для спальни и гостиной',
    image: '/store/cat-plaids.webp',
    fulfillmentNote: 'Витрина зала · подтверждение наличия',
  },
  {
    slug: 'table',
    label: 'Скатерти и салфетки',
    shortDesc: 'Столовый лён для тёплых семейных ужинов и праздников',
    image: '/store/cat-table.webp',
    fulfillmentNote: 'Витрина зала · подтверждение наличия',
  },
  {
    slug: 'towels',
    label: 'Полотенца и халаты',
    shortDesc: 'Впитывающий натуральный текстиль для ванной, бани и кухни',
    image: '/store/cat-towels.webp',
    fulfillmentNote: 'Витрина зала · подтверждение наличия',
  },
  {
    slug: 'kitchen',
    label: 'Кухонный текстиль',
    shortDesc: 'Льняные фартуки, прихватки, рукавицы и грелки для чайников',
    image: '/store/cat-kitchen.webp',
    fulfillmentNote: 'Витрина зала · подтверждение наличия',
  },
  {
    slug: 'home',
    label: 'Для дома и подарков',
    shortDesc: 'Шторы, интерьерный декор, костромской мёд, варенье и травяной чай',
    image: '/store/window-tea.webp',
    fulfillmentNote: 'Витрина зала · подтверждение наличия',
  },
];
