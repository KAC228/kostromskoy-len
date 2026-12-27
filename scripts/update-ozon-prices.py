# -*- coding: utf-8 -*-
"""Обновление цен в шаблоне Ozon 27.06 — правка XML внутри xlsx."""

from __future__ import annotations

import re
import shutil
import zipfile
from datetime import datetime
from pathlib import Path
from xml.etree import ElementTree as ET

TEMPLATE = Path(r"c:\Users\Михаил\Downloads\Шаблон для обновления цен_27.06.26.xlsx")
BACKUP_DIR = Path(r"c:\Работа")
SHEET_PATH = "xl/worksheets/sheet2.xml"

# Редактируемые столбцы шаблона Ozon (строка 3: «Редактируемое»)
COL_NEW_BEFORE = "R"  # Новая цена до скидки
COL_NEW_PRICE = "S"  # Новая цена (со скидкой)
COL_NEW_MIN = "X"  # Новая минимальная цена (НВ)

LINEN_ENDINGS = frozenset({"Одн", "У", "АкБ", "АкКр", "Пт", "Фн", "Лб"})
NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
NS = {"m": NS_MAIN}
ET.register_namespace("", NS_MAIN)

FIXED_PRICES: dict[tuple[str, str, str], tuple[int, float | None]] = {
    ("хлопок", "150", "15"): (6400, None),
    ("хлопок", "150", "2"): (7100, 6745),
    ("хлопок", "150", "20"): (7950, 7155),
    ("хлопок", "150", "22"): (8600, 7310),
    ("хлопок", "300", "15"): (7590, 7210.5),
    ("хлопок", "300", "2"): (8200, 7380),
    ("хлопок", "300", "20"): (9200, 7820),
    ("хлопок", "300", "22"): (9900, 8415),
    ("лен", "150", "15"): (7600, 6840),
    ("лен", "150", "2"): (8300, 7055),
    ("лен", "150", "20"): (8700, 7395),
    ("лен", "150", "22"): (9900, 8415),
}

SPECIAL_PRICES = {"В-15-Мц": (7800, None)}


def col_to_idx(col: str) -> int:
    n = 0
    for c in col:
        n = n * 26 + (ord(c) - 64)
    return n - 1


def idx_to_col(idx: int) -> str:
    idx += 1
    out = ""
    while idx:
        idx, rem = divmod(idx - 1, 26)
        out = chr(65 + rem) + out
    return out


def parse_article(article: str) -> dict | None:
    article = str(article).strip()
    if not article:
        return None
    parts = article.split("-")
    if len(parts) < 3:
        return None
    typ, size, suffix = parts[0], parts[1], parts[2].split("/")[0]
    if typ not in {"Л", "В"}:
        return None
    material = "лен" if suffix in LINEN_ENDINGS else "хлопок"
    density = "150" if typ == "Л" else "300"
    return {
        "article": article,
        "size": size,
        "material": material,
        "density": density,
    }


def calc_new_price(meta: dict, current_price: float | None) -> tuple[int | None, float | None]:
    article = meta["article"]
    if article in SPECIAL_PRICES:
        return SPECIAL_PRICES[article]

    key = (meta["material"], meta["density"], meta["size"])
    if key in FIXED_PRICES:
        return FIXED_PRICES[key]

    if meta["material"] == "лен" and meta["density"] == "300":
        if current_price is None:
            return None, None
        discount = 100 if meta["size"] in {"15", "2"} else 300
        new_price = int(round(float(current_price) - discount))
        nv = round(new_price * 0.9, 1)
        if nv == int(nv):
            nv = int(nv)
        return new_price, nv

    return None, None


def calc_before_price(before_price: float | None, current_price: float | None, new_price: int) -> int:
    if before_price and current_price and before_price > current_price:
        ratio = current_price / before_price
        return int(round(new_price / ratio))
    return new_price


