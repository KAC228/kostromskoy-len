# Костромской ЛЁН — MVP-витрина

Официальный сайт-витрина бренда: каталог, офлайн-магазин в Костроме, переходы на WB/Ozon/VK.

## Запуск

```bash
npm install
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000).

## Сборка

```bash
npm run build
npm start
```

## Страницы

| Путь | Описание |
|------|----------|
| `/` | Главная |
| `/catalog` | Каталог с фильтром по категориям |
| `/product/[slug]` | Карточка товара |
| `/about` | О бренде |
| `/reviews` | Отзывы |
| `/delivery-and-payment` | Как купить |
| `/store` | Магазин в Костроме |
| `/contacts` | Контакты |

## Аналитика

Скопируйте `.env.example` в `.env.local` и укажите:

- `NEXT_PUBLIC_GA_ID` — ID счётчика Google Analytics 4
- `NEXT_PUBLIC_YM_ID` — номер счётчика Яндекс.Метрики

Клики по WB, Ozon, VK, телефону и картам отправляют событие `outbound_click` в dataLayer и в подключённые счётчики.

Заказы и вопросы — **только через сообщения сообщества VK** ([vk.com/linen44](https://vk.com/linen44)).

## Интеграции с WB / Ozon / VK

См. [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) — что можно автоматически выгружать на сайт и в каком порядке это внедрять.

## Дизайн в Cursor

- [DESIGN.md](DESIGN.md) — дизайн-система сайта
- [docs/DESIGN_RESOURCES.md](docs/DESIGN_RESOURCES.md) — локальная копия [awesome-claude-design](https://github.com/rohitg00/awesome-claude-design) в `vendor/`

## Контент

Данные бренда, товаров и отзывов — в `src/data/`. Замените фото-заглушки Unsplash на реальные снимки товаров и магазина.
