# -*- coding: utf-8 -*-
"""Прайс VK Market → 2ГИС по шаблону Price_2GIS_Sample.xlsx."""

from __future__ import annotations

import importlib.util
import json
import re
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from openpyxl import load_workbook
from openpyxl.styles import Alignment, Font

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "scripts" / "data" / "vk-market-full.json"
SAMPLE = Path.home() / "Downloads" / "Price_2GIS_Sample.xlsx"
OUTPUT_XLSX = Path.home() / "Downloads" / "Price_2GIS.xlsx"
OUTPUT_COPY = ROOT / "scripts" / "data" / "Price_2GIS.xlsx"

HEADERS = [
    "Наименование товара",
    "Цена",
    "Категория",
    "Ссылка на товар на сайте магазина",
    "Ссылка на картинку",
    "Описание",
]

BANNED_RE = re.compile(
    r"(?i)\b("
    r"скидк\w*|распродаж\w*|деш[её]в\w*|подарк\w*|подарочн\w*|"
    r"бесплатн\w*|акци\w*|новинк\w*|аналог\w*|"
    r"хит(?:а|у|ом|ы|ов|овый|овая|овое)?|"
    r"заказ\w*|new|"
    r"специальн\w*\s+цен\w*"
    r")\b"
)
COMPANY_RE = re.compile(
    r"(?i)(?:дом\s*да\s*л[её]н|костромск\w*\s*л[её]н|"
    r"в\s+нашем\s+магазине|наш(?:ем|его)?\s+магазин\w*)"
)
HTML_RE = re.compile(r"<[^>]+>")
GIFT_NAME_RE = re.compile(r"(?i)\s*подарочн\w*\s*")
SALE_LEAD_RE = re.compile(r"(?i)^\s*в\s+продаже\s+")
CAPS_SENTENCE_RE = re.compile(
    r"([а-яёА-ЯЁ]) (Что|Как|Они|Каждая|Эта|Этот|Изысканная|Белоснежное) "
)


