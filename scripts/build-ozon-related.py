# -*- coding: utf-8
"""Рекомендации «похожих товаров» для Ozon по артикулам из шаблона цен."""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

TEMPLATE = Path(r"C:\Users\Михаил\Downloads\Шаблон для обновления цен_16.06.26.xlsx")
OUT = Path(__file__).resolve().parent / "data" / "ozon-related-recommendations.json"

SIZE_ORDER = {"15": 0, "2": 1, "20": 2, "22": 3}
BLANKET_MATERIALS = frozenset({"Л", "В"})


def parse_offer_id(offer_id: str) -> tuple[str, str, str] | None:
    parts = offer_id.strip().split("-")
    if len(parts) < 3:
        return None
    return parts[0], parts[1], "-".join(parts[2:])


def load_products() -> list[dict]:
    import openpyxl

    wb = openpyxl.load_workbook(TEMPLATE, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[1]]
    products: list[dict] = []

    for row in ws.iter_rows(min_row=5, values_only=True):
        if not row or not row[0] or not row[1]:
            continue
        offer_id = str(row[0]).strip()
        parsed = parse_offer_id(offer_id)
        if not parsed:
            continue
        material, size, suffix = parsed
        products.append(
            {
                "offer_id": offer_id,
                "sku": int(row[1]),
                "name": str(row[2] or "").strip(),
                "material": material,
                "size": size,
                "suffix": suffix,
            }
        )

    wb.close()
    return products


def is_blanket(product: dict) -> bool:
    return product["material"] in BLANKET_MATERIALS and "одеял" in product["name"].lower()


def sort_key(product: dict) -> tuple[int, int, str]:
    material_rank = 0 if product["material"] == "Л" else 1
    return (material_rank, SIZE_ORDER.get(product["size"], 99), product["offer_id"])


def pick_related(product: dict, by_suffix: dict[str, list[dict]]) -> list[dict]:
    """Все размеры Л-*-suffix + все размеры В-*-suffix (если зимнее есть)."""
    group = by_suffix.get(product["suffix"], [])
    related = [
        item
        for item in group
        if item["offer_id"] != product["offer_id"] and item["material"] in BLANKET_MATERIALS
    ]
    related.sort(key=sort_key)
    return related


def main() -> None:
    if not TEMPLATE.exists():
        raise SystemExit(f"Нет файла шаблона: {TEMPLATE}")

    products = load_products()
    blankets = [p for p in products if is_blanket(p)]
    by_suffix: dict[str, list[dict]] = defaultdict(list)
    for product in blankets:
        by_suffix[product["suffix"]].append(product)

    recommendations = []
    with_winter = 0

    for product in blankets:
        related = pick_related(product, by_suffix)
        if not related:
            continue
        if any(item["material"] == "В" for item in related):
            with_winter += 1
        recommendations.append(
            {
                "offer_id": product["offer_id"],
                "sku": product["sku"],
                "name": product["name"],
                "suffix": product["suffix"],
                "material": product["material"],
                "related": [
                    {
                        "offer_id": item["offer_id"],
                        "sku": item["sku"],
                        "name": item["name"],
                        "material": item["material"],
                    }
                    for item in related
                ],
            }
        )

    suffixes_with_winter = sorted(
        suffix
        for suffix, items in by_suffix.items()
        if any(item["material"] == "Л" for item in items)
        and any(item["material"] == "В" for item in items)
    )

    groups = []
    for suffix in sorted(by_suffix):
        items = sorted(by_suffix[suffix], key=sort_key)
        linen = [i for i in items if i["material"] == "Л"]
        winter = [i for i in items if i["material"] == "В"]
        label = f"Одеяло {suffix}"
        if linen and winter:
            label = f"Одеяло {suffix} (Л+В)"
        elif winter:
            label = f"Одеяло {suffix} (В)"
        groups.append(
            {
                "name": label,
                "suffix": suffix,
                "offer_ids": [i["offer_id"] for i in items],
                "skus": [i["sku"] for i in items],
                "count": len(items),
            }
        )

    payload = {
        "generated_from": str(TEMPLATE),
        "rule": (
            "Похожие: все размеры Л-*-{suffix} друг к другу; "
            "если есть зимнее — добавить все размеры В-*-{suffix}."
        ),
        "blanket_count": len(blankets),
        "with_related": len(recommendations),
        "suffixes_with_winter_pair": suffixes_with_winter,
        "groups": groups,
        "items": recommendations,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Одеял (Л/В): {len(blankets)}")
    print(f"С рекомендациями: {len(recommendations)}")
    print(f"Групп «Похожие»: {len(groups)}")
    print(f"С зимней парой в похожих: {with_winter}")
    print(f"Суффиксы с Л+В: {', '.join(suffixes_with_winter)}")
    print(f"Saved: {OUT}")


if __name__ == "__main__":
    main()
