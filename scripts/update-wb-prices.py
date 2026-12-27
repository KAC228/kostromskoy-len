# -*- coding: utf-8 -*-
"""Обновление шаблонов WB: цены/скидки из файла-источника, НВ — по таблице."""

from __future__ import annotations

import shutil
from datetime import datetime
from pathlib import Path

import openpyxl

SOURCE = Path(
    r"c:\Users\Михаил\Downloads\Shablon_obnovlenia_tsen_i_skidok_ot_23_06_2026_19_31_1.xlsx"
)
PRICE_TARGET = Path(
    r"c:\Users\Михаил\Downloads\Шаблон обновления цен и скидок от 27.06.2026 13.44.xlsx"
)
MIN_TARGET = Path(
    r"c:\Users\Михаил\Downloads\Шаблон обновления минимальной цены и блокировки автоакций 27.06.2026 13.44.xlsx"
)
BACKUP_DIR = Path(r"c:\Работа")

SOURCE_SHEET = "новые цены"
COL_ARTICLE = 5
COL_NEW_PRICE = 16
COL_NEW_DISCOUNT = 17
COL_PRICE_DISC = 18

TARGET_COL_ARTICLE = 4
TARGET_COL_NEW_PRICE = 10
TARGET_COL_NEW_DISCOUNT = 12
TARGET_COL_MIN_PRICE = 11

LINEN_ENDINGS = frozenset({"Одн", "У", "АкБ", "АкКр", "Пт", "Фн", "Лб"})

FIXED_NV: dict[tuple[str, str, str], float | None] = {
    ("хлопок", "150", "15"): None,
    ("хлопок", "150", "2"): 6745,
    ("хлопок", "150", "20"): 7155,
    ("хлопок", "150", "22"): 7310,
    ("хлопок", "300", "15"): 7210.5,
    ("хлопок", "300", "2"): 7380,
    ("хлопок", "300", "20"): 7820,
    ("хлопок", "300", "22"): 8415,
    ("лен", "150", "15"): 6840,
    ("лен", "150", "2"): 7055,
    ("лен", "150", "20"): 7395,
    ("лен", "150", "22"): 8415,
}


def parse_article(article: str) -> dict | None:
    article = str(article).strip()
    if not article or "/" in article:
        return None
    parts = article.split("-")
    if len(parts) < 3:
        return None
    typ, size, suffix = parts[0], parts[1], parts[2].split("/")[0]
    if typ not in {"Л", "В"}:
        return None
    material = "лен" if suffix in LINEN_ENDINGS else "хлопок"
    density = "150" if typ == "Л" else "300"
    return {"article": article, "size": size, "material": material, "density": density}


def wb_min_price(nv: float | None) -> int | None:
    """WB: целое число >= 0, без дробной части."""
    if nv is None:
        return None
    return max(0, int(round(float(nv))))


def calc_min_price(meta: dict, price_disc: float | None) -> float | None:
    key = (meta["material"], meta["density"], meta["size"])
    if key in FIXED_NV:
        return FIXED_NV[key]
    if meta["material"] == "лен" and meta["density"] == "300" and price_disc is not None:
        return round(float(price_disc) * 0.9, 1)
    return None


def load_source_prices() -> dict[str, dict]:
    wb = openpyxl.load_workbook(SOURCE, data_only=True)
    ws = wb[SOURCE_SHEET]
    out: dict[str, dict] = {}
    for row in range(2, ws.max_row + 1):
        art = ws.cell(row, COL_ARTICLE).value
        if not art:
            continue
        art = str(art).strip()
        out[art] = {
            "new_price": ws.cell(row, COL_NEW_PRICE).value,
            "new_discount": ws.cell(row, COL_NEW_DISCOUNT).value,
            "price_disc": ws.cell(row, COL_PRICE_DISC).value,
        }
    wb.close()
    return out


def backup_file(path: Path) -> Path:
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d_%H%M")
    backup = BACKUP_DIR / f"{path.stem}_до_обновления_{stamp}{path.suffix}"
    shutil.copy2(path, backup)
    return backup


def update_price_file(source: dict[str, dict]) -> tuple[int, list[str]]:
    wb = openpyxl.load_workbook(PRICE_TARGET)
    ws = wb.active
    updated = 0
    missing: list[str] = []

    for row in range(2, ws.max_row + 1):
        art = ws.cell(row, TARGET_COL_ARTICLE).value
        if not art:
            continue
        art = str(art).strip()
        data = source.get(art)
        if not data or data["new_price"] in (None, ""):
            missing.append(art)
            continue
        ws.cell(row, TARGET_COL_NEW_PRICE, value=data["new_price"])
        if data["new_discount"] not in (None, ""):
            ws.cell(row, TARGET_COL_NEW_DISCOUNT, value=data["new_discount"])
        updated += 1

    wb.save(PRICE_TARGET)
    wb.close()
    return updated, missing


def update_min_file(source: dict[str, dict]) -> tuple[int, list[str]]:
    wb = openpyxl.load_workbook(MIN_TARGET)
    ws = wb.active
    updated = 0
    missing: list[str] = []

    for row in range(2, ws.max_row + 1):
        art = ws.cell(row, TARGET_COL_ARTICLE).value
        if not art:
            continue
        art = str(art).strip()
        meta = parse_article(art)
        if not meta:
            continue
        data = source.get(art)
        if not data:
            missing.append(art)
            continue

        price_disc = data.get("price_disc")
        try:
            price_disc = float(price_disc) if price_disc not in (None, "") else None
        except (TypeError, ValueError):
            price_disc = None

        nv = wb_min_price(calc_min_price(meta, price_disc))
        if nv is None:
            ws.cell(row, TARGET_COL_MIN_PRICE, value=None)
        else:
            ws.cell(row, TARGET_COL_MIN_PRICE, value=nv)
        updated += 1

    wb.save(MIN_TARGET)
    wb.close()
    return updated, missing


def main() -> None:
    for path in (SOURCE, PRICE_TARGET, MIN_TARGET):
        if not path.exists():
            raise SystemExit(f"Не найден файл: {path}")

    source = load_source_prices()
    print(f"Источник: {len(source)} артикулов")

    b1 = backup_file(PRICE_TARGET)
    b2 = backup_file(MIN_TARGET)
    print(f"Бэкап цен: {b1}")
    print(f"Бэкап НВ:  {b2}")

    price_updated, price_missing = update_price_file(source)
    min_updated, min_missing = update_min_file(source)

    print(f"Цены/скидки обновлено: {price_updated}")
    if price_missing:
        print(f"  без данных в источнике: {len(price_missing)}")
    print(f"Мин. цены обновлено: {min_updated}")
    if min_missing:
        print(f"  без данных в источнике: {len(min_missing)}")
    print(f"Готово:\n  {PRICE_TARGET}\n  {MIN_TARGET}")


if __name__ == "__main__":
    main()
