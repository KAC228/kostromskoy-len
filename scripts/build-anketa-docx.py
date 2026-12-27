"""Сборка анкеты получателя A6 в формате Word."""

from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "public" / "print" / "anketa-poluchatelya.docx"
LOGO = ROOT / "public" / "print" / "logo-dom-da-len.png"
LOGO_TRIM = ROOT / "public" / "print" / "logo-dom-da-len-trim.png"

COLOR_TEXT = RGBColor(0x2C, 0x24, 0x19)
COLOR_MUTED = RGBColor(0x6B, 0x5F, 0x52)
COLOR_LINE = "8A9A7A"
COLOR_TITLE = RGBColor(0x3D, 0x35, 0x2A)

FONT_BODY = "Segoe UI"
FONT_TITLE = "Palatino Linotype"
LOGO_HEIGHT_MM = 15


def trim_logo(source: Path, target: Path, padding: int = 8) -> Path:
    image = Image.open(source).convert("RGBA")
    white_threshold = 200
    transparent = [
        (255, 255, 255, 0)
        if r > white_threshold and g > white_threshold and b > white_threshold
        else (r, g, b, 255)
        for r, g, b, _a in image.getdata()
    ]
    image.putdata(transparent)
    bbox = image.getbbox()
    if not bbox:
        return source

    left = max(0, bbox[0] - padding)
    top = max(0, bbox[1] - padding)
    right = min(image.width, bbox[2] + padding)
    bottom = min(image.height, bbox[3] + padding)
    cropped = image.crop((left, top, right, bottom))
    target.parent.mkdir(parents=True, exist_ok=True)
    cropped.save(target, format="PNG", optimize=True)
    return target


def logo_path() -> Path:
    if LOGO.exists():
        return trim_logo(LOGO, LOGO_TRIM)
    return LOGO


def set_run_font(
    run,
    name: str,
    size: Pt,
    *,
    bold: bool = False,
    italic: bool = False,
    color: RGBColor | None = None,
) -> None:
    run.font.name = name
    run.font.size = size
    run.bold = bold
    run.italic = italic
    if color is not None:
        run.font.color.rgb = color

    r_pr = run._element.get_or_add_rPr()
    r_fonts = OxmlElement("w:rFonts")
    for key in ("ascii", "hAnsi", "cs", "eastAsia"):
        r_fonts.set(qn(f"w:{key}"), name)
    r_pr.insert(0, r_fonts)


def set_bottom_border(paragraph, color: str = COLOR_LINE, size: int = 4) -> None:
    p_pr = paragraph._p.get_or_add_pPr()
    p_bdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), str(size))
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), color)
    p_bdr.append(bottom)
    p_pr.append(p_bdr)


def style_paragraph(paragraph, *, before=0, after=0, align=None) -> None:
    fmt = paragraph.paragraph_format
    fmt.space_before = Pt(before)
    fmt.space_after = Pt(after)
    if align is not None:
        paragraph.alignment = align


def add_label(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    style_paragraph(p, before=8, after=2)
    set_run_font(p.add_run(text), FONT_BODY, Pt(9), color=COLOR_TEXT)


def add_hint(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    style_paragraph(p, before=0, after=2)
    set_run_font(p.add_run(text), FONT_BODY, Pt(7.5), italic=True, color=COLOR_MUTED)


def add_write_line(doc: Document, *, after: int = 10) -> None:
    p = doc.add_paragraph()
    style_paragraph(p, before=0, after=after)
    run = p.add_run("\u00a0")
    run.font.size = Pt(13)
    set_bottom_border(p)


def add_write_lines(doc: Document, count: int = 2) -> None:
    for index in range(count):
        add_write_line(doc, after=6 if index < count - 1 else 10)


def add_title(doc: Document) -> None:
    p = doc.add_paragraph()
    style_paragraph(p, before=2, after=3, align=WD_ALIGN_PARAGRAPH.CENTER)
    set_run_font(
        p.add_run("Анкета получателя"),
        FONT_TITLE,
        Pt(16),
        bold=True,
        color=COLOR_TITLE,
    )

    rule = doc.add_paragraph()
    style_paragraph(rule, before=0, after=8, align=WD_ALIGN_PARAGRAPH.CENTER)
    run = rule.add_run("\u00a0")
    run.font.size = Pt(1)
    set_bottom_border(rule, color="D4C9BC", size=3)
    rule.paragraph_format.left_indent = Mm(16)
    rule.paragraph_format.right_indent = Mm(16)


def add_logo_header(doc: Document) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    style_paragraph(p, before=0, after=0)

    path = logo_path()
    if path.exists():
        p.add_run().add_picture(str(path), height=Mm(LOGO_HEIGHT_MM))
    else:
        set_run_font(p.add_run("Дом да Лён"), FONT_TITLE, Pt(10), bold=True)


def add_delivery_field(doc: Document) -> None:
    add_label(doc, "Способ доставки")

    p = doc.add_paragraph()
    style_paragraph(p, before=0, after=2)
    for index, option in enumerate(("СДЭК", "Ozon", "Яндекс")):
        if index:
            set_run_font(p.add_run("   ·   "), FONT_BODY, Pt(8), color=COLOR_MUTED)
        set_run_font(p.add_run(option), FONT_BODY, Pt(9.5), color=COLOR_TEXT)

    add_hint(doc, "нужное — подчеркнуть")
    add_write_line(doc)


def main() -> None:
    doc = Document()
    section = doc.sections[0]
    section.page_width = Mm(105)
    section.page_height = Mm(148)
    section.top_margin = Mm(7)
    section.bottom_margin = Mm(7)
    section.left_margin = Mm(9)
    section.right_margin = Mm(9)

    style = doc.styles["Normal"]
    style.font.name = FONT_BODY
    style.font.size = Pt(9)
    style.font.color.rgb = COLOR_TEXT

    add_logo_header(doc)
    add_title(doc)
    add_delivery_field(doc)

    add_label(doc, "ФИО получателя полностью")
    add_write_lines(doc, 2)

    add_label(doc, "Номер телефона получателя")
    add_write_line(doc)

    add_label(
        doc,
        "Адрес пункта выдачи (город, улица, дом) или адрес для доставки курьером",
    )
    add_write_lines(doc, 2)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUTPUT)
    print(f"Saved: {OUTPUT}")


if __name__ == "__main__":
    main()
