# Массовое обновление товаров VK Market

Скрипт `scripts/vk-market.mjs` позволяет выгрузить каталог из сообщества [vk.com/linen44](https://vk.com/linen44) и применить изменения пакетом (цены, названия, описания, артикулы).

## 1. Получить ключ доступа

**Важно:** для `market.get` и `market.edit` нужен **ключ доступа пользователя** (администратора сообщества), а не ключ из «Работа с API» в настройках группы.

### Способ A — через VK ID (актуальный, 2026)

1. Откройте [кабинет VK ID](https://id.vk.com/about/business/go/accounts) → **Добавить приложения** → платформа **Web**.
2. Заполните:
   - **Базовый домен:** `localhost`
   - **Доверенный Redirect URL:** `http://localhost`
3. Создайте приложение → скопируйте **ID приложения**.
4. В `.env.local` добавьте:
   ```env
   VK_CLIENT_ID=ваш_id_приложения
   ```
5. Запустите (терминал **от администратора**, нужен порт 80):
   ```bash
   npm run vk:oauth
   ```
6. Войдите под аккаунтом **админа** группы linen44 — токен сохранится в `.env.local`.

### Способ B — vkhost (рекомендуется для market)

Токены VK ID (`vk2.a.*`) **не работают** с `market.get` / `market.edit`. Нужен классический токен (`vk1.a.*`).

1. Откройте [vkhost.github.io](https://vkhost.github.io/)
2. **Тип токена:** Пользователь
3. **Приложение:** попробуйте по очереди **Kate Mobile**, **VK Android** или **VK Admin** (если одно заблокировано — другое)
4. **Права:** `market`, `photos`, `groups`, `offline`
5. Получить → Разрешить → скопировать `access_token` в `.env.local`

Проверка: токен должен начинаться с `vk1.a.`, не `vk2.a.`

> Не публикуйте токен в чатах и git. Храните только в `.env.local`.

## 2. Настроить `.env.local`

В корне проекта создайте файл `.env.local` (он уже в `.gitignore`):

```env
VK_ACCESS_TOKEN=ваш_ключ_сообщества
VK_GROUP_ID=linen44
```

## 3. Команды

```bash
# Список товаров в консоли
npm run vk:list

# Полный экспорт в JSON (для сверки и подготовки правок)
npm run vk:export

# Проверка файла обновлений без записи в VK
npm run vk:apply:dry -- --file scripts/data/vk-updates.json

# Применить обновления
npm run vk:apply -- --file scripts/data/vk-updates.json
```

## 4. Формат файла обновлений

`scripts/data/vk-updates.json`:

```json
{
  "updates": [
    { "item_id": 123456, "price": 4000 },
    { "sku": "В-15-Одн", "price": 4200, "old_price": 4500 },
    { "item_id": 123457, "name": "Одеяло «Узор»", "description": "Новый текст..." }
  ]
}
```

- Поиск товара: по `item_id` (надёжнее) или по `sku` (артикул в VK).
- `price` и `old_price` — в рублях (число или строка).
- Сначала всегда запускайте `--dry-run`.

## 5. Типичный сценарий

1. `npm run vk:export` — получить актуальный список с `item_id` и ценами.
2. Отредактировать `scripts/data/vk-updates.json` (или сгенерировать из таблицы цен).
3. `npm run vk:apply:dry -- --file scripts/data/vk-updates.json` — проверить.
4. `npm run vk:apply -- --file scripts/data/vk-updates.json` — записать в VK.

## Ограничения VK

- Не более ~3 запросов в секунду — в скрипте есть пауза между вызовами.
- При ошибке `Captcha needed` — решите капчу в браузере и повторите позже.
- `market.edit` меняет по одному товару за запрос; для сотен позиций процесс займёт несколько минут.

## Что можно обновить позже

- Загрузка фото (`photos.getMarketUploadServer` + `photos.saveMarketPhoto`)
- Синхронизация цен из Ozon/WB по артикулу
- Автозапуск по расписанию (cron на VPS)
