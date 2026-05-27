# Дизайн-ресурсы (awesome-claude-design)

Это **не MCP-сервер** и **не требует API-ключа**. Репозиторий [rohitg00/awesome-claude-design](https://github.com/rohitg00/awesome-claude-design) — каталог `DESIGN.md`, промптов и рецептов для UI в Cursor/Claude.

## Где лежит в проекте

```
vendor/awesome-claude-design/
├── design-md/     # готовые DESIGN.md по брендам и стилям
├── prompts/       # промпты (anti-slop, brand-to-design-md, …)
└── recipes/       # пошаговые сценарии
```

Обновить копию:

```bash
cd vendor/awesome-claude-design
git pull
```

Или заново:

```bash
git clone --depth 1 https://github.com/rohitg00/awesome-claude-design.git vendor/awesome-claude-design
```

## Как использовать в Cursor

1. Дизайн этого сайта описан в корневом **[DESIGN.md](../DESIGN.md)**.
2. Правило агента: [.cursor/rules/design-system.mdc](../.cursor/rules/design-system.mdc).
3. Для вдохновения откройте, например:
   - `vendor/awesome-claude-design/design-md/indie/granola.md` — уют, тепло
   - `vendor/awesome-claude-design/design-md/warm/claude.md` — редакционный стиль
4. Перед генерацией UI можно вставить в чат фрагмент из `prompts/break-default-aesthetic.md`.

## Magic MCP удалён

Сервер `@21st-dev/magic` удалён из `.cursor/mcp.json` (нужен был API-ключ 21st.dev).
