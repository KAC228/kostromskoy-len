import datetime
from pathlib import Path
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
import win32com.client as win32

SRC_OZON = Path(r"C:\Users\Михаил\Downloads\Отчет по начислениям_01.01.2026-26.12.2026.xlsx")
OUT_OZON = Path(r"C:\Users\Михаил\OneDrive\Desktop\Аналитика Ozon — чистая прибыль.xlsx")
PDF_PREVIEW = Path(r"C:\Users\Михаил\.gemini\antigravity\brain\a414d44b-0a4f-4a0b-be8e-f0232cb55601\scratch\ozon_user_format_preview.pdf")

LAST_DATA_ROW = 25000

RAW_COSTS = """
п-77-одн2,1332
п-77-одн1,666
п-57-одн2,1101.2
п-57-одн1,550.6
п-57-одн/у,550.6
л-2-яс/у,1319.8082080000001
л-2-яс,1319.8082080000001
л-2-фр/у,1319.8082080000001
л-2-фр,1319.8082080000001
л-2-фн/у1,1799.4491280000002
л-2-фн,1799.4491280000002
л-2-у,1759.3198080000002
л-2-с/у1,1319.8082080000001
л-2-с,1319.8082080000001
Л-2-Пт/у,1759.3198080000002
л-2-пт,1759.3198080000002
л-2-одн,1675.2393280000001
Л-2-Одн/у,1675.2393280000001
л-2-нв/у,1319.8082080000001
л-2-нв,1319.8082080000001
л-2-н,1319.8082080000001
Л-2-Лр/у,1319.8082080000001
л-2-лр,1319.8082080000001
л-2-лб/у,1799.4491280000002
л-2-лб,1799.4491280000002
л-2-л/у2,1319.8082080000001
л-2-л/у1,1319.8082080000001
л-2-л,1319.8082080000001
Л-2-Кт/у,1319.8082080000001
л-2-кт,1319.8082080000001
л-2-кл/у,1319.8082080000001
л-2-кл,1319.8082080000001
л-2-ит/у,1319.8082080000001
л-2-ит,1319.8082080000001
л-2-зл,1319.8082080000001
л-2-да2/у2,1319.8082080000001
л-2-да2/у1,1319.8082080000001
л-2-да2,1319.8082080000001
л-2-да/у1,1319.8082080000001
л-2-да,1319.8082080000001
л-2-вс/у1,1319.8082080000001
л-2-вс,1319.8082080000001
л-2-в/у,1319.8082080000001
л-2-в,1319.8082080000001
л-2-ард/у,1319.8082080000001
л-2-ард,1319.8082080000001
л-2-ар/у1,1319.8082080000001
л-2-ар,1319.8082080000001
л-2-аккр,1799.4491280000002
л-2-акб/у1,1799.4491280000002
л-2-акб,1799.4491280000002
л-2-ав/у,1319.8082080000001
л-2-ав,1319.8082080000001
л-22-яс,1747.6393600000001
л-22-фр/у,1747.6393600000001
л-22-фр,1747.6393600000001
л-22-фн,2416.90576
л-22-у,2360.91136
Л-22-Ск/у,1747.6393600000001
л-22-с,1747.6393600000001
л-22-пт/у,1759.3198080000002
л-22-пт,1759.3198080000002
л-22-одн/у,2243.5897600000003
л-22-одн,2243.5897600000003
л-22-нв/у,1747.6393600000001
л-22-нв,1747.6393600000001
л-22-н,1747.6393600000001
л-22-лр,1747.6393600000001
Л-22-Лб/у,1519.2783599999998
л-22-лб,1519.2783599999998
л-22-л,1747.6393600000001
л-22-кт,1747.6393600000001
л-22-кл/у,1747.6393600000001
л-22-кл,1747.6393600000001
л-22-ит,1747.6393600000001
Л-22-Ит/у,1747.6393600000001
л-22-зл/у,1747.6393600000001
л-22-зл,1747.6393600000001
л-22-да2/у,1747.6393600000001
л-22-да2,1747.6393600000001
л-22-да/у,1747.6393600000001
л-22-да,1747.6393600000001
л-22-вс/у,1747.6393600000001
л-22-вс,1747.6393600000001
л-22-в/у,1747.6393600000001
л-22-в,1747.6393600000001
л-22-ард,1747.6393600000001
л-22-ар/у,1747.6393600000001
л-22-ар,1747.6393600000001
л-22-аккр/у,2416.90576
л-22-аккр,2416.90576
л-22-акб/у,2416.90576
л-22-акб,2416.90576
л-22-ав/у,1747.6393600000001
л-22-ав,1747.6393600000001
Л-20-Яс/у,1540.5328
л-20-яс,1540.5328
л-20-фр,1540.5328
л-20-фн,2098.2547999999997
л-20-у/у,2051.5928
л-20-у,2051.5928
л-20-с/у1,1540.5328
л-20-с,1540.5328
л-20-пт/у,2051.5928
л-20-пт,2051.5928
л-20-одн,1953.8248
л-20-нв/у1,1540.5328
л-20-нв,1540.5328
л-20-н,1540.5328
л-20-лр/у,1540.5328
л-20-лр,1540.5328
л-20-лб/у,2098.2547999999997
л-20-лб,2098.2547999999997
л-20-л/у,1540.5328
л-20-л,1540.5328
л-20-кт,1540.5328
Л-20-Кл/у,1540.5328
л-20-кл,1540.5328
Л-20-ИТ/У1,1540.5328
л-20-ит,1540.5328
л-20-зл/у,1540.5328
л-20-зл,1540.5328
л-20-да2/у,1540.5328
л-20-да2,1540.5328
л-20-да/у1,1540.5328
л-20-да,1540.5328
Л-20-Вс/у,1540.5328
л-20-вс,1540.5328
л-20-в/у,1540.5328
л-20-в,1540.5328
л-20-ард/у,1540.5328
л-20-ард,1540.5328
л-20-ар,1540.5328
л-20-аккр/у1,2098.2547999999997
л-20-аккр,2098.2547999999997
л-20-акб-у1,2098.2547999999997
л-20-акб,2098.2547999999997
л-20-ав/у,1540.5328
л-20-ав,1540.5328
л-15-яс/у,1128.8729600000001
л-15-яс,1128.8729600000001
л-15-фр/у1,1128.8729600000001
л-15-фр,1128.8729600000001
л-15-фн/у,1519.2783599999998
л-15-фн,1519.2783599999998
л-15-у/у,1486.6149599999999
л-15-у,1486.6149599999999
л-15-с/у1,1128.8729600000001
л-15-с,1128.8729600000001
Л-15-Пт/у,2360.91136
л-15-пт,2360.91136
л-15-ос,1234.3
л-15-одн/у1,1418.17736
л-15-одн,1418.17736
л-15-од,1234.3
л-15-нв,1128.8729600000001
л-15-н/у2,1128.8729600000001
л-15-н/у,1128.8729600000001
л-15-н,1128.8729600000001
Л-15-Лр/у,1128.8729600000001
л-15-лр,1128.8729600000001
л-15-лб/у,2416.90576
л-15-лб,2416.90576
л-15-л/у,1128.8729600000001
л-15-л,1128.8729600000001
Л-15-Кт/у,1128.8729600000001
л-15-кт,1128.8729600000001
л-15-кл/у,1128.8729600000001
л-15-кл,1128.8729600000001
л-15-ит/у,1128.8729600000001
л-15-ит,1128.8729600000001
л-15-зл,1128.8729600000001
л-15-да2/у1,1128.8729600000001
л-15-да2,1128.8729600000001
л-15-да/у2,1128.8729600000001
л-15-да/у1,1128.8729600000001
л-15-да,1128.8729600000001
л-15-вс/у,1128.8729600000001
л-15-вс,1128.8729600000001
л-15-в,1128.8729600000001
л-15-ард/у,1128.8729600000001
л-15-ард,1128.8729600000001
л-15-ар,1128.8729600000001
л-15-аккр/у1,1519.2783599999998
л-15-аккр,1519.2783599999998
л-15-акб/у3,1519.2783599999998
л-15-акб/у2,1519.2783599999998
л-15-акб/у1,1519.2783599999998
л-15-акб,1519.2783599999998
л-15-ав/у,1128.8729600000001
л-15-ав,1128.8729600000001
В-2-Фн/у,2055.4328883692306
в-2-фн,2055.4328883692306
в-2-рб,1567.0712243692308
в-2-оп/у,1567.0712243692308
в-2-оп,1567.0712243692308
В-2-Одн/у,1928.9647283692309
в-2-одн,1928.9647283692309
В-2-Л/у,1567.0712243692308
в-2-л,1567.0712243692308
В-2-Ит/у,1567.0712243692308
в-2-ит,1567.0712243692308
в-2-зл,1567.0712243692308
В-2-Да2/У,1567.0712243692308
в-2-да2,1567.0712243692308
В-2-Да/у,1567.0712243692308
в-2-да,1567.0712243692308
в-2-ар,1567.0712243692308
В-22-Фн/у,2762.3662843076922
в-22-фн,2762.3662843076922
в-22-рб,2080.9314043076924
в-22-оп,2080.9314043076924
в-22-одн,2585.8990843076926
в-22-л,2080.9314043076924
в-22-ит,2080.9314043076924
в-22-зл,2080.9314043076924
В-22-Да2/у,2080.9314043076924
в-22-да2,2080.9314043076924
В-22-Да/у,2080.9314043076924
в-22-да,2080.9314043076924
в-22-ар,2080.9314043076924
в-20-фн,2413.2013907692308
в-20-рб,1845.338990769231
в-20-оп,1845.338990769231
в-20-одн,2266.1453907692307
В-20-Одн/у,2266.1453907692307
в-20-л/у,1845.338990769231
в-20-л,1845.338990769231
в-20-ит,1845.338990769231
в-20-зл,1845.338990769231
В-20-Да2/у,1845.338990769231
в-20-да2,1845.338990769231
в-20-да,1845.338990769231
в-20-ар,1845.338990769231
В-15-Фн/у,1732.9040504615384
в-15-фн,1732.9040504615384
в-15-рб,1335.4003704615386
В-15-Оп/у,1335.4003704615386
в-15-оп,1335.4003704615386
в-15-одн/у,1629.9648504615384
в-15-одн,1629.9648504615384
в-15-мц,1710.8216616666666
В-15-Л/у,1335.4003704615386
в-15-л,1335.4003704615386
в-15-ит/у,1335.4003704615386
в-15-ит,1335.4003704615386
в-15-зл,1335.4003704615386
В-15-Да2/у,1335.4003704615386
в-15-да2,1335.4003704615386
в-15-да/у,1335.4003704615386
в-15-да,1335.4003704615386
в-15-ар,1335.4003704615386
л-20-фр/у,1540.5328
Л-2-Одн/у,1675.2393280000001
Л-15-Мил,1128.8729600000001
Л-2-Мил,1319.8082080000001
Л-20-Мил,1540.5328
Л-22-Мил,1747.6393600000001
Л-15-МтС,1128.8729600000001
Л-2-МтС,1319.8082080000001
Л-20-МтС,1540.5328
Л-22-МтС,1747.6393600000001
Л-15-Бар,1128.8729600000001
Л-2-Бар,1319.8082080000001
Л-20-Бар,1540.5328
Л-22-Бар,1747.6393600000001
Л-15-Мб,1128.8729600000001
Л-2-Мб,1319.8082080000001
Л-20-Мб,1540.5328
Л-22-Мб,1747.6393600000001
Л-15-Луж,1128.8729600000001
Л-2-Луж,1319.8082080000001
Л-20-Луж,1540.5328
Л-22-Луж,1747.6393600000001
В-15-ИТ,1335.4
В-2-ИТ,1567.07
В-20-ИТ,1845.34
В-22-ИТ,2080.93
Л-15-ИТ,1128.87
Л-2-ИТ,1319.81
Л-20-ИТ,1540.53
Л-22-ИТ,1747.64
В-15-Л,1335.4
В-2-Л,1567.07
В-20-Л,1845.34
В-22-Л,2080.93
Л-15-Л,1128.87
Л-2-Л,1319.81
Л-20-Л,1540.53
Л-22-Л,1747.64
В-2-Б,0
Л-15-Нв,1128.87
Л-2-Нв,1319.81
Л-20-Нв,1540.53
Л-22-Нв,1747.64
Л-2-Ар,1319.81
Л-20-Ар,1540.53
Л-22-Ар,1747.64
В-15-Одн,1629.96
В-2-Одн,1928.96
В-20-Одн,2266.15
В-22-Одн,2585.9
Л-15-Одн,1418.18
Л-2-Одн,1675.24
Л-20-Одн,1953.82
Л-22-Одн,2243.59
Л-15-АкКр,1519.28
Л-2-АкКр,1799.45
Л-20-АкКр,2098.25
Л-22-АкКр,2416.91
Л-15-Пт,2360.91
Л-2-Пт,1759.32
Л-20-Пт,2051.59
Л-22-Пт,1759.32
Л-15-У,1486.61
Л-2-У,1759.32
Л-20-У,2051.59
Л-22-У,2360.91
Л-15-ДА,1128.87
Л-2-ДА,1319.81
Л-20-ДА,1540.53
Л-22-ДА,1747.64
В-15-ДА,1335.4
В-2-ДА,1567.07
В-20-ДА,1845.34
В-22-ДА,2080.93
В-15-ДА2,1335.4
В-2-ДА2,1567.07
В-20-ДА2,1845.34
В-22-ДА2,2080.93
В-15-Мц,1710.82
Л-2-Б,0
Л-15-ДА2,1128.87
Л-15-АкБ,1519.28
Л-2-АкБ,1799.45
Л-2-ДА2,1319.81
Л-20-АкБ,2098.25
Л-20-ДА2,1540.53
Л-22-АкБ,2416.91
Л-22-ДА2,1747.64
Л-22-Лб,1519.28
Л-20-Лб,2098.25
Л-2-Лб,1799.45
Л-15-Лб,2416.91
Л-15-Фр,1128.87
Л-15-Ск,1128.87
Л-15-Вс,1128.87
Л-15-Фн,1519.28
Л-2-Фр,1319.81
Л-2-Ск,1319.81
Л-2-Вс,1319.81
Л-2-Фн,1799.45
Л-20-Фн,2098.25
Л-20-Фр,1540.53
Л-20-Ск,1540.53
Л-20-Вс,1540.53
Л-22-Фн,2416.91
Л-22-Фр,1747.64
Л-22-Ск,1747.64
Л-22-Вс,1747.64
В-15-Фн,1732.9
В-2-Фн,2055.43
В-20-Фн,2413.2
В-22-Фн,2762.37
Л-2-Зл,1319.81
Л-22-Зл,1747.64
В-15-Зл,1335.4
В-2-Зл,1567.07
В-20-Зл,1845.34
В-20-Рб,1845.34
В-22-Рб,2080.93
В-2-Рб,1567.07
В-15-Рб,1335.4
В-2-Оп,1567.07
В-20-Оп,1845.34
В-22-Оп,2080.93
В-15-Оп,1335.4
В-15-Ос,0
В-15-Ар,1335.4
В-2-Ар,1567.07
В-20-Ар,1845.34
Л-15-Ав,1128.87
Л-2-Ав,1319.81
Л-20-Ав,1540.53
Л-22-Ав,1747.64
Л-15-Ард,1128.87
Л-2-Ард,1319.81
Л-20-Ард,1540.53
Л-22-Ард,1747.64
Л-15-Кл,1128.87
Л-2-Кл,1319.81
Л-20-Кл,1540.53
Л-22-Кл,1747.64
Л-15-Кт,1128.87
Л-2-Кт,1319.81
Л-20-Кт,1540.53
Л-22-Кт,1747.64
Л-15-Лр,1128.87
Л-2-Лр,1319.81
Л-20-Лр,1540.53
Л-22-Лр,1747.64
Л-15-Яс,1128.87
Л-2-Яс,1319.81
Л-20-Яс,1540.53
Л-22-Яс,1747.64
Л-15-Луж,1519.28
Л-2-Луж,1799.45
Л-20-Луж,2098.25
Л-22-Луж,2416.91
Л-22-Бар,2416.91
Л-20-Бар,2098.25
Л-2-Бар,1799.45
Л-15-Бар,1519.28
Л-15-Мб,1319.81
Л-2-Мб,1319.81
Л-20-Мб,1540.53
Л-22-Мб,1747.64
Л-22-Мил,1747.64
Л-20-Мил,1540.53
Л-2-Мил,1319.81
Л-15-Мил,1319.81
Л-15-МтС,1319.81
Л-2-МтС,1319.81
Л-20-МтС,1540.53
Л-22-МтС,1747.64
Л-15-КтС,1319.81
Л-2-КтС,1319.81
Л-20-КтС,1540.53
Л-22-КтС,1747.64
Л-15-Зт,1319.81
Л-2-Зт,1319.81
Л-20-Зт,1540.53
Л-22-Зт,1747.64
В-15-Ср,1335.4
В-2-Ср,1567.07
В-20-Ср,1845.34
В-22-Ср,2080.93
Л-15-Нев1,1319.81
Л-2-Нев1,1319.81
Л-20-Нев1,1540.53
Л-15-Пд,1519.28
Л-22-Нев1,1747.64
Л-2-Пд,1799.45
Л-20-Пд,2098.25
Л-22-Пд,2416.91
В-15-Пд,1732.9
В-2-Пд,2055.43
В-20-Пд,2413.2
В-22-Пд,2762.37
Л-15-Мор,1319.81
Л-20-Мор,1319.81
Л-2-Мор,1540.53
Л-22-Мор,1747.64
П-77-Одн1,666
П-57-Одн1,550.6
Л-20-Пд/у,2098.25
"""

