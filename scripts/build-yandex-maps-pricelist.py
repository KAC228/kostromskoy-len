# -*- coding: utf-8 -*-
"""Прайс VK Market → Яндекс Карты: XLSX + YML с галереей фото."""

from __future__ import annotations

import json
import re
from pathlib import Path
from xml.sax.saxutils import escape as xml_escape

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "scripts" / "data" / "vk-market-full.json"
OUTPUT_XLSX = Path.home() / "Downloads" / "price-list-yandex-maps.xlsx"
OUTPUT_YML = Path.home() / "Downloads" / "price-list-yandex-maps.yml"
OUTPUT_COPY = ROOT / "scripts" / "data" / "price-list-yandex-maps.xlsx"
EXCLUDED_JSON = ROOT / "scripts" / "data" / "yandex-maps-excluded-winter.json"

HEADERS = [
    "Категория",
    "Название",
    "Идентификатор",
    "Описание",
    "Короткое описание",
    "Цена",
    "Фото",
    "Популярный товар",
    "В наличии",
    "Количество",
    "Единицы измерения",
    "Ссылка",
    "Фото 2",
    "Фото 3",
    "Фото 4",
    "Фото 5",
]

POPULAR_NAMES = [
    'Одеяло льняное "Италия"',
    'Одеяло льняное "Фиона"',
    "КПБ Фиона",
    'Плед стеганый евро "Версаль"',
    "Одеяло льняное однотонное",
    "Скатерть льняная Фиалочка",
    "Подушка льняная 50х70 см",
    "КПБ Подснежник",
    'Одеяло льняное "Подснежник"',
    'Одеяло льняное "Опера" всеесезонное',
]

PHONE_RE = re.compile(
    r"(?:\+7|8)[\s\-]*\(?\d{3}\)?[\s\-]*\d{3}[\s\-]*\d{2}[\s\-]*\d{2}",
    re.IGNORECASE,
)
URL_RE = re.compile(r"https?://\S+", re.IGNORECASE)
EMOJI_RE = re.compile(
    "["
    "\U0001f300-\U0001faff"
    "\U00002700-\U000027bf"
    "\U0001f1e0-\U0001f1ff"
    "\U00002600-\U000026ff"
    "]+",
    flags=re.UNICODE,
)
CTA_RE = re.compile(
    r"(?:другие расцветки|оформить заказ|задать интересующие|уточняйте в личных|"
    r"наличие уточняйте в личных|можно приобрести только в нашем магазине|"
    r"оформить заказ, а также|доступна для заказа по всей России|"
    r"доступно для заказа по всей России).*$",
    re.IGNORECASE | re.DOTALL,
)
WB_OZON_RE = re.compile(r"арт\.\s*wb/ozon[\s\S]*", re.IGNORECASE)
SKIP_LEAD_RE = re.compile(
    r"подарк\w* к новому году|расширяем ассортимент|еще одна новинка|"
    r"^друзья\b|в продаже чуть-чуть",
    re.IGNORECASE,
)
PRICE_LINE_RE = re.compile(
    r"^(?:[-–—]\s*)?(.+?)\s*[-–—]\s*(\d[\d\s]{1,6})\s*(?:р|руб|₽)\.?\s*$",
    re.IGNORECASE,
)
SEASON_LINE_RE = re.compile(
    r"^(?:[-–—]\s*)?(?:летн|всесезон|межсезон|демисезон|облегч|в комплекты входят)",
    re.IGNORECASE,
)
COVER_RE = re.compile(
    r"состав чехла[:\s]+([^\n.]+)",
    re.IGNORECASE,
)
FILL_RE = re.compile(
    r"в составе наполнителя[:\s]+([^\n.]+)|наполнитель[:\s]+([^\n.]+)",
    re.IGNORECASE,
)
COMPOSITION_RE = re.compile(
    r"состав[:\s]+([^\n.]+)",
    re.IGNORECASE,
)
DENSITY_RE = re.compile(
    r"плотность наполнителя\s+(\d+\s*(?:гр?/м2|г/м2|гр/м²))",
    re.IGNORECASE,
)
CARE_RE = re.compile(
    r"стир\w[^\n]{0,80}40[^\n]{0,40}",
    re.IGNORECASE,
)


