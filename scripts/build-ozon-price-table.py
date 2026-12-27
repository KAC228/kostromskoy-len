# -*- coding: utf-8 -*-
"""Таблица цен Ozon: наша цена из шаблона, начисление из отчёта продаж."""

from __future__ import annotations

from datetime import datetime
from pathlib import Path

import openpyxl
from openpyxl.styles import Alignment, Font

SALES_FILE = Path(r"c:\Работа\Отчеты\1_продажи озон.xlsx")
TEMPLATE = Path(r"c:\Users\Михаил\Downloads\Шаблон для обновления цен_16.06.26.xlsx")
OUTPUT = Path(__file__).resolve().parent.parent / "ozon-цены-анализ.xlsx"

SALES_ART_COL = 3
SALES_DATE_COL = 1
SALES_PAYOUT_COL = 5
MARGIN_TARGET_RATE = 0.30

LINEN_ENDINGS = ("Одн", "У", "АкБ", "АкКр", "Пт", "Фн", "Лб")
SIZE_ORDER = {"15": 0, "2": 1, "20": 2, "22": 3}
TYPE_ORDER = {"В": 0, "Л": 1}


def sort_key(art: str) -> tuple:
    parts = art.strip().split("-")
    if len(parts) < 3:
        return (9, 9, 9, art)
    typ, size, ending = parts[0], parts[1], "-".join(parts[2:])
    base = ending.split("/")[0]
    if base in LINEN_ENDINGS:
        ending_key = (0, LINEN_ENDINGS.index(base), ending)
    else:
        ending_key = (1, 999, ending)
    return (TYPE_ORDER.get(typ, 9), SIZE_ORDER.get(size, 9), ending_key, art)


def load_latest_payouts() -> dict[str, float]:
    wb = openpyxl.load_workbook(SALES_FILE, read_only=True, data_only=True)
    latest: dict[str, tuple[datetime, float]] = {}

    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        header = next(ws.iter_rows(max_row=1, values_only=True), None)
        if header and len(header) >= 2 and header[1] == "C/C":
            continue
        for row in ws.iter_rows(min_row=2, values_only=True):
            if not row or len(row) <= SALES_PAYOUT_COL:
                continue
            art = row[SALES_ART_COL]
            sale_date = row[SALES_DATE_COL]
            payout = row[SALES_PAYOUT_COL]
            if art is None or payout is None or not isinstance(sale_date, datetime):
                continue
            art = str(art).strip()
            payout = float(payout)
            prev = latest.get(art)
            if prev is None or sale_date > prev[0]:
                latest[art] = (sale_date, payout)

    wb.close()
    return {art: round(value[1], 2) for art, value in latest.items()}


def load_template_rows() -> list[dict]:
    payouts = load_latest_payouts()
    wb = openpyxl.load_workbook(TEMPLATE, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[1]]
    rows: list[dict] = []

    for row in ws.iter_rows(min_row=5, values_only=True):
        art = row[0]
        our_price = row[4]
        if not art or not isinstance(art, str) or our_price is None:
            continue
        art = art.strip()
        payout = payouts.get(art)
        rows.append(
            {
                "art": art,
                "our_price": round(float(our_price), 2),
                "payout": payout,
                "margin_target": round(payout * MARGIN_TARGET_RATE, 2) if payout else None,
            }
        )

    wb.close()
    rows.sort(key=lambda r: sort_key(r["art"]))
    return rows


def write_xlsx(rows: list[dict]) -> None:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Цены"

    headers = [
        "Артикул",
        "Наша цена на Ozon",
        "Сумма к начислению",
        "30% от начисления",
    ]
    ws.append(headers)
    for cell in ws[1]:
        cell.font = Font(bold=True)

    missing_payout: list[str] = []
    for r in rows:
        ws.append([r["art"], r["our_price"], r["payout"], r["margin_target"]])
        if r["payout"] is None:
            missing_payout.append(r["art"])

    for col in ("B", "C", "D"):
        for cell in ws[col][1:]:
            if cell.value is not None:
                cell.number_format = "#,##0.00"

    ws.column_dimensions["A"].width = 16
    for row in ws.iter_rows(min_row=2):
        row[0].alignment = Alignment(horizontal="left")

    if missing_payout:
        ws2 = wb.create_sheet("Без начисления")
        ws2.append(["Артикул", "Наша цена на Ozon"])
        for cell in ws2[1]:
            cell.font = Font(bold=True)
        payout_map = {r["art"]: r["our_price"] for r in rows}
        for art in missing_payout:
            ws2.append([art, payout_map[art]])
        for cell in ws2["B"][1:]:
            if cell.value is not None:
                cell.number_format = "#,##0.00"

    wb.save(OUTPUT)


def main() -> None:
    rows = load_template_rows()
    write_xlsx(rows)

    missing = sum(1 for r in rows if r["payout"] is None)
    print(f"Готово: {OUTPUT}")
    print(f"Артикулов: {len(rows)}")
    print(f"Без начисления в продажах: {missing}")
    print("\nПримеры (первые 5):")
    for r in rows[:5]:
        print(
            f"  {r['art']}: наша {r['our_price']} | "
            f"начисление {r['payout']} | 30% {r['margin_target']}"
        )


if __name__ == "__main__":
    main()