FONT_MAIN = Font(name="Calibri", size=10, color="1F2937")
FONT_BOLD = Font(name="Calibri", size=10, bold=True, color="111827")
FONT_HDR = Font(name="Calibri", size=10, bold=True, color="111827")
FONT_NOTE = Font(name="Calibri", size=9, color="6B7280")

FILL_HDR = PatternFill("solid", fgColor="F3F4F6")
FILL_TOTAL = PatternFill("solid", fgColor="E5E7EB")
FILL_INPUT = PatternFill("solid", fgColor="FEF9C3")

THIN_GRAY = Side(style="thin", color="D1D5DB")
BORDER_CELL = Border(left=THIN_GRAY, right=THIN_GRAY, top=THIN_GRAY, bottom=THIN_GRAY)

FMT_RUB = "#,##0.00"
FMT_INT = "#,##0"
FMT_PCT = "0%"
FMT_DATE = "dd.mm.yyyy"


def parse_costs() -> list:
    seen = {}
    for line in RAW_COSTS.strip().splitlines():
        line = line.strip()
        if not line:
            continue
        art, val = line.split(",", 1)
        art = art.strip()
        key = art.lower()
        if key not in seen:
            seen[key] = (art, float(val))
    return list(seen.values())


def load_ozon_source():
    wb = openpyxl.load_workbook(SRC_OZON, data_only=True, read_only=True)
    ws = wb["Начисления"]
    rows_iter = ws.iter_rows(min_row=1, values_only=True)
    title_row = list(next(rows_iter))
    headers = list(next(rows_iter))[:16]
    data_rows = []
    for row in rows_iter:
        if not row or all(v is None for v in row):
            continue
        data_rows.append(list(row[:16]))
    wb.close()
    return title_row, headers, data_rows


