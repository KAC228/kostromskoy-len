# -*- coding: utf-8 -*-
"""Слайды истории для Яндекс Карт / Яндекс Бизнеса."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
STORE = ROOT / "public" / "store"
OUT = Path.home() / "Downloads" / "yandex-maps-story"
W, H = 1080, 1920

SLIDES = [
    {
        "file": "aisle.webp",
        "title": "Дом да Лен",
        "text": "Натуральный лён и хлопок\nдля вашего дома",
    },
    {
        "file": "bed-lace.webp",
        "title": "Можно выбрать лично",
        "text": "Одеяла, постельное бельё\nи пледы — посмотреть и потрогать",
    },
    {
        "file": "bed-display.webp",
        "title": "Льняные одеяла",
        "text": "Летние и всесезонные.\nСвой пошив в Костроме",
    },
    {
        "file": "table.webp",
        "title": "Стол как дома",
        "text": "Скатерти, салфетки и кружево\nиз натурального льна",
    },
    {
        "file": "quilts.webp",
        "title": "Пледы и уют",
        "text": "Много расцветок в зале.\nПоможем подобрать к интерьеру",
    },
    {
        "file": "window-tea.webp",
        "title": "Ждём вас в Костроме",
        "text": "Магазин на Красных рядах.\nЕжедневно, заходите в гости",
    },
]


def font(path_candidates: list[str], size: int) -> ImageFont.FreeTypeFont:
    for path in path_candidates:
        p = Path(path)
        if p.exists():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


def cover(im: Image.Image) -> Image.Image:
    im = im.convert("RGB")
    scale = max(W / im.width, H / im.height)
    im = im.resize((int(im.width * scale), int(im.height * scale)), Image.Resampling.LANCZOS)
    left = (im.width - W) // 2
    top = (im.height - H) // 2
    return im.crop((left, top, left + W, top + H))


def draw_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    y: int,
    fnt: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int],
    spacing: int = 8,
) -> int:
    lines = text.split("\n")
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=fnt)
        tw = bbox[2] - bbox[0]
        draw.text(((W - tw) / 2, y), line, font=fnt, fill=fill)
        y += bbox[3] - bbox[1] + spacing
    return y


def main() -> None:
    serif = font(
        [
            r"C:\Windows\Fonts\constan.ttf",
            r"C:\Windows\Fonts\cambria.ttc",
            r"C:\Windows\Fonts\times.ttf",
        ],
        78,
    )
    serif_small = font(
        [
            r"C:\Windows\Fonts\constan.ttf",
            r"C:\Windows\Fonts\cambria.ttc",
            r"C:\Windows\Fonts\times.ttf",
        ],
        42,
    )
    OUT.mkdir(parents=True, exist_ok=True)

    for index, slide in enumerate(SLIDES, start=1):
        photo = cover(Image.open(STORE / slide["file"]))
        overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw_ov = ImageDraw.Draw(overlay)
        for i in range(H // 2, H):
            alpha = int(210 * ((i - H / 2) / (H / 2)))
            draw_ov.line([(0, i), (W, i)], fill=(28, 24, 18, min(alpha, 210)))
        composed = Image.alpha_composite(photo.convert("RGBA"), overlay).convert("RGB")
        # slight blur on very bottom for text comfort
        bottom = composed.crop((0, int(H * 0.62), W, H)).filter(ImageFilter.GaussianBlur(0.6))
        composed.paste(bottom, (0, int(H * 0.62)))

        draw = ImageDraw.Draw(composed)
        y = int(H * 0.68)
        y = draw_text(draw, slide["title"], y, serif, (250, 246, 240), spacing=10)
        y += 18
        draw_text(draw, slide["text"], y, serif_small, (232, 224, 212), spacing=12)

        out_path = OUT / f"{index:02d}.jpg"
        composed.save(out_path, "JPEG", quality=90, optimize=True)

    guide = OUT / "как-загрузить.txt"
    guide.write_text(
        "\n".join(
            [
                "История для Яндекс Карт — Дом да Лен",
                "",
                "Куда загружать:",
                "Яндекс Бизнес → организация Дом да лен → О компании → Истории → Новая история",
                "или в карточке на Картах: Истории → Добавить историю",
                "",
                "Название истории:",
                "Дом да Лен",
                "",
                "Кнопка:",
                "Название: Написать в VK",
                "Ссылка: https://vk.com/linen44",
                "",
                "Слайды: загрузите файлы 01.jpg — 06.jpg по порядку.",
                "Текст уже на фото. В редакторе Яндекса дополнительный текст можно не добавлять.",
                "",
                "На фото нет телефона и адреса — так история проходит модерацию.",
                "Проверка обычно занимает 2–4 часа.",
                "",
            ]
        ),
        encoding="utf-8",
    )
    print("saved", len(SLIDES), "slides to", OUT)


if __name__ == "__main__":
    main()
