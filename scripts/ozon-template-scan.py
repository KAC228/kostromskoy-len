# -*- coding: utf-8 -*-
from pathlib import Path

import openpyxl

TEMPLATE = Path(r"C:\Users\Михаил\Downloads\Шаблон для обновления цен_16.06.26.xlsx")
OUT = Path(__file__).resolve().parent / "data" / "ozon-template-scan.txt"

KEYWORDS = ("злат", "шоколад", "zlata", "chocolate")


def main() -> None:
    wb = openpyxl.load_workbook(TEMPLATE, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[1]]
    hits: list[str] = []
    endings: dict[str, int] = {}

    for row in ws.iter_rows(min_row=5, values_only=True):
        if not row or not row[0]:
            continue
        offer_id = str(row[0])
        text = " ".join(str(cell) for cell in row[:6] if cell).lower()
        suffix = offer_id.split("-", 2)[-1] if offer_id.count("-") >= 2 else offer_id
        endings[suffix] = endings.get(suffix, 0) + 1
        if any(key in text for key in KEYWORDS):
            hits.append(
                f"{offer_id}\t{row[1]}\t{str(row[2] or '')[:140]}"
            )

    lines = [
        f"keyword hits: {len(hits)}",
        *hits,
        "",
        "suffix counts:",
        *[f"{k}\t{v}" for k, v in sorted(endings.items(), key=lambda x: (-x[1], x[0]))],
    ]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"hits: {len(hits)}")
    print(f"saved: {OUT}")
    wb.close()


if __name__ == "__main__":
    main()