def build_report_sheet(wb, name: str, data_rows: list, date_from: datetime.date | None, date_to: datetime.date | None):
    ws = wb.create_sheet(name)

    if date_from and date_to:
        ws["A1"] = "Период с"
        ws["B1"] = datetime.datetime.combine(date_from, datetime.time())
        ws["C1"] = "по"
        ws["D1"] = datetime.datetime.combine(date_to, datetime.time())
        ws["A1"].font = FONT_BOLD
        ws["C1"].font = FONT_BOLD
        ws["C1"].alignment = Alignment(horizontal="center")
        for cell in (ws["B1"], ws["D1"]):
            cell.font = FONT_BOLD
            cell.fill = FILL_INPUT
            cell.border = BORDER_CELL
            cell.number_format = FMT_DATE
            cell.alignment = Alignment(horizontal="center")
        d_cond = f",Начисления!$B$3:$B${LAST_DATA_ROW},\">=\"&$B$1,Начисления!$B$3:$B${LAST_DATA_ROW},\"<=\"&$D$1"
    else:
        ws["A1"] = "Период: 01.01.2026 — 26.12.2026 (весь год)"
        ws["A1"].font = FONT_BOLD
        d_cond = ""

    # Filter active types & articles for this period
    types_set = set()
    ret_arts = set()
    sale_arts = set()
    for row in data_rows:
        dt = row[1].date() if isinstance(row[1], datetime.datetime) else None
        if date_from and date_to:
            if not dt or dt < date_from or dt > date_to:
                continue
        typ = row[3] or ""
        art = str(row[4]).strip() if row[4] is not None and str(row[4]).strip() != "" else None
        if typ in ("Сумма реализации", "Возврат суммы реализации"):
            if art:
                if typ == "Возврат суммы реализации":
                    ret_arts.add(art)
                else:
                    sale_arts.add(art)
        elif typ:
            types_set.add(typ)

    sorted_types = sorted(types_set)
    sorted_ret_arts = sorted(ret_arts)
    sorted_sale_arts = sorted(sale_arts)

    # Block 1: Row 3 headers
    b1_hdrs = ["Названия строк", "Сумма по полю Количество", "Сумма по полю Сумма итого, руб."]
    for c, h in enumerate(b1_hdrs, start=1):
        cell = ws.cell(3, c, h)
        cell.font = FONT_HDR
        cell.fill = FILL_HDR
        cell.border = BORDER_CELL
        cell.alignment = Alignment(horizontal="center" if c > 1 else "left", vertical="center", wrap_text=True)
    ws.row_dimensions[3].height = 24

    r = 4
    b1_start = r
    for typ in sorted_types:
        ws.cell(r, 1, typ).font = FONT_MAIN
        c_q = ws.cell(r, 2, f'=SUMIFS(Начисления!$H$3:$H${LAST_DATA_ROW},Начисления!$D$3:$D${LAST_DATA_ROW},A{r}{d_cond})')
        c_s = ws.cell(r, 3, f'=SUMIFS(Начисления!$P$3:$P${LAST_DATA_ROW},Начисления!$D$3:$D${LAST_DATA_ROW},A{r}{d_cond})')
        c_q.font = FONT_MAIN
        c_s.font = FONT_MAIN
        c_q.number_format = FMT_INT
        c_s.number_format = FMT_RUB
        for col in (1, 2, 3):
            ws.cell(r, col).border = BORDER_CELL
        r += 1
    b1_end = r - 1

    b1_tot = r
    ws.cell(b1_tot, 1, "Общий итог")
    ws.cell(b1_tot, 2, f"=SUM(B{b1_start}:B{b1_end})" if b1_end >= b1_start else 0)
    ws.cell(b1_tot, 3, f"=SUM(C{b1_start}:C{b1_end})" if b1_end >= b1_start else 0)
    for col in (1, 2, 3):
        cell = ws.cell(b1_tot, col)
        cell.font = FONT_BOLD
        cell.fill = FILL_TOTAL
        cell.border = BORDER_CELL
    ws.cell(b1_tot, 2).number_format = FMT_INT
    ws.cell(b1_tot, 3).number_format = FMT_RUB

    # Block 2: immediately below Block 1
    r += 1
    b2_hdr_row = r
    b2_hdrs = ["Артикул", "Кол-во", "Итого", "СС", "Прибыль", "Расходы"]
    for c, h in enumerate(b2_hdrs, start=1):
        cell = ws.cell(b2_hdr_row, c, h)
        cell.font = FONT_HDR
        cell.fill = FILL_HDR
        cell.border = BORDER_CELL
        cell.alignment = Alignment(horizontal="center" if c > 1 else "left", vertical="center")

    r += 1
    b2_start = r

    # Returns first
    for art in sorted_ret_arts:
        ws.cell(r, 1, art)
        ws.cell(r, 2, f'=SUMIFS(Начисления!$H$3:$H${LAST_DATA_ROW},Начисления!$E$3:$E${LAST_DATA_ROW},A{r},Начисления!$D$3:$D${LAST_DATA_ROW},"Возврат суммы реализации"{d_cond})')
        ws.cell(r, 3, f'=SUMIFS(Начисления!$P$3:$P${LAST_DATA_ROW},Начисления!$E$3:$E${LAST_DATA_ROW},A{r},Начисления!$D$3:$D${LAST_DATA_ROW},"Возврат суммы реализации"{d_cond})')
        ws.cell(r, 4, f'=IFERROR(VLOOKUP(A{r},СС!$A:$B,2,FALSE),0)*B{r}')
        ws.cell(r, 5, f'=C{r}+D{r}')
        for col in range(1, 7):
            cell = ws.cell(r, col)
            cell.font = FONT_MAIN
            cell.border = BORDER_CELL
        ws.cell(r, 2).number_format = FMT_INT
        for col in (3, 4, 5, 6):
            ws.cell(r, col).number_format = FMT_RUB
        r += 1

    # Sales next
    for art in sorted_sale_arts:
        ws.cell(r, 1, art)
        ws.cell(r, 2, f'=SUMIFS(Начисления!$H$3:$H${LAST_DATA_ROW},Начисления!$E$3:$E${LAST_DATA_ROW},A{r},Начисления!$D$3:$D${LAST_DATA_ROW},"Сумма реализации"{d_cond})')
        ws.cell(r, 3, f'=SUMIFS(Начисления!$P$3:$P${LAST_DATA_ROW},Начисления!$E$3:$E${LAST_DATA_ROW},A{r},Начисления!$D$3:$D${LAST_DATA_ROW},"Сумма реализации"{d_cond})')
        ws.cell(r, 4, f'=IFERROR(VLOOKUP(A{r},СС!$A:$B,2,FALSE),0)*B{r}')
        ws.cell(r, 5, f'=C{r}-D{r}')
        for col in range(1, 7):
            cell = ws.cell(r, col)
            cell.font = FONT_MAIN
            cell.border = BORDER_CELL
        ws.cell(r, 2).number_format = FMT_INT
        for col in (3, 4, 5, 6):
            ws.cell(r, col).number_format = FMT_RUB
        r += 1

    b2_end = r - 1
    if b2_end >= b2_start:
        ws.cell(b2_start, 6, f"=C{b1_tot}")

    b2_tot = r
    ws.cell(b2_tot, 1, "Общий итог")
    ws.cell(b2_tot, 2, f"=SUM(B{b2_start}:B{b2_end})" if b2_end >= b2_start else 0)
    ws.cell(b2_tot, 3, f"=SUM(C{b2_start}:C{b2_end})" if b2_end >= b2_start else 0)
    ws.cell(b2_tot, 4, f"=SUM(D{b2_start}:D{b2_end})" if b2_end >= b2_start else 0)
    ws.cell(b2_tot, 5, f"=SUM(E{b2_start}:E{b2_end})" if b2_end >= b2_start else 0)
    ws.cell(b2_tot, 6, f"=E{b2_tot}+F{b2_start}" if b2_end >= b2_start else f"=C{b1_tot}")
    for col in range(1, 7):
        cell = ws.cell(b2_tot, col)
        cell.font = FONT_BOLD
        cell.fill = FILL_TOTAL
        cell.border = BORDER_CELL
    ws.cell(b2_tot, 2).number_format = FMT_INT
    for col in (3, 4, 5, 6):
        ws.cell(b2_tot, col).number_format = FMT_RUB

    # Tax 11% and Net Profit rows
    r_tax = b2_tot + 1
    ws.cell(r_tax, 1, "Налог").font = FONT_MAIN
    ws.cell(r_tax, 5, 0.11).font = FONT_MAIN
    ws.cell(r_tax, 5).fill = FILL_INPUT
    ws.cell(r_tax, 5).number_format = FMT_PCT
    ws.cell(r_tax, 5).alignment = Alignment(horizontal="center")
    ws.cell(r_tax, 6, f"=MAX(0,C{b2_tot})*E{r_tax}").font = FONT_MAIN
    ws.cell(r_tax, 6).number_format = FMT_RUB
    for col in range(1, 7):
        ws.cell(r_tax, col).border = BORDER_CELL

    r_net = b2_tot + 2
    ws.cell(r_net, 1, "Чистая прибыль (после налога)")
    ws.cell(r_net, 6, f"=F{b2_tot}-F{r_tax}")
    for col in range(1, 7):
        cell = ws.cell(r_net, col)
        cell.font = FONT_BOLD
        cell.fill = FILL_TOTAL
        cell.border = BORDER_CELL
    ws.cell(r_net, 6).number_format = FMT_RUB

    widths = {1: 46, 2: 24, 3: 28, 4: 16, 5: 18, 6: 22}
    for col, w in widths.items():
        ws.column_dimensions[get_column_letter(col)].width = w

    return b1_tot, b2_tot, r_tax, r_net