def load_shared_strings(z: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in z.namelist():
        return []
    root = ET.fromstring(z.read("xl/sharedStrings.xml"))
    shared: list[str] = []
    for si in root.findall("m:si", NS):
        shared.append("".join((t.text or "") for t in si.findall(".//m:t", NS)))
    return shared


def cell_value(cell: ET.Element, shared: list[str]):
    cell_type = cell.get("t")
    value_node = cell.find("m:v", NS)
    if value_node is None or value_node.text is None:
        return None
    val = value_node.text
    if cell_type == "s":
        return shared[int(val)]
    if re.fullmatch(r"-?\d+", val):
        return int(val)
    if re.fullmatch(r"-?\d+\.\d+", val):
        return float(val)
    return val


def set_cell_value(cell: ET.Element, value) -> None:
    for child in list(cell):
        if child.tag.endswith("is"):
            cell.remove(child)
    cell.attrib.pop("t", None)
    value_node = cell.find("m:v", NS)
    if value_node is None:
        value_node = ET.SubElement(cell, f"{{{NS_MAIN}}}v")
    if value is None:
        value_node.text = ""
    elif isinstance(value, float) and not value.is_integer():
        value_node.text = str(value)
    else:
        value_node.text = str(int(round(float(value))))


def get_or_create_cell(row: ET.Element, ref: str) -> ET.Element:
    for cell in row.findall("m:c", NS):
        if cell.get("r") == ref:
            return cell
    cell = ET.Element(f"{{{NS_MAIN}}}c", {"r": ref})
    col = re.match(r"([A-Z]+)", ref).group(1)
    col_idx = col_to_idx(col)
    inserted = False
    children = list(row)
    for i, child in enumerate(children):
        if child.tag.endswith("c"):
            child_ref = child.get("r", "")
            m = re.match(r"([A-Z]+)", child_ref)
            if m and col_to_idx(m.group(1)) > col_idx:
                row.insert(i, cell)
                inserted = True
                break
    if not inserted:
        row.append(cell)
    return cell


def parse_sheet_rows(sheet_xml: bytes, shared: list[str]) -> tuple[ET.Element, dict[int, dict]]:
    root = ET.fromstring(sheet_xml)
    sheet_data = root.find("m:sheetData", NS)
    if sheet_data is None:
        raise RuntimeError("sheetData not found")

    rows_by_num: dict[int, ET.Element] = {}
    parsed: dict[int, dict] = {}

    for row in sheet_data.findall("m:row", NS):
        row_num = int(row.get("r", "0"))
        rows_by_num[row_num] = row
        if row_num < 5:
            continue

        cells: dict[str, ET.Element] = {}
        values: dict[int, object] = {}
        for cell in row.findall("m:c", NS):
            ref = cell.get("r", "")
            m = re.match(r"([A-Z]+)", ref)
            if not m:
                continue
            col = m.group(1)
            cells[col] = cell
            values[col_to_idx(col)] = cell_value(cell, shared)

        article = values.get(0)
        if not article:
            continue

        parsed[row_num] = {
            "article": str(article).strip(),
            "cells": cells,
            "before": values.get(3),
            "current": values.get(4),
            "min_price": values.get(11),
        }

    return root, parsed


def backup_current_prices() -> Path:
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d_%H%M")
    backup_path = BACKUP_DIR / f"ozon-цены-текущие_27.06.26_{stamp}.xlsx"
    shutil.copy2(TEMPLATE, backup_path)
    return backup_path


def load_reference_prices(backup_path: Path | None) -> dict[str, dict[str, object]]:
    """Текущие цены Ozon (D, E, L) — только для расчёта, не для записи."""
    if backup_path is None or not backup_path.exists():
        return {}
    with zipfile.ZipFile(backup_path) as z:
        shared = load_shared_strings(z)
        _, rows = parse_sheet_rows(z.read(SHEET_PATH), shared)
    return {
        row["article"]: {
            "before": row["before"],
            "current": row["current"],
            "min_price": row["min_price"],
        }
        for row in rows.values()
    }


def restore_non_editable_cells(
    sheet_root: ET.Element,
    row_num: int,
    row_data: dict,
    reference: dict[str, object] | None,
) -> None:
    """Вернуть нередактируемые D, E, L к значениям из бэкапа."""
    if not reference:
        return
    row_el = sheet_root.find("m:sheetData", NS).find(f"m:row[@r='{row_num}']", NS)
    if row_el is None:
        return
    for col, key in (("D", "before"), ("E", "current"), ("L", "min_price")):
        val = reference.get(key)
        if val is not None:
            set_cell_value(get_or_create_cell(row_el, f"{col}{row_num}"), val)


def update_template(reference_prices: dict[str, dict[str, object]] | None = None) -> tuple[int, list[str]]:
    with zipfile.ZipFile(TEMPLATE, "r") as zin:
        shared = load_shared_strings(zin)
        sheet_root, rows = parse_sheet_rows(zin.read(SHEET_PATH), shared)
        archive = {name: zin.read(name) for name in zin.namelist()}

    updated = 0
    skipped: list[str] = []

    for row_num, row_data in rows.items():
        meta = parse_article(row_data["article"])
        if not meta:
            continue

        article = row_data["article"]
        ref = (reference_prices or {}).get(article)

        current = ref["current"] if ref else row_data["current"]
        try:
            current_price = float(current) if current not in (None, "") else None
        except (TypeError, ValueError):
            current_price = None

        new_price, nv = calc_new_price(meta, current_price)
        if new_price is None:
            skipped.append(article)
            continue

        before_src = ref["before"] if ref else row_data["before"]
        try:
            before_price = float(before_src) if before_src not in (None, "") else None
        except (TypeError, ValueError):
            before_price = None

        new_before = calc_before_price(before_price, current_price, new_price)

        row_el = sheet_root.find("m:sheetData", NS).find(f"m:row[@r='{row_num}']", NS)
        if row_el is None:
            continue

        restore_non_editable_cells(sheet_root, row_num, row_data, ref)

        set_cell_value(get_or_create_cell(row_el, f"{COL_NEW_BEFORE}{row_num}"), new_before)
        set_cell_value(get_or_create_cell(row_el, f"{COL_NEW_PRICE}{row_num}"), new_price)
        if nv is None:
            if COL_NEW_MIN in row_data["cells"]:
                set_cell_value(row_data["cells"][COL_NEW_MIN], None)
        else:
            set_cell_value(get_or_create_cell(row_el, f"{COL_NEW_MIN}{row_num}"), nv)

        updated += 1

    archive[SHEET_PATH] = ET.tostring(sheet_root, encoding="utf-8", xml_declaration=True)

    temp_path = TEMPLATE.with_suffix(".tmp.xlsx")
    with zipfile.ZipFile(temp_path, "w", compression=zipfile.ZIP_DEFLATED) as zout:
        for name, data in archive.items():
            zout.writestr(name, data)
    temp_path.replace(TEMPLATE)

    return updated, skipped


def main() -> None:
    if not TEMPLATE.exists():
        raise SystemExit(f"Не найден файл: {TEMPLATE}")

    restore_backup = BACKUP_DIR / "ozon-цены-текущие_27.06.26_2026-06-27_1351.xlsx"
    reference_prices = load_reference_prices(restore_backup if restore_backup.exists() else None)
    if reference_prices:
        print(f"Справочник текущих цен (D/E/L): {restore_backup}")

    backup_path = backup_current_prices()
    updated, skipped = update_template(reference_prices)

    print(f"Бэкап текущих цен: {backup_path}")
    print(f"Обновлено позиций: {updated}")
    if skipped:
        print(f"Без изменений (подушки и пр.): {len(skipped)}")
    print(f"Готово: {TEMPLATE}")


if __name__ == "__main__":
    main()