def load_yandex_builder():
    path = ROOT / "scripts" / "build-yandex-maps-pricelist.py"
    spec = importlib.util.spec_from_file_location("yandex_pricelist", path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def shorten_photo_url(url: str) -> str:
    parsed = urlparse(url)
    keep = [(k, v) for k, v in parse_qsl(parsed.query) if k in ("quality", "cs")]
    short = urlunparse((parsed.scheme, parsed.netloc, parsed.path, "", urlencode(keep), ""))
    return short[:512]


def scrub_name(name: str) -> str:
    name = GIFT_NAME_RE.sub(" ", name or "")
    name = re.sub(r"\s{2,}", " ", name)
    return name.strip(" ,.-")


def pick_photo(urls: list[str]) -> str:
    ranked: list[str] = []
    for url in urls:
        parsed = urlparse(url)
        qs = dict(parse_qsl(parsed.query))
        cs = qs.get("cs") or ""
        match = re.match(r"(\d+)x(\d+)", cs)
        if match:
            width, height = int(match.group(1)), int(match.group(2))
            sides = [d for d in (width, height) if d > 0]
            if sides and max(sides) < 250:
                continue
        ranked.append(url)
    chosen = ranked[0] if ranked else (urls[0] if urls else "")
    return shorten_photo_url(chosen) if chosen else ""


def tidy_text(text: str) -> str:
    text = HTML_RE.sub(" ", text or "")
    text = COMPANY_RE.sub(" ", text)
    text = GIFT_NAME_RE.sub(" ", text)
    text = SALE_LEAD_RE.sub("", text)
    text = text.replace("!.", ".")
    text = re.sub(r"!+", ".", text)
    text = CAPS_SENTENCE_RE.sub(r"\1. \2 ", text)
    parts = re.split(r"(?<=[.!?])\s+|;\s+|\n+", text)
    keep = []
    for part in parts:
        chunk = part.strip(" -–—,")
        if not chunk:
            continue
        if BANNED_RE.search(chunk):
            continue
        low = chunk.lower()
        if low.startswith("это пространство") or low.startswith("это не просто"):
            continue
        if low.startswith("и эта ") or "лучшее тому подтверждение" in low:
            continue
        if chunk[:1].islower() and not re.search(r"\d", chunk):
            continue
        keep.append(chunk)
    joined = ". ".join(keep)
    joined = re.sub(r"\s+", " ", joined)
    joined = re.sub(r"\s+([.,;:])", r"\1", joined)
    joined = re.sub(r"!+\.", ".", joined)
    joined = re.sub(r"([.!?]){2,}", r"\1", joined)
    return joined.strip(" .;:")


def useful_spec(spec: str) -> bool:
    if not spec:
        return False
    if spec.lower().startswith("уход"):
        return False
    value = spec.split(":", 1)[-1].strip().rstrip(".")
    return len(value) >= 8


def build_2gis_description(item: dict, ym) -> str:
    raw = ym.strip_noise(item.get("desc") or "")
    lead = tidy_text(ym.first_paragraph(raw))
    bits = [lead] if lead else []
    specs = [spec for spec in ym.collect_specs(item.get("desc") or "") if useful_spec(spec)]
    if specs:
        spec_line = tidy_text(". ".join(specs))
        if spec_line:
            bits.append(spec_line)
    prices = ym.collect_prices(item.get("desc") or "")
    if len(prices) >= 2:
        price_line = "Размеры и цены: " + "; ".join(p.replace("₽", "руб") for p in prices)
        price_line = tidy_text(price_line)
        if price_line:
            bits.append(price_line)
    text = ". ".join(bit for bit in bits if bit)
    text = re.sub(r"\s+", " ", text).strip(" .")
    if not text:
        text = scrub_name(str(item.get("name") or "").strip())
    if text and not text.endswith((".", "!", "?")):
        text += "."
    text = text.replace("!.", ".")
    if text:
        text = text[0].upper() + text[1:]
    if len(text) > 3000:
        text = text[:2997].rstrip(" .") + "..."
    return text


def main() -> None:
    ym = load_yandex_builder()
    payload = json.loads(SOURCE.read_text(encoding="utf-8"))
    items = payload["items"]
    kept = [item for item in items if not ym.is_new_year_collection(item)]

    if SAMPLE.exists():
        wb = load_workbook(SAMPLE)
        ws = wb.active
        if ws.max_row > 1:
            ws.delete_rows(2, ws.max_row - 1)
        for col, header in enumerate(HEADERS, start=1):
            ws.cell(1, col).value = header
            ws.cell(1, col).font = Font(bold=True)
    else:
        from openpyxl import Workbook

        wb = Workbook()
        ws = wb.active
        ws.title = "Лист1"
        ws.append(HEADERS)
        for cell in ws[1]:
            cell.font = Font(bold=True)

    missing_photo = 0
    long_desc = 0
    banned_left = 0

    for item in kept:
        name = scrub_name(str(item.get("name") or "").strip()) or str(item.get("name") or "").strip()
        name = name[:250]
        photos = ym.item_photos(item)
        photo = pick_photo(photos)
        if not photo:
            missing_photo += 1
        description = build_2gis_description(item, ym)
        if len(description) > 2800:
            long_desc += 1
        if BANNED_RE.search(description) or BANNED_RE.search(name):
            banned_left += 1
        ws.append(
            [
                name,
                int(item["price"]) if item.get("price") is not None else "",
                item.get("category") or "Товары",
                item.get("url")
                or f"https://vk.com/market-195767844?w=product-195767844_{item['id']}",
                photo,
                description,
            ]
        )

    ws.column_dimensions["A"].width = 48
    ws.column_dimensions["B"].width = 12
    ws.column_dimensions["C"].width = 22
    ws.column_dimensions["D"].width = 42
    ws.column_dimensions["E"].width = 42
    ws.column_dimensions["F"].width = 70
    for row in ws.iter_rows(min_row=2, min_col=6, max_col=6):
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical="top")

    OUTPUT_XLSX.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUTPUT_XLSX)
    wb.save(OUTPUT_COPY)
    print("kept", len(kept), "missing_photo", missing_photo, "long_desc", long_desc, "banned_left", banned_left)
    print("xlsx", OUTPUT_XLSX)


if __name__ == "__main__":
    main()