def build_cc_sheet(wb, costs: list):
    ws = wb.create_sheet("СС")
    ws.cell(1, 1, "Артикул").font = FONT_HDR
    ws.cell(1, 2, "СС").font = FONT_HDR
    for col in (1, 2):
        ws.cell(1, col).fill = FILL_HDR
        ws.cell(1, col).border = BORDER_CELL

    for idx, (art, cost) in enumerate(costs, start=2):
        ws.cell(idx, 1, art).font = FONT_MAIN
        c_val = ws.cell(idx, 2, cost)
        c_val.font = FONT_MAIN
        c_val.number_format = FMT_RUB
        ws.cell(idx, 1).border = BORDER_CELL
        c_val.border = BORDER_CELL

    ws.column_dimensions["A"].width = 20
    ws.column_dimensions["B"].width = 16
    ws.freeze_panes = "A2"


def build_nachisleniya_sheet(wb, title_row: list, headers: list, data_rows: list):
    ws = wb.create_sheet("Начисления")
    ws.cell(1, 1, title_row[0] if title_row else "Период: 01.01.2026-26.12.2026").font = FONT_BOLD
    for c, h in enumerate(headers, start=1):
        cell = ws.cell(2, c, h)
        cell.font = FONT_HDR
        cell.fill = FILL_HDR
        cell.border = BORDER_CELL
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[2].height = 28

    for r_idx, row in enumerate(data_rows, start=3):
        for c_idx, val in enumerate(row, start=1):
            cell = ws.cell(r_idx, c_idx, val)
            if c_idx in (2, 10) and isinstance(val, datetime.datetime):
                cell.number_format = FMT_DATE
            elif c_idx in (9, 13, 14, 15, 16) and isinstance(val, (int, float)):
                cell.number_format = FMT_RUB

    widths = [18, 14, 24, 34, 16, 14, 42, 11, 14, 18, 14, 12, 14, 14, 14, 16]
    for c, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(c)].width = w
    ws.freeze_panes = "A3"


