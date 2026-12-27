# -*- coding: utf-8 -*-
"""Поднять цены WB на заданный процент через шаблон Excel из Downloads."""

from __future__ import annotations

import re
import shutil
from datetime import datetime
from pathlib import Path

import openpyxl

PERCENT = 3
DOWNLOADS = Path.home() / "Downloads"
BACKUP_DIR = Path(r"c:\Работа")

PRICE_SHEET_HINT = "27.06.2026 13.44"
MIN_SHEET_HINT = "минимальной"

COL_ARTICLE = 4
COL_CURRENT_PRICE = 9
COL_NEW_PRICE = 10
COL_CURRENT_DISCOUNT = 11
COL_NEW_DISCOUNT = 12
COL_NEW_MIN_PRICE = 11


def find_template(pattern: str) -> Path:
    matches = [
        p
        for p in DOWNLOADS.glob("*.xlsx")
        if PRICE_SHEET_HINT in p.name and pattern in p.name.lower()
    ]
    if not matches:
        raise FileNotFoundError(
            f"Не найден шаблон WB (*{PRICE_SHEET_HINT}*, «{pattern}») в {DOWNLOADS}"
        )
    return max(matches, key=lambda p: p.stat().st_mtime)


def find_price_template() -> Path:
    for p in DOWNLOADS.glob("*.xlsx"):
        if PRICE_SHEET_HINT not in p.name:
            continue
        name = p.name.lower()
        if "миним" in name:
            continue
        if "цен" in name and "скид" in name:
            return p
    raise FileNotFoundError("Не найден шаблон «цены и скидки» WB в Downloads")


def find_min_template() -> Path:
    for p in DOWNLOADS.glob("*.xlsx"):
        if PRICE_SHEET_HINT not in p.name:
            continue
        if "миним" in p.name.lower():
            return p
    raise FileNotFoundError("Не найден шаблон «минимальная цена» WB в Downloads")


def parse_number(value) -> float | None:
    if value in (None, ""):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).strip().replace(",", ".")
    match = re.search(r"-?\d+(?:\.\d+)?", text)
    if not match:
        return None
    return float(match.group(0))


def wb_price(value: float) -> int:
    return max(0, int(round(value)))


def backup(path: Path) -> Path:
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d_%H%M")
    backup_path = BACKUP_DIR / f"{path.stem}_до_+{PERCENT}%_{stamp}{path.suffix}"
    shutil.copy2(path, backup_path)
    return backup_path


def raise_prices(path: Path, factor: float) -> tuple[int, int]:
    wb = openpyxl.load_workbook(path)
    ws = wb.active
    updated = 0
    skipped = 0

    for row in range(2, ws.max_row + 1):
        article = ws.cell(row, COL_ARTICLE).value
        if not article:
            continue

        current = parse_number(ws.cell(row, COL_CURRENT_PRICE).value)
        if current is None:
            skipped += 1
            continue

        new_price = wb_price(current * factor)
        ws.cell(row, COL_NEW_PRICE, value=new_price)

        discount = ws.cell(row, COL_CURRENT_DISCOUNT).value
        if discount not in (None, ""):
            ws.cell(row, COL_NEW_DISCOUNT, value=discount)

        updated += 1

    wb.save(path)
    wb.close()
    return updated, skipped


def raise_min_prices(path: Path, factor: float) -> tuple[int, int]:
    wb = openpyxl.load_workbook(path)
    ws = wb.active
    updated = 0
    skipped = 0

    for row in range(2, ws.max_row + 1):
        article = ws.cell(row, COL_ARTICLE).value
        if not article:
            continue

        current_min = parse_number(ws.cell(row, COL_NEW_MIN_PRICE).value)
        if current_min is None:
            current_min = parse_number(ws.cell(row, COL_NEW_PRICE).value)
        if current_min is None:
            skipped += 1
            continue

        ws.cell(row, COL_NEW_MIN_PRICE, value=wb_price(current_min * factor))
        updated += 1

    wb.save(path)
    wb.close()
    return updated, skipped


def main() -> None:
    factor = 1 + PERCENT / 100
    price_path = find_price_template()
    min_path = find_min_template()

    print(f"Шаблон цен: {price_path.name}")
    print(f"Шаблон НВ:  {min_path.name}")
    print(f"Коэффициент: +{PERCENT}% (x{factor})")

    b1 = backup(price_path)
    b2 = backup(min_path)
    print(f"Бэкап цен: {b1}")
    print(f"Бэкап НВ:  {b2}")

    price_updated, price_skipped = raise_prices(price_path, factor)
    min_updated, min_skipped = raise_min_prices(min_path, factor)

    print(f"Цены/скидки: обновлено {price_updated}, пропущено {price_skipped}")
    print(f"Мин. цены:   обновлено {min_updated}, пропущено {min_skipped}")
    print("Готово. Загрузите оба файла в ЛК WB → Цены и скидки.")


if __name__ == "__main__":
    main()
