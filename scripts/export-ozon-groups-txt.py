# -*- coding: utf-8
"""Текстовый список групп «Похожие» для ручного проставления в Ozon."""

import json
from pathlib import Path

SRC = Path(__file__).resolve().parent / "data" / "ozon-related-recommendations.json"
OUT = Path(__file__).resolve().parent / "data" / "ozon-similar-groups.txt"


def main() -> None:
    data = json.loads(SRC.read_text(encoding="utf-8"))
    lines = [
        "Ozon → Товары → Объединить товары → Похожие → Создать группу",
        "",
    ]
    for index, group in enumerate(data.get("groups", []), 1):
        lines.append(f"{index}. {group['name']} ({group['count']} шт.)")
        lines.append(f"   Артикулы: {', '.join(group['offer_ids'])}")
        lines.append("")

    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Saved: {OUT}")


if __name__ == "__main__":
    main()