def main():
    costs = parse_costs()
    cost_keys = {a.lower() for a, _ in costs}
    title_row, headers, data_rows = load_ozon_source()

    # Check if any 2026 Ozon sold/returned article is missing from user's СС list
    cost_map = {a.lower(): val for a, val in costs}
    missing_from_cc = set()
    for row in data_rows:
        if row[3] in ("Сумма реализации", "Возврат суммы реализации") and row[4]:
            art = str(row[4]).strip()
            key = art.lower()
            if key not in cost_map:
                base = key.split("/", 1)[0].strip() if "/" in key else ""
                if base and base in cost_map:
                    costs.append((art, cost_map[base]))
                    cost_map[key] = cost_map[base]
                else:
                    missing_from_cc.add(art)
    if missing_from_cc:
        print("Внимание: артикулы из отчёта, отсутствующие в СС:", sorted(missing_from_cc))

    wb = openpyxl.Workbook()
    # remove default sheet after creating ours
    default_ws = wb.active

    w_refs = build_report_sheet(
        wb, "За последнюю неделю", data_rows,
        datetime.date(2026, 12, 19), datetime.date(2026, 12, 25)
    )
    y_refs = build_report_sheet(wb, "Итог за год", data_rows, None, None)
    build_cc_sheet(wb, costs)
    build_nachisleniya_sheet(wb, title_row, headers, data_rows)

    wb.remove(default_ws)
    wb.save(OUT_OZON)
    print(f"Openpyxl saved {OUT_OZON}: costs={len(costs)}, rows={len(data_rows)}")

    # Recalculate via Excel COM & export preview PDF
    excel = win32.DispatchEx("Excel.Application")
    excel.Visible = False
    excel.DisplayAlerts = False
    try:
        wb_com = excel.Workbooks.Open(str(OUT_OZON))
        wb_com.Application.CalculateFullRebuild()
        for sname in ("За последнюю неделю", "Итог за год"):
            ps = wb_com.Sheets(sname).PageSetup
            ps.Orientation = 1  # xlPortrait
            ps.Zoom = False
            ps.FitToPagesWide = 1
            ps.FitToPagesTall = False
        wb_com.Save()
        wb_com.Sheets("За последнюю неделю").ExportAsFixedFormat(0, str(PDF_PREVIEW))
        wb_com.Close(SaveChanges=False)
    finally:
        excel.Quit()

    # Verify results
    wb_val = openpyxl.load_workbook(OUT_OZON, data_only=True)
    for label, sname, (b1t, b2t, rt, rn) in [
        ("ЗА ПОСЛЕДНЮЮ НЕДЕЛЮ (19.12–25.12)", "За последнюю неделю", w_refs),
        ("ИТОГ ЗА ГОД (01.01–26.12)", "Итог за год", y_refs),
    ]:
        ws_v = wb_val[sname]
        exp_total = ws_v.cell(b1t, 3).value
        qty_total = ws_v.cell(b2t, 2).value
        rev_total = ws_v.cell(b2t, 3).value
        cc_total = ws_v.cell(b2t, 4).value
        prof_before_exp = ws_v.cell(b2t, 5).value
        prof_after_exp = ws_v.cell(b2t, 6).value
        tax_val = ws_v.cell(rt, 6).value
        net_val = ws_v.cell(rn, 6).value
        ozon_payout = (exp_total or 0) + (rev_total or 0)
        print(f"\n=== {label} ===")
        print(f"  Расходы (Блок 1, C{b1t}): {exp_total:,.2f}")
        print(f"  Реализация нетто (C{b2t}): {rev_total:,.2f} (кол-во={qty_total})")
        print(f"  Итого к оплате от Ozon (C{b1t}+C{b2t}): {ozon_payout:,.2f}")
        print(f"  СС (D{b2t}): {cc_total:,.2f}")
        print(f"  Прибыль до расходов (E{b2t}): {prof_before_exp:,.2f}")
        print(f"  Прибыль после расходов (F{b2t}): {prof_after_exp:,.2f}")
        print(f"  Налог 11% (F{rt}): {tax_val:,.2f}")
        print(f"  Чистая прибыль (F{rn}): {net_val:,.2f}")

    err_tokens = {"#REF!", "#NAME?", "#VALUE!", "#N/A", "#DIV/0!", "#NUM!"}
    errs = []
    for sname in ("За последнюю неделю", "Итог за год", "СС"):
        ws_v = wb_val[sname]
        for r in range(1, ws_v.max_row + 1):
            for c in range(1, ws_v.max_column + 1):
                v = ws_v.cell(r, c).value
                if isinstance(v, str) and any(t in v for t in err_tokens):
                    errs.append((sname, f"{get_column_letter(c)}{r}", v))
    print(f"\nFormula errors across sheets: {len(errs)}")


if __name__ == "__main__":
    main()
