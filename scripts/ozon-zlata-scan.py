# -*- coding: utf-8 -*-
from pathlib import Path

import openpyxl

TEMPLATE = Path(r"C:\Users\Михаил\Downloads\Шаблон для обновления цен_16.06.26.xlsx")
OUT = Path(__file__).resolve().parent / "data" / "ozon-zlata-products.txt"
SEO_PHRASE = "трендовый шоколадный цвет"


def main() -> None:
    wb = openpyxl.load_workbook(TEMPLATE, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[1]]
    rows: list[str] = []

    for row in ws.iter_rows(min_row=5, values_only=True):
        if not row or not row[0]:
            continue
        offer_id = str(row[0])
        if not offer_id.endswith("-Зт") and not offer_id.endswith("-Зт2"):
            continue
        sku = row[1]
        name = str(row[2] or "")
        rows.append(f"{offer_id}\t{sku}\t{name}")

    header = [
        f"# Одеяла «Злата» на Ozon — {len(rows)} SKU",
        f"# SEO-фраза для описания: «{SEO_PHRASE}»",
        "# Вставьте фразу в Rich-контент или описание, если её ещё нет.",
        "",
    ]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(header + rows), encoding="utf-8")
    print(f"Zlata (Зт): {len(rows)}")
    print(f"Saved: {OUT}")
    wb.close()


if __name__ == "__main__":
    main()