def normalize(text: str) -> str:
    return (text or "").lower().replace("ё", "е")


def is_new_year_collection(item: dict) -> bool:
    """Сезонная новогодняя витрина, не зимние одеяла."""
    name = normalize(item.get("name", ""))
    desc = normalize(item.get("desc", ""))
    text = f"{name} {desc}"
    if "новогод" in text or "рождеств" in text:
        return True
    if "гномик" in text:
        return True
    if "лошадк" in name and "полотен" in name:
        return True
    return False


def strip_noise(text: str) -> str:
    text = text or ""
    text = URL_RE.sub("", text)
    text = PHONE_RE.sub("", text)
    text = EMOJI_RE.sub("", text)
    text = WB_OZON_RE.sub("", text)
    text = re.sub(r"(?:^|\n)\s*алина\.?\s*", "\n", text, flags=re.IGNORECASE)
    text = CTA_RE.sub("", text)
    text = re.sub(r"^друзья[!.,]?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def first_paragraph(text: str) -> str:
    chunks = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    keep_bits = []
    for chunk in chunks:
        if SKIP_LEAD_RE.search(chunk):
            continue
        lead = re.sub(r"\s+", " ", chunk)
        sentences = re.split(r"(?<=[.!?])\s+", lead)
        for sentence in sentences:
            low = normalize(sentence)
            if any(
                x in low
                for x in ("сообщен", "номер", "wb", "ozon", "артикул", "сдек", "почта россии")
            ):
                continue
            if len(sentence) < 20:
                continue
            keep_bits.append(sentence.rstrip("."))
            if len(keep_bits) >= 2:
                break
        if keep_bits:
            break
    lead = ". ".join(keep_bits).strip()
    lead = re.split(
        r"состав чехла|в составе наполнителя|наши одеяла можно стирать|ткань:",
        lead,
        maxsplit=1,
        flags=re.IGNORECASE,
    )[0].strip(" .")
    return lead


def collect_specs(raw: str) -> list[str]:
    specs = []
    cover = COVER_RE.search(raw)
    if cover:
        specs.append(f"Состав чехла: {cover.group(1).strip().rstrip('.')}")
    fill = FILL_RE.search(raw)
    if fill:
        value = (fill.group(1) or fill.group(2) or "").strip().rstrip(".")
        if value:
            value = re.sub(r",?\s*которое добавляется.*", "", value, flags=re.IGNORECASE)
            specs.append(f"Наполнитель: {value}")
    if not cover:
        fabric = re.search(r"ткань[:\s]+([^\n.]+)", raw, flags=re.IGNORECASE)
        if fabric:
            specs.append(f"Состав: {fabric.group(1).strip().rstrip('.')}")
        else:
            comp = COMPOSITION_RE.search(raw)
            if comp:
                specs.append(f"Состав: {comp.group(1).strip().rstrip('.')}")
    densities = DENSITY_RE.findall(raw)
    if densities:
        uniq = []
        for item in densities:
            norm = re.sub(r"\s+", " ", item.lower().replace("гр/м2", "г/м²").replace("г/м2", "г/м²"))
            if norm not in uniq:
                uniq.append(norm)
        specs.append("Плотность: " + ", ".join(uniq))
    care = CARE_RE.search(raw)
    if care:
        specs.append("Уход: стирка при температуре не выше 40 °C")
    return specs


def collect_prices(raw: str) -> list[str]:
    lines: list[str] = []
    for raw_line in (raw or "").splitlines():
        line = EMOJI_RE.sub("", raw_line)
        line = re.sub(r"\s+", " ", line).strip(" -–—")
        if not line:
            continue
        if re.fullmatch(
            r"(?:облегченн\w*|всесезонн\w*|межсезонн\w*|летн\w*|демисезонн\w*)\s*:?",
            line,
            flags=re.IGNORECASE,
        ):
            continue
        if "замена" in line.lower():
            continue
        if "/" in line and re.search(r"\d{6,}", line):
            continue
        loose = re.search(
            r"^(?:[-–—]\s*)?(.+?)\s*[-–—]\s*(\d[\d\s]{1,6})\s*(?:р|руб|₽)\.?\s*$",
            line,
            flags=re.IGNORECASE,
        )
        if loose:
            label = loose.group(1).strip(" -–—")
            amount = int(re.sub(r"\s+", "", loose.group(2)))
            if amount > 80000:
                continue
            formatted = f"{label} — {amount} ₽"
            if formatted not in lines:
                lines.append(formatted)
            continue
        if SEASON_LINE_RE.search(line) and len(line) < 120:
            if re.search(r"облегченн", line, flags=re.IGNORECASE) and any(
                "летн" in existing.lower() for existing in lines
            ):
                continue
            if re.search(r"всесезонн", line, flags=re.IGNORECASE) and any(
                "межсезон" in existing.lower() for existing in lines
            ):
                continue
            clean = line.strip(" -–—")
            if clean not in lines:
                lines.append(clean)
    while lines and "₽" not in lines[-1]:
        lines.pop()
    return lines[:18]


def build_description(item: dict) -> str:
    raw = strip_noise(item.get("desc") or "")
    lead = first_paragraph(raw)
    if not lead:
        lead = str(item.get("name") or "").strip()
    parts = [lead]
    specs = collect_specs(item.get("desc") or "")
    if specs:
        parts.append("\n".join(specs))
    prices = collect_prices(item.get("desc") or "")
    if prices:
        parts.append("Размеры и цены:\n" + "\n".join(prices))
    elif item.get("price"):
        parts.append(f"Цена: {int(item['price'])} ₽")
    text = "\n\n".join(part for part in parts if part).strip()
    if len(text) > 3000:
        text = text[:2997].rstrip() + "..."
    return text


def build_short(item: dict, description: str) -> str:
    name = str(item.get("name") or "").strip()
    cover = COVER_RE.search(item.get("desc") or "")
    fabric = re.search(r"ткань[:\s]+([^\n.]+)", item.get("desc") or "", flags=re.IGNORECASE)
    comp = COMPOSITION_RE.search(item.get("desc") or "")
    material = ""
    if cover:
        material = cover.group(1).strip().rstrip(".")
    elif fabric:
        material = fabric.group(1).strip().rstrip(".")
    elif comp:
        material = comp.group(1).strip().rstrip(".")
    price = item.get("price")
    bits = [name]
    if material and material.lower() not in name.lower():
        bits.append(material)
    if price:
        bits.append(f"от {int(price)} ₽")
    short = ". ".join(bits)
    short = EMOJI_RE.sub("", short)
    short = re.sub(r"\s+", " ", short).strip()
    if len(short) > 250:
        short = short[:247].rstrip() + "..."
    if not short:
        short = re.sub(r"\s+", " ", description.replace("\n", " "))[:250]
    return short


def item_photos(item: dict) -> list[str]:
    photos = item.get("photos") or []
    if isinstance(photos, int):
        photos = []
    urls = [u for u in photos if isinstance(u, str) and u.startswith("http")]
    if not urls:
        for key in ("photo", "thumb"):
            value = item.get(key)
            if isinstance(value, str) and value.startswith("http"):
                urls.append(value)
                break
    seen = []
    for url in urls:
        if url not in seen:
            seen.append(url)
    return seen[:5]


def main() -> None:
    payload = json.loads(SOURCE.read_text(encoding="utf-8"))
    items = payload["items"]

    excluded = [item for item in items if is_new_year_collection(item)]
    kept = [item for item in items if not is_new_year_collection(item)]

    popular_ids: set[int] = set()
    by_name = {item["name"]: item for item in kept}
    for name in POPULAR_NAMES:
        item = by_name.get(name)
        if item and len(popular_ids) < 10:
            popular_ids.add(item["id"])

    wb = Workbook()
    ws = wb.active
    ws.title = "Sheet1"
    ws.append(HEADERS)
    for cell in ws[1]:
        cell.font = Font(bold=True)

    categories: dict[str, int] = {}
    yml_offers = []

    for item in kept:
        name = str(item["name"]).replace("ё", "е").replace("Ё", "Е")[:250]
        description = build_description(item)
        short = build_short(item, description)
        photos = item_photos(item)
        category = item.get("category") or "Товары"
        categories.setdefault(category, len(categories) + 1)
        in_stock = "Да" if item.get("availability") == 0 else "Нет"
        extra = photos[1:5] + [""] * 4
        row = [
            category,
            name,
            str(item["id"]),
            description,
            short,
            item["price"],
            photos[0] if photos else "",
            "Да" if item["id"] in popular_ids else "",
            in_stock,
            1,
            "штука",
            item.get("url")
            or f"https://vk.com/market-195767844?w=product-195767844_{item['id']}",
            extra[0],
            extra[1],
            extra[2],
            extra[3],
        ]
        ws.append(row)
        yml_offers.append(
            {
                "id": item["id"],
                "name": name,
                "category": category,
                "category_id": categories[category],
                "price": item["price"],
                "photos": photos,
                "description": description,
                "short": short,
                "url": row[11],
                "available": item.get("availability") == 0,
            }
        )

    ws.column_dimensions["A"].width = 28
    ws.column_dimensions["B"].width = 42
    ws.column_dimensions["D"].width = 55
    ws.column_dimensions["E"].width = 36
    ws.column_dimensions["G"].width = 40
    for row in ws.iter_rows(min_row=2, min_col=4, max_col=5):
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical="top")

    OUTPUT_XLSX.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUTPUT_XLSX)
    wb.save(OUTPUT_COPY)

    cat_xml = "\n".join(
        f'      <category id="{cid}">{xml_escape(name)}</category>'
        for name, cid in categories.items()
    )
    offers_xml = []
    for offer in yml_offers:
        pictures = "\n".join(
            f"        <picture>{xml_escape(url)}</picture>" for url in offer["photos"]
        )
        available = "true" if offer["available"] else "unknown"
        offers_xml.append(
            "\n".join(
                [
                    f'      <offer id="{offer["id"]}" available="{available}">',
                    f"        <name>{xml_escape(offer['name'])}</name>",
                    "        <vendor>Костромской Лен</vendor>",
                    f"        <price>{offer['price']}</price>",
                    "        <currencyId>RUB</currencyId>",
                    f"        <categoryId>{offer['category_id']}</categoryId>",
                    pictures,
                    f"        <description>{xml_escape(offer['description'])}</description>",
                    f"        <shortDescription>{xml_escape(offer['short'])}</shortDescription>",
                    f"        <url>{xml_escape(offer['url'])}</url>",
                    "      </offer>",
                ]
            )
        )
    yml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        "<yml_catalog>\n"
        "  <shop>\n"
        "    <categories>\n"
        f"{cat_xml}\n"
        "    </categories>\n"
        "    <offers>\n"
        + "\n".join(offers_xml)
        + "\n    </offers>\n"
        "  </shop>\n"
        "</yml_catalog>\n"
    )
    OUTPUT_YML.write_text(yml, encoding="utf-8")

    EXCLUDED_JSON.write_text(
        json.dumps(
            {
                "reason": "Новогодняя / сезонная витрина (полотенца, скатерти, салфетки, фартуки, наволочки)",
                "count": len(excluded),
                "items": [
                    {"id": i["id"], "name": i["name"], "category": i["category"]}
                    for i in excluded
                ],
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    gallery = sum(1 for item in kept if len(item_photos(item)) > 1)
    print(f"kept={len(kept)} excluded={len(excluded)} gallery={gallery} popular={len(popular_ids)}")
    print(f"xlsx={OUTPUT_XLSX}")
    print(f"yml={OUTPUT_YML}")


if __name__ == "__main__":
    main()
