export type ShippingZone =
  | 'kostroma'
  | 'center'
  | 'regions'
  | 'remote'
  | 'belarus'
  | 'kazakhstan';

export interface CityInfo {
  name: string;
  region: string;
  zone: ShippingZone;
}

export interface ShippingQuote {
  carrierId: string;
  carrierName: string;
  method: string;
  price: number;
  eta: string;
  note: string;
}

export const POPULAR_CITIES: CityInfo[] = [
  { name: 'Кострома', region: 'Костромская область', zone: 'kostroma' },
  { name: 'Москва', region: 'Москва и МО', zone: 'center' },
  { name: 'Санкт-Петербург', region: 'Ленинградская область', zone: 'center' },
  { name: 'Ярославль', region: 'Ярославская область', zone: 'center' },
  { name: 'Иваново', region: 'Ивановская область', zone: 'center' },
  { name: 'Нижний Новгород', region: 'Нижегородская область', zone: 'center' },
  { name: 'Казань', region: 'Республика Татарстан', zone: 'regions' },
  { name: 'Екатеринбург', region: 'Свердловская область', zone: 'regions' },
  { name: 'Новосибирск', region: 'Новосибирская область', zone: 'regions' },
  { name: 'Краснодар', region: 'Краснодарский край', zone: 'regions' },
  { name: 'Самара', region: 'Самарская область', zone: 'regions' },
  { name: 'Ростов-на-Дону', region: 'Ростовская область', zone: 'regions' },
  { name: 'Воронеж', region: 'Воронежская область', zone: 'center' },
  { name: 'Пермь', region: 'Пермский край', zone: 'regions' },
  { name: 'Уфа', region: 'Республика Башкортостан', zone: 'regions' },
  { name: 'Тюмень', region: 'Тюменская область', zone: 'regions' },
  { name: 'Салехард', region: 'ЯНАО', zone: 'remote' },
  { name: 'Новый Уренгой', region: 'ЯНАО', zone: 'remote' },
  { name: 'Сургут', region: 'ХМАО', zone: 'remote' },
  { name: 'Мурманск', region: 'Мурманская область', zone: 'remote' },
  { name: 'Красноярск', region: 'Красноярский край', zone: 'remote' },
  { name: 'Владивосток', region: 'Приморский край', zone: 'remote' },
  { name: 'Хабаровск', region: 'Хабаровский край', zone: 'remote' },
  { name: 'Минск', region: 'Беларусь', zone: 'belarus' },
  { name: 'Брест', region: 'Беларусь', zone: 'belarus' },
  { name: 'Гомель', region: 'Беларусь', zone: 'belarus' },
  { name: 'Астана', region: 'Казахстан', zone: 'kazakhstan' },
  { name: 'Алматы', region: 'Казахстан', zone: 'kazakhstan' },
  { name: 'Караганда', region: 'Казахстан', zone: 'kazakhstan' },
];

export function resolveCityZone(cityName: string): ShippingZone {
  const clean = cityName.trim().toLowerCase();
  const known = POPULAR_CITIES.find((c) => c.name.toLowerCase() === clean);
  if (known) return known.zone;

  if (/костром/i.test(clean)) return 'kostroma';
  if (/минск|брест|гомель|витебск|гродно|могил[её]в|беларус/i.test(clean)) return 'belarus';
  if (/астан|алмат|караганд|шымкент|актобе|павлодар|казахстан/i.test(clean)) return 'kazakhstan';
  if (/янао|салехард|уренгой|ноябрьск|надым|хмао|сургут|нижневартовск|норильск|якутск|магадан|камчат|сахалин|владивосток|хабаровск|мурманск|архангельск|воркут/i.test(clean)) {
    return 'remote';
  }
  if (/москв|питер|петербург|ярослав|иванов|владимир|твер|тула|калуг|рязан|нижн|вологд/i.test(clean)) {
    return 'center';
  }
  return 'regions';
}

const BASE_RATES: Record<
  ShippingZone,
  {
    cdekPvz: [number, number, string];
    cdekCourier: [number, number, string];
    post: [number, number, string];
    yandex: [number, number, string] | null;
  }
> = {
  kostroma: {
    cdekPvz: [190, 35, '1–2 дня'],
    cdekCourier: [320, 45, '1 день'],
    post: [240, 40, '2–3 дня'],
    yandex: [210, 35, '1 день'],
  },
  center: {
    cdekPvz: [340, 55, '2–3 дня'],
    cdekCourier: [520, 65, '2–4 дня'],
    post: [360, 50, '3–5 дней'],
    yandex: [310, 50, '2–4 дня'],
  },
  regions: {
    cdekPvz: [460, 75, '3–6 дней'],
    cdekCourier: [680, 90, '4–7 дней'],
    post: [430, 65, '4–7 дней'],
    yandex: [420, 70, '4–6 дней'],
  },
  remote: {
    cdekPvz: [890, 160, '6–10 дней'],
    cdekCourier: [1250, 190, '7–12 дней'],
    post: [760, 120, '7–14 дней'],
    yandex: null,
  },
  belarus: {
    cdekPvz: [690, 130, '4–7 дней'],
    cdekCourier: [980, 160, '5–8 дней'],
    post: [840, 150, '7–12 дней'],
    yandex: null,
  },
  kazakhstan: {
    cdekPvz: [820, 155, '5–9 дней'],
    cdekCourier: [1150, 185, '6–10 дней'],
    post: [960, 175, '8–14 дней'],
    yandex: null,
  },
};

export function calculateShippingQuotes(cityName: string, totalWeightKg: number): ShippingQuote[] {
  const zone = resolveCityZone(cityName);
  const weight = Math.max(0.5, totalWeightKg);
  const extraKg = Math.max(0, Math.ceil(weight - 1));
  const rates = BASE_RATES[zone];

  const quotes: ShippingQuote[] = [];

  if (zone === 'kostroma') {
    quotes.push({
      carrierId: 'pickup',
      carrierName: 'Самовывоз из магазина «Дом да Лён»',
      method: 'Кострома, ул. Красные Ряды, 1',
      price: 0,
      eta: 'Сегодня, 9:00–19:00',
      note: 'Можно потрогать ткань и забрать заказ без оплаты доставки',
    });
  }

  quotes.push({
    carrierId: 'cdek-pvz',
    carrierName: 'СДЭК до пункта выдачи',
    method: 'ПВЗ в вашем городе',
    price: rates.cdekPvz[0] + extraKg * rates.cdekPvz[1],
    eta: rates.cdekPvz[2],
    note: 'Удобная выдача рядом с домом',
  });

  if (rates.yandex) {
    quotes.push({
      carrierId: 'yandex-pvz',
      carrierName: 'Яндекс Доставка',
      method: 'В пункт выдачи Яндекс Маркета',
      price: rates.yandex[0] + extraKg * rates.yandex[1],
      eta: rates.yandex[2],
      note: 'Отслеживание в приложении Яндекса',
    });
  }

  quotes.push({
    carrierId: 'post',
    carrierName: 'Почта России',
    method: 'Посылка в отделение',
    price: rates.post[0] + extraKg * rates.post[1],
    eta: rates.post[2],
    note: 'Доставка в любой населённый пункт',
  });

  quotes.push({
    carrierId: 'cdek-courier',
    carrierName: 'СДЭК курьером до двери',
    method: 'Доставка курьером',
    price: rates.cdekCourier[0] + extraKg * rates.cdekCourier[1],
    eta: rates.cdekCourier[2],
    note: 'Привезёт курьер в удобный интервал',
  });

  return quotes;
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat('ru-RU').format(Math.round(value)) + ' ₽';
}
