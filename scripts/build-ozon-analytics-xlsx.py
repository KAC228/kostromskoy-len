import datetime
import importlib.util
from collections import defaultdict
from pathlib import Path
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
import win32com.client as win32

SRC_OZON = Path(r"C:\Users\Михаил\Downloads\Отчет по начислениям_01.01.2026-26.12.2026.xlsx")
WB_XLSX = Path(r"C:\Users\Михаил\OneDrive\Desktop\Аналитика WB — чистая прибыль.xlsx")
OUT_OZON = Path(r"C:\Users\Михаил\OneDrive\Desktop\Аналитика Ozon — чистая прибыль.xlsx")
PDF_PREVIEW = Path(r"C:\Users\Михаил\.gemini\antigravity\brain\a414d44b-0a4f-4a0b-be8e-f0232cb55601\scratch\ozon_combined_preview.pdf")

LAST_DATA_ROW = 25000
LAST_ART_ROW = 300

FONT_MAIN = Font(name="Calibri", size=10, color="1F2937")
FONT_BOLD = Font(name="Calibri", size=10, bold=True, color="111827")
FONT_TITLE = Font(name="Calibri", size=14, bold=True, color="111827")
FONT_NOTE = Font(name="Calibri", size=9, color="6B7280")
FONT_HDR = Font(name="Calibri", size=10, bold=True, color="111827")

FILL_HDR = PatternFill("solid", fgColor="F3F4F6")
FILL_INPUT = PatternFill("solid", fgColor="FEF9C3")
FILL_TOTAL = PatternFill("solid", fgColor="F9FAFB")

THIN_GRAY = Side(style="thin", color="D1D5DB")
BORDER_CELL = Border(left=THIN_GRAY, right=THIN_GRAY, top=THIN_GRAY, bottom=THIN_GRAY)

FMT_RUB = "#,##0.00"
FMT_INT = "#,##0"
FMT_PCT = "0.0%"


def load_wb_costs() -> dict:
    # First load WB costs, then overlay user's full СС table (309+ SKUs) for 100% coverage
    costs = {}
    if WB_XLSX.exists():
        wb = openpyxl.load_workbook(WB_XLSX, data_only=True)
        ws = wb["Для заполнения"]
        for r in range(4, ws.max_row + 1):
            art = ws.cell(r, 1).value
            cost = ws.cell(r, 3).value
            if art and isinstance(cost, (int, float)):
                costs[str(art).strip().lower()] = (str(art).strip(), float(cost))
        wb.close()

    uf_path = Path(__file__).resolve().parent / "build-ozon-user-format.py"
    if uf_path.exists():
        spec = importlib.util.spec_from_file_location("uf", uf_path)
        uf = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(uf)
        for art, cost in uf.parse_costs():
            costs[art.lower()] = (art, float(cost))
    return costs


def load_ozon_source():
    wb = openpyxl.load_workbook(SRC_OZON, data_only=True, read_only=True)
    ws = wb["Начисления"]
    rows_iter = ws.iter_rows(min_row=2, values_only=True)
    headers = list(next(rows_iter))
    data_rows = []
    sold_qty = defaultdict(int)
    art_meta = {}
    for row in rows_iter:
        if not row or all(v is None for v in row):
            continue
        r_list = list(row[:16])
        data_rows.append(r_list)
        typ = r_list[3] or ""
        art = str(r_list[4]).strip() if r_list[4] is not None and str(r_list[4]).strip() != "" else None
        if art:
            if typ == "Сумма реализации":
                sold_qty[art] += int(r_list[7] or 0)
            if art not in art_meta:
                art_meta[art] = (r_list[5], r_list[6])
    wb.close()
    return headers[:16], data_rows, sold_qty, art_meta


def style_range(ws, min_r, max_r, min_c, max_c, font=None, fill=None, border=BORDER_CELL, num_fmt=None, align=None):
    for r in range(min_r, max_r + 1):
        for c in range(min_c, max_c + 1):
            cell = ws.cell(r, c)
            if font:
                cell.font = font
            if fill:
                cell.fill = fill
            if border:
                cell.border = border
            if num_fmt:
                cell.number_format = num_fmt
            if align:
                cell.alignment = align


def build_otchet_ozon(wb, headers, data_rows):
    ws = wb.active
    ws.title = "Отчет Ozon"
    for c, h in enumerate(headers, start=1):
        cell = ws.cell(1, c, h)
        cell.font = FONT_HDR
        cell.fill = FILL_HDR
        cell.border = BORDER_CELL
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[1].height = 30

    for r_idx, row in enumerate(data_rows, start=2):
        for c_idx, val in enumerate(row, start=1):
            cell = ws.cell(r_idx, c_idx, val)
            if c_idx in (2, 10) and isinstance(val, datetime.datetime):
                cell.number_format = "dd.mm.yyyy"
            elif c_idx in (9, 13, 14, 15, 16) and isinstance(val, (int, float)):
                cell.number_format = FMT_RUB

    widths = [18, 14, 24, 34, 16, 14, 42, 11, 14, 18, 14, 12, 14, 14, 14, 16]
    for c, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(c)].width = w
    ws.freeze_panes = "A2"


def build_dla_zapolneniya(wb, sold_qty, art_meta, wb_costs):
    ws = wb.create_sheet("Для заполнения")
    ws["A1"] = "Себестоимость по артикулам Ozon"
    ws["A1"].font = FONT_TITLE
    ws["A2"] = "Жёлтые ячейки — ваши данные. Артикулы с суффиксом уценки (/у) автоматически сопоставлены с базовым артикулом из WB."
    ws["A2"].font = FONT_NOTE

    hdrs = ["Артикул Ozon", "SKU", "Себестоимость, ₽", "Название товара", "Комментарий"]
    for c, h in enumerate(hdrs, start=1):
        cell = ws.cell(3, c, h)
        cell.font = FONT_HDR
        cell.fill = FILL_HDR
        cell.border = BORDER_CELL
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    sorted_arts = sorted(art_meta.keys(), key=lambda a: (-sold_qty.get(a, 0), a.lower()))
    for idx, art in enumerate(sorted_arts, start=4):
        sku, title = art_meta[art]
        key = art.lower()
        cost_val = None
        comment = "укажите себестоимость"
        if key in wb_costs:
            cost_val = wb_costs[key][1]
            comment = "из WB"
        elif "/" in key:
            base = key.split("/", 1)[0].strip()
            if base in wb_costs:
                cost_val = wb_costs[base][1]
                comment = f"с базового артикула {wb_costs[base][0]}"

        ws.cell(idx, 1, art)
        ws.cell(idx, 2, sku)
        c_cost = ws.cell(idx, 3, cost_val)
        ws.cell(idx, 4, title)
        ws.cell(idx, 5, comment)

        style_range(ws, idx, idx, 1, 5, font=FONT_MAIN, border=BORDER_CELL)
        c_cost.fill = FILL_INPUT
        c_cost.number_format = FMT_RUB
        ws.cell(idx, 5).font = FONT_NOTE

    ws.column_dimensions["A"].width = 18
    ws.column_dimensions["B"].width = 15
    ws.column_dimensions["C"].width = 18
    ws.column_dimensions["D"].width = 52
    ws.column_dimensions["E"].width = 30
    ws.freeze_panes = "A4"


def build_po_artikulam(wb):
    ws = wb.create_sheet("По артикулам")
    ws["A1"] = "Аналитика по артикулам Ozon"
    ws["A1"].font = FONT_TITLE
    ws["A2"] = "Данные подтягиваются автоматически с листа «Отчет Ozon», себестоимость — с листа «Для заполнения»."
    ws["A2"].font = FONT_NOTE

    hdrs = [
        "Артикул", "SKU", "Себестоимость, ₽/шт", "Продано, шт", "Возвраты, шт",
        "Выкуп", "Продажи, ₽", "Возвраты, ₽", "Комиссия, ₽", "Логистика, ₽",
        "К перечислению, ₽", "Себестоимость, ₽", "Эквайринг и прочие, ₽",
        "Налог, ₽", "Валовая прибыль, ₽", "Чистая прибыль, ₽", "Рентабельность", "ABC"
    ]
    for c, h in enumerate(hdrs, start=1):
        cell = ws.cell(3, c, h)
        cell.font = FONT_HDR
        cell.fill = FILL_HDR
        cell.border = BORDER_CELL
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[3].height = 28

    rng_sum = f"'Отчет Ozon'!$P$2:$P${LAST_DATA_ROW}"
    rng_qty = f"'Отчет Ozon'!$H$2:$H${LAST_DATA_ROW}"
    rng_art = f"'Отчет Ozon'!$E$2:$E${LAST_DATA_ROW}"
    rng_grp = f"'Отчет Ozon'!$C$2:$C${LAST_DATA_ROW}"
    rng_typ = f"'Отчет Ozon'!$D$2:$D${LAST_DATA_ROW}"

    for r in range(4, LAST_ART_ROW + 1):
        ws.cell(r, 1, f'=IF(\'Для заполнения\'!A{r}="","",\'Для заполнения\'!A{r})')
        ws.cell(r, 2, f'=IF(A{r}="","",\'Для заполнения\'!B{r})')
        ws.cell(r, 3, f'=IF(A{r}="","",\'Для заполнения\'!C{r})')
        ws.cell(r, 4, f'=IF(A{r}="","",SUMIFS({rng_qty},{rng_art},A{r},{rng_typ},"Сумма реализации"))')
        ws.cell(r, 5, f'=IF(A{r}="","",SUMIFS({rng_qty},{rng_art},A{r},{rng_typ},"Возврат суммы реализации"))')
        ws.cell(r, 6, f'=IF(A{r}="","",IF((N(D{r})+N(E{r}))=0,"",D{r}/(D{r}+E{r})))')
        ws.cell(r, 7, f'=IF(A{r}="","",SUMIFS({rng_sum},{rng_art},A{r},{rng_grp},"Продажи"))')
        ws.cell(r, 8, f'=IF(A{r}="","",-SUMIFS({rng_sum},{rng_art},A{r},{rng_grp},"Возвраты"))')
        ws.cell(r, 9, f'=IF(A{r}="","",-(SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"Вознаграждение за продажу")+SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"Возврат вознаграждения")))')
        ws.cell(r, 10, f'=IF(A{r}="","",-(SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"*Логистика*")+SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"Обратная логистика")+SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"*Drop-off*")+SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"Доставка*")+SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"Подготовка товара к вывозу*")+SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"Обработка возвратов*")))')
        ws.cell(r, 11, f'=IF(A{r}="","",SUMIFS({rng_sum},{rng_art},A{r}))')
        ws.cell(r, 12, f'=IF(A{r}="","",(N(D{r})-N(E{r}))*N(C{r}))')
        ws.cell(r, 13, f'=IF(A{r}="","",-(SUMIFS({rng_sum},{rng_art},A{r},{rng_grp},"Услуги партнёров")+SUMIFS({rng_sum},{rng_art},A{r},{rng_grp},"Услуги маркетплейса и штрафы"))-N(I{r})-N(J{r}))')
        ws.cell(r, 14, f'=IF(A{r}="","",IF(Прибыль!$B$5="с баллами",MAX(0,N(G{r})-N(H{r})),MAX(0,SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"Сумма реализации")+SUMIFS({rng_sum},{rng_art},A{r},{rng_typ},"Возврат суммы реализации")))*Прибыль!$B$4)')
        ws.cell(r, 15, f'=IF(A{r}="","",N(K{r})-N(L{r}))')
        ws.cell(r, 16, f'=IF(A{r}="","",N(O{r})-N(N{r}))')
        ws.cell(r, 17, f'=IF(A{r}="","",IF(N(L{r})=0,"",P{r}/L{r}))')
        ws.cell(r, 18, f'=IF(A{r}="","",IF(P{r}<=0,"C",IF(Q{r}>=Прибыль!$B$6,"A","B")))')

        style_range(ws, r, r, 1, 18, font=FONT_MAIN, border=BORDER_CELL)
        for c in (3, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16):
            ws.cell(r, c).number_format = FMT_RUB
        for c in (4, 5):
            ws.cell(r, c).number_format = FMT_INT
        for c in (6, 17):
            ws.cell(r, c).number_format = FMT_PCT
        ws.cell(r, 18).alignment = Alignment(horizontal="center")

    widths = [16, 14, 16, 12, 12, 10, 14, 13, 14, 14, 16, 15, 16, 13, 16, 16, 14, 8]
    for c, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(c)].width = w
    ws.freeze_panes = "B4"


def build_pribyl(wb):
    ws = wb.create_sheet("Прибыль", 1)  # place after Отчет Ozon (or let's order sheets nicely)
    ws["A1"] = "Аналитика Ozon — прибыль за период"
    ws["A1"].font = FONT_TITLE
    ws["A2"] = "Комиссия, логистика и услуги уже удержаны Ozon в «Итого к оплате» и повторно не вычитаются. Баллы за скидки включены в начисления Ozon."
    ws["A2"].font = FONT_NOTE

    rng_sum = f"'Отчет Ozon'!$P$2:$P${LAST_DATA_ROW}"
    rng_qty = f"'Отчет Ozon'!$H$2:$H${LAST_DATA_ROW}"
    rng_grp = f"'Отчет Ozon'!$C$2:$C${LAST_DATA_ROW}"
    rng_typ = f"'Отчет Ozon'!$D$2:$D${LAST_DATA_ROW}"

    rows_data = [
        (4, "Ставка налога", 0.11, FMT_PCT, True, "6%, 7% или 11% / 12% (УСН + НДС)."),
        (5, "База налога", "покупатели", "@", True, "«покупатели» — от суммы реализации; «с баллами» — от продаж итого с баллами Ozon."),
        (6, "Порог группы A", 0.30, FMT_PCT, True, "Рентабельность чистой прибыли к себестоимости."),
        (8, "Продажи покупателям (Сумма реализации), ₽", f'=SUMIFS({rng_sum},{rng_typ},"Сумма реализации")', FMT_RUB, False, "Деньги покупателей без учёта баллов за скидки."),
        (9, "Баллы за скидки и программы партнёров, ₽", "=B10-B8", FMT_RUB, False, "Компенсация Ozon за скидки баллами и программы партнёров."),
        (10, "Продажи итого (с баллами), ₽", f'=SUMIFS({rng_sum},{rng_grp},"Продажи")', FMT_RUB, False, "Все начисления группы «Продажи»."),
        (11, "Количество продаж, шт", f'=SUMIFS({rng_qty},{rng_typ},"Сумма реализации")', FMT_INT, False, "По строкам «Сумма реализации»."),
        (12, "Возвраты покупателям, ₽", f'=-SUMIFS({rng_sum},{rng_typ},"Возврат суммы реализации")', FMT_RUB, False, None),
        (13, "Возвраты итого (с баллами), ₽", f'=-SUMIFS({rng_sum},{rng_grp},"Возвраты")', FMT_RUB, False, "Все удержания группы «Возвраты»."),
        (14, "Количество возвратов, шт", f'=SUMIFS({rng_qty},{rng_typ},"Возврат суммы реализации")', FMT_INT, False, None),
        (15, "Процент выкупа", '=IF((N(B11)+N(B14))=0,"",B11/(B11+B14))', FMT_PCT, False, "Продажи, шт / (продажи + возвраты), шт."),
        (16, "Комиссия Ozon (вознаграждение), ₽", f'=-(SUMIFS({rng_sum},{rng_typ},"Вознаграждение за продажу")+SUMIFS({rng_sum},{rng_typ},"Возврат вознаграждения"))', FMT_RUB, False, "Вознаграждение за продажу минус возврат вознаграждения."),
        (17, "Логистика и доставка, ₽", f'=-(SUMIFS({rng_sum},{rng_typ},"*Логистика*")+SUMIFS({rng_sum},{rng_typ},"Обратная логистика")+SUMIFS({rng_sum},{rng_typ},"*Drop-off*")+SUMIFS({rng_sum},{rng_typ},"Доставка*")+SUMIFS({rng_sum},{rng_typ},"Подготовка товара к вывозу*")+SUMIFS({rng_sum},{rng_typ},"Обработка возвратов*"))', FMT_RUB, False, "Прямая и обратная логистика, Drop-off, вывоз и обработка возвратов."),
        (18, "Эквайринг, ₽", f'=-SUMIFS({rng_sum},{rng_typ},"Эквайринг")', FMT_RUB, False, None),
        (19, "Реклама (Оплата за клик), ₽", f'=-SUMIFS({rng_sum},{rng_typ},"Оплата за клик")', FMT_RUB, False, None),
        (20, "Хранение (размещение), ₽", f'=-(SUMIFS({rng_sum},{rng_typ},"Размещение на складе")+SUMIFS({rng_sum},{rng_typ},"Временное размещение товара партнерами"))', FMT_RUB, False, "Без разреза по артикулам."),
        (21, "Штрафы и прочие услуги, ₽", f'=-(SUMIFS({rng_sum},{rng_grp},"Услуги маркетплейса и штрафы")+SUMIFS({rng_sum},{rng_grp},"Услуги партнёров"))-B16-B17-B18-B19-B20', FMT_RUB, False, "Штрафы, страхование, пересчёты, упаковка, утилизация."),
        (22, "Компенсации и прочие начисления, ₽", f'=SUMIFS({rng_sum},{rng_grp},"Компенсации и декомпенсации")+SUMIFS({rng_sum},{rng_grp},"Прочие начисления")', FMT_RUB, False, "Споры, потери/брак по вине Ozon, корректировки услуг."),
        (23, "Итого к оплате от Ozon, ₽", f'=SUM({rng_sum})', FMT_RUB, False, "Должно точно совпадать с итогом «Сумма итого, руб.» в отчёте Ozon."),
        (24, "Себестоимость, ₽", f'=SUM(\'По артикулам\'!L4:L{LAST_ART_ROW})', FMT_RUB, False, "Только проданные минус возвращённые штуки по артикулам из «Для заполнения»."),
        (25, "Валовая прибыль, ₽", "=B23-B24", FMT_RUB, False, "Итого к оплате от Ozon минус себестоимость."),
        (26, "Налог, ₽", '=IF($B$5="с баллами",MAX(0,N(B10)-N(B13)),MAX(0,N(B8)-N(B12)))*B4', FMT_RUB, False, None),
        (27, "Чистая прибыль, ₽", "=B25-B26", FMT_RUB, False, None),
        (28, "Маржа от продаж", '=IF((N(B10)-N(B13))=0,"",B27/(B10-B13))', FMT_PCT, False, "Чистая прибыль / (продажи итого − возвраты итого)."),
        (29, "Рентабельность", '=IF(N(B24)=0,"",B27/B24)', FMT_PCT, False, "Чистая прибыль / себестоимость."),
        (31, "Сверка: расчёт vs Итого к оплате", "=ROUND((B10-B13-B16-B17-B18-B19-B20-B21+B22)-B23,2)", FMT_RUB, False, "Должно быть 0,00."),
        (32, "Сверка: продано по артикулам, шт", f'=SUM(\'По артикулам\'!D4:D{LAST_ART_ROW})', FMT_INT, False, "Должно совпадать с количеством продаж выше."),
        (33, "Сверка: возвраты по артикулам, шт", f'=SUM(\'По артикулам\'!E4:E{LAST_ART_ROW})', FMT_INT, False, "Должно совпадать с количеством возвратов выше."),
    ]

    for r, label, val, fmt, is_input, note in rows_data:
        c1 = ws.cell(r, 1, label)
        c2 = ws.cell(r, 2, val)
        c3 = ws.cell(r, 3, note)
        c1.font = FONT_BOLD if r in (23, 25, 27) else FONT_MAIN
        c2.font = FONT_BOLD if r in (23, 25, 27) else FONT_MAIN
        c3.font = FONT_NOTE
        c1.border = BORDER_CELL
        c2.border = BORDER_CELL
        c2.number_format = fmt
        if is_input:
            c2.fill = FILL_INPUT
            c2.alignment = Alignment(horizontal="right" if fmt != "@" else "center")
        elif r in (23, 25, 27):
            c1.fill = FILL_TOTAL
            c2.fill = FILL_TOTAL

    # Hidden Top-10 helper block Z4:AA13
    for k in range(1, 11):
        r = 3 + k
        ws[f"AA{r}"] = f"=IFERROR(LARGE('По артикулам'!$G$4:$G${LAST_ART_ROW},{k}),0)"
        ws[f"Z{r}"] = f'=IF(AA{r}=0,"",INDEX(\'По артикулам\'!$A$4:$A${LAST_ART_ROW},MATCH(AA{r},\'По артикулам\'!$G$4:$G${LAST_ART_ROW},0)))'
        ws[f"AA{r}"].number_format = FMT_INT
    ws.column_dimensions["Z"].hidden = True
    ws.column_dimensions["AA"].hidden = True

    ws.column_dimensions["A"].width = 40
    ws.column_dimensions["B"].width = 18
    ws.column_dimensions["C"].width = 62
    return ws


def build_po_mesyacam(wb):
    ws = wb.create_sheet("По месяцам")
    ws["A1"] = "Сводка Ozon по месяцам (2026)"
    ws["A1"].font = FONT_TITLE
    ws["A2"] = "Расчёт по дате начисления из листа «Отчет Ozon»."
    ws["A2"].font = FONT_NOTE

    hdrs = [
        "Месяц", "Продажи покупателям, ₽", "Продажи итого (с баллами), ₽",
        "Продажи, шт", "Возвраты, шт", "Выкуп", "Комиссия Ozon, ₽",
        "Логистика, ₽", "Эквайринг, ₽", "Реклама, ₽", "Хранение, ₽", "Итого к оплате, ₽"
    ]
    for c, h in enumerate(hdrs, start=1):
        cell = ws.cell(3, c, h)
        cell.font = FONT_HDR
        cell.fill = FILL_HDR
        cell.border = BORDER_CELL
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[3].height = 28

    rng_sum = f"'Отчет Ozon'!$P$2:$P${LAST_DATA_ROW}"
    rng_qty = f"'Отчет Ozon'!$H$2:$H${LAST_DATA_ROW}"
    rng_dt = f"'Отчет Ozon'!$B$2:$B${LAST_DATA_ROW}"
    rng_grp = f"'Отчет Ozon'!$C$2:$C${LAST_DATA_ROW}"
    rng_typ = f"'Отчет Ozon'!$D$2:$D${LAST_DATA_ROW}"

    months_ru = [
        "Январь 2026", "Февраль 2026", "Март 2026", "Апрель 2026",
        "Май 2026", "Июнь 2026", "Июль 2026", "Август 2026",
        "Сентябрь 2026", "Октябрь 2026", "Ноябрь 2026", "Декабрь 2026"
    ]

    for m in range(1, 13):
        r = 3 + m
        d1 = f"DATE(2026,{m},1)"
        d2 = f"DATE(2026,{m+1},1)" if m < 12 else "DATE(2027,1,1)"
        cond = f'{rng_dt},">="&{d1},{rng_dt},"<"&{d2}'

        ws.cell(r, 1, months_ru[m - 1])
        ws.cell(r, 2, f'=SUMIFS({rng_sum},{cond},{rng_typ},"Сумма реализации")')
        ws.cell(r, 3, f'=SUMIFS({rng_sum},{cond},{rng_grp},"Продажи")')
        ws.cell(r, 4, f'=SUMIFS({rng_qty},{cond},{rng_typ},"Сумма реализации")')
        ws.cell(r, 5, f'=SUMIFS({rng_qty},{cond},{rng_typ},"Возврат суммы реализации")')
        ws.cell(r, 6, f'=IF((N(D{r})+N(E{r}))=0,"",D{r}/(D{r}+E{r}))')
        ws.cell(r, 7, f'=-(SUMIFS({rng_sum},{cond},{rng_typ},"Вознаграждение за продажу")+SUMIFS({rng_sum},{cond},{rng_typ},"Возврат вознаграждения"))')
        ws.cell(r, 8, f'=-(SUMIFS({rng_sum},{cond},{rng_typ},"*Логистика*")+SUMIFS({rng_sum},{cond},{rng_typ},"Обратная логистика")+SUMIFS({rng_sum},{cond},{rng_typ},"*Drop-off*")+SUMIFS({rng_sum},{cond},{rng_typ},"Доставка*")+SUMIFS({rng_sum},{cond},{rng_typ},"Подготовка товара к вывозу*")+SUMIFS({rng_sum},{cond},{rng_typ},"Обработка возвратов*"))')
        ws.cell(r, 9, f'=-SUMIFS({rng_sum},{cond},{rng_typ},"Эквайринг")')
        ws.cell(r, 10, f'=-SUMIFS({rng_sum},{cond},{rng_typ},"Оплата за клик")')
        ws.cell(r, 11, f'=-(SUMIFS({rng_sum},{cond},{rng_typ},"Размещение на складе")+SUMIFS({rng_sum},{cond},{rng_typ},"Временное размещение товара партнерами"))')
        ws.cell(r, 12, f'=SUMIFS({rng_sum},{cond})')

        style_range(ws, r, r, 1, 12, font=FONT_MAIN, border=BORDER_CELL)
        for c in (2, 3, 7, 8, 9, 10, 11, 12):
            ws.cell(r, c).number_format = FMT_RUB
        for c in (4, 5):
            ws.cell(r, c).number_format = FMT_INT
        ws.cell(r, 6).number_format = FMT_PCT

    # Row 16 Total
    r_tot = 16
    ws.cell(r_tot, 1, "Итого за год")
    for c in (2, 3, 4, 5, 7, 8, 9, 10, 11, 12):
        col = get_column_letter(c)
        ws.cell(r_tot, c, f"=SUM({col}4:{col}15)")
    ws.cell(r_tot, 6, f'=IF((N(D{r_tot})+N(E{r_tot}))=0,"",D{r_tot}/(D{r_tot}+E{r_tot}))')
    style_range(ws, r_tot, r_tot, 1, 12, font=FONT_BOLD, fill=FILL_TOTAL, border=BORDER_CELL)
    for c in (2, 3, 7, 8, 9, 10, 11, 12):
        ws.cell(r_tot, c).number_format = FMT_RUB
    for c in (4, 5):
        ws.cell(r_tot, c).number_format = FMT_INT
    ws.cell(r_tot, 6).number_format = FMT_PCT

    widths = [16, 20, 22, 13, 13, 10, 16, 15, 14, 14, 14, 18]
    for c, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(c)].width = w
    ws.freeze_panes = "B4"


def build_weekly_user_format(wb, data_rows):
    ws = wb.create_sheet("За последнюю неделю")
    date_from = datetime.date(2026, 12, 19)
    date_to = datetime.date(2026, 12, 25)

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
        cell.number_format = "dd.mm.yyyy"
        cell.alignment = Alignment(horizontal="center")

    d_cond = f",'Отчет Ozon'!$B$2:$B${LAST_DATA_ROW},\">=\"&$B$1,'Отчет Ozon'!$B$2:$B${LAST_DATA_ROW},\"<=\"&$D$1"

    types_set, ret_arts, sale_arts = set(), set(), set()
    for row in data_rows:
        dt = row[1].date() if isinstance(row[1], datetime.datetime) else None
        if not dt or dt < date_from or dt > date_to:
            continue
        typ = row[3] or ""
        art = str(row[4]).strip() if row[4] is not None and str(row[4]).strip() != "" else None
        if typ in ("Сумма реализации", "Возврат суммы реализации"):
            if art:
                (ret_arts if typ == "Возврат суммы реализации" else sale_arts).add(art)
        elif typ:
            types_set.add(typ)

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
    for typ in sorted(types_set):
        ws.cell(r, 1, typ).font = FONT_MAIN
        cq = ws.cell(r, 2, f"=SUMIFS('Отчет Ozon'!$H$2:$H${LAST_DATA_ROW},'Отчет Ozon'!$D$2:$D${LAST_DATA_ROW},A{r}{d_cond})")
        cs = ws.cell(r, 3, f"=SUMIFS('Отчет Ozon'!$P$2:$P${LAST_DATA_ROW},'Отчет Ozon'!$D$2:$D${LAST_DATA_ROW},A{r}{d_cond})")
        cq.font, cs.font = FONT_MAIN, FONT_MAIN
        cq.number_format, cs.number_format = FMT_INT, FMT_RUB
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
        cell.font, cell.fill, cell.border = FONT_BOLD, FILL_TOTAL, BORDER_CELL
    ws.cell(b1_tot, 2).number_format = FMT_INT
    ws.cell(b1_tot, 3).number_format = FMT_RUB

    r += 1
    b2_hdrs = ["Артикул", "Кол-во", "Итого", "СС", "Прибыль", "Расходы"]
    for c, h in enumerate(b2_hdrs, start=1):
        cell = ws.cell(r, c, h)
        cell.font, cell.fill, cell.border = FONT_HDR, FILL_HDR, BORDER_CELL
        cell.alignment = Alignment(horizontal="center" if c > 1 else "left", vertical="center")

    r += 1
    b2_start = r
    for is_ret, arts in [(True, sorted(ret_arts)), (False, sorted(sale_arts))]:
        typ_str = "Возврат суммы реализации" if is_ret else "Сумма реализации"
        for art in arts:
            ws.cell(r, 1, art)
            ws.cell(r, 2, f"=SUMIFS('Отчет Ozon'!$H$2:$H${LAST_DATA_ROW},'Отчет Ozon'!$E$2:$E${LAST_DATA_ROW},A{r},'Отчет Ozon'!$D$2:$D${LAST_DATA_ROW},\"{typ_str}\"{d_cond})")
            ws.cell(r, 3, f"=SUMIFS('Отчет Ozon'!$P$2:$P${LAST_DATA_ROW},'Отчет Ozon'!$E$2:$E${LAST_DATA_ROW},A{r},'Отчет Ozon'!$D$2:$D${LAST_DATA_ROW},\"{typ_str}\"{d_cond})")
            ws.cell(r, 4, f"=IFERROR(VLOOKUP(A{r},'Для заполнения'!$A:$C,3,FALSE),0)*B{r}")
            ws.cell(r, 5, f"=C{r}+D{r}" if is_ret else f"=C{r}-D{r}")
            for col in range(1, 7):
                cell = ws.cell(r, col)
                cell.font, cell.border = FONT_MAIN, BORDER_CELL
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
        cell.font, cell.fill, cell.border = FONT_BOLD, FILL_TOTAL, BORDER_CELL
    ws.cell(b2_tot, 2).number_format = FMT_INT
    for col in (3, 4, 5, 6):
        ws.cell(b2_tot, col).number_format = FMT_RUB

    r_tax = b2_tot + 1
    ws.cell(r_tax, 1, "Налог").font = FONT_MAIN
    ws.cell(r_tax, 5, "=Прибыль!$B$4").font = FONT_MAIN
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
        cell.font, cell.fill, cell.border = FONT_BOLD, FILL_TOTAL, BORDER_CELL
    ws.cell(r_net, 6).number_format = FMT_RUB

    # Sister's summary block (% of net buyer sales C{b2_tot})
    rs = r_net + 2
    for col, h in [(1, "Показатель"), (2, "руб."), (3, "%")]:
        c = ws.cell(rs, col, h)
        c.font, c.fill, c.border = FONT_HDR, FILL_HDR, BORDER_CELL
        c.alignment = Alignment(horizontal="center" if col > 1 else "left", vertical="center")

    summary_rows = [
        ("продажи - себест", f"=E{b2_tot}", f'=IF(C{b2_tot}=0,"",B{rs+1}/C{b2_tot})', False),
        ("расходы (с учётом баллов Ozon)", f"=C{b1_tot}", f'=IF(C{b2_tot}=0,"",B{rs+2}/C{b2_tot})', False),
        ("прибыль до вычета налогов", f"=F{b2_tot}", f'=IF(C{b2_tot}=0,"",B{rs+3}/C{b2_tot})', True),
        ("налог", f"=F{r_tax}", f'=IF(C{b2_tot}=0,"",B{rs+4}/C{b2_tot})', False),
        ("чистая прибыль", f"=F{r_net}", f'=IF(C{b2_tot}=0,"",B{rs+5}/C{b2_tot})', True),
        ("ср расход на 1 шт", f'=IF(B{b2_tot}=0,"",(ABS(C{b1_tot})+F{r_tax})/B{b2_tot})', None, False),
    ]
    for idx, (lbl, f_rub, f_pct, is_bold) in enumerate(summary_rows, start=1):
        rr = rs + idx
        c1 = ws.cell(rr, 1, lbl)
        c2 = ws.cell(rr, 2, f_rub)
        c3 = ws.cell(rr, 3, f_pct)
        for col in (1, 2, 3):
            cell = ws.cell(rr, col)
            cell.font = FONT_BOLD if is_bold else FONT_MAIN
            cell.border = BORDER_CELL
            if is_bold and lbl == "чистая прибыль":
                cell.fill = FILL_TOTAL
        c2.number_format = FMT_RUB
        if f_pct is not None:
            c3.number_format = "0.0%"

    for col, w in {1: 46, 2: 24, 3: 28, 4: 16, 5: 18, 6: 22}.items():
        ws.column_dimensions[get_column_letter(col)].width = w
    return b1_tot, b2_tot, r_tax, r_net, rs


def add_chart_and_recalc():
    excel = win32.DispatchEx("Excel.Application")
    excel.Visible = False
    excel.DisplayAlerts = False
    try:
        wb_com = excel.Workbooks.Open(str(OUT_OZON))
        wb_com.Application.CalculateFullRebuild()

        ws_com = wb_com.Sheets("Прибыль")
        left = ws_com.Range("E4").Left
        top = ws_com.Range("E4").Top
        co = ws_com.ChartObjects().Add(left, top, 520, 360)
        ch = co.Chart
        ch.ChartType = 57  # xlBarClustered
        ch.PlotVisibleOnly = False
        ch.SetSourceData(ws_com.Range("Z4:AA13"), 2)

        ch.HasLegend = False
        ch.HasTitle = True
        ch.ChartTitle.Text = "Топ-10 артикулов по продажам, ₽"
        ch.ChartTitle.IncludeInLayout = True
        ch.ChartTitle.Format.TextFrame2.TextRange.Font.Size = 11
        ch.ChartTitle.Format.TextFrame2.TextRange.Font.Bold = -1

        cg = ch.ChartGroups(1)
        cg.VaryByCategories = False
        cg.GapWidth = 65

        ser = ch.SeriesCollection(1)
        ser.Format.Fill.Visible = -1
        ser.Format.Fill.Solid()
        ser.Format.Fill.ForeColor.RGB = 47 + (85 << 8) + (151 << 16)
        ser.HasDataLabels = True
        ser.DataLabels().Position = 2
        ser.DataLabels().NumberFormatLinked = True
        ser.DataLabels().Format.TextFrame2.TextRange.Font.Size = 8

        ax_cat = ch.Axes(1)
        ax_cat.ReversePlotOrder = True
        ax_cat.Crosses = 4
        ax_cat.TickLabels.Font.Size = 9
        ax_cat.MajorTickMark = -4142

        ax_val = ch.Axes(2)
        ax_val.TickLabels.NumberFormatLinked = True
        ax_val.TickLabels.Font.Size = 8
        ax_val.HasMajorGridlines = True
        ax_val.MajorGridlines.Format.Line.ForeColor.RGB = 217 + (217 << 8) + (217 << 16)
        ax_val.MajorTickMark = -4142

        ch.PlotArea.Format.Fill.Visible = 0
        ch.ChartArea.Format.Line.ForeColor.RGB = 200 + (200 << 8) + (200 << 16)

        # Landscape fit-to-1-page-wide print setup for Прибыль and По месяцам, Portrait for За последнюю неделю
        for sname in ("Прибыль", "По месяцам"):
            ps = wb_com.Sheets(sname).PageSetup
            ps.Orientation = 2  # xlLandscape
            ps.Zoom = False
            ps.FitToPagesWide = 1
            ps.FitToPagesTall = 1

        ps_w = wb_com.Sheets("За последнюю неделю").PageSetup
        ps_w.Orientation = 1  # xlPortrait
        ps_w.Zoom = False
        ps_w.FitToPagesWide = 1
        ps_w.FitToPagesTall = False

        wb_com.Save()
        wb_com.Sheets(["Прибыль", "За последнюю неделю"]).Select()
        wb_com.ActiveSheet.ExportAsFixedFormat(0, str(PDF_PREVIEW))
        wb_com.Close(SaveChanges=False)
    finally:
        excel.Quit()


def main():
    wb_costs = load_wb_costs()
    headers, data_rows, sold_qty, art_meta = load_ozon_source()

    wb = openpyxl.Workbook()
    build_otchet_ozon(wb, headers, data_rows)
    build_pribyl(wb)
    w_refs = build_weekly_user_format(wb, data_rows)
    build_po_artikulam(wb)
    build_dla_zapolneniya(wb, sold_qty, art_meta, wb_costs)
    build_po_mesyacam(wb)

    # Order sheets: Прибыль, За последнюю неделю, По месяцам, По артикулам, Для заполнения, Отчет Ozon
    wb._sheets = [
        wb["Прибыль"],
        wb["За последнюю неделю"],
        wb["По месяцам"],
        wb["По артикулам"],
        wb["Для заполнения"],
        wb["Отчет Ozon"],
    ]
    wb.save(OUT_OZON)
    print(f"Openpyxl saved {OUT_OZON} ({len(data_rows)} rows, {len(art_meta)} SKUs)")

    add_chart_and_recalc()
    print(f"Excel COM recalculation & PDF export complete: {PDF_PREVIEW}")

    wb_val = openpyxl.load_workbook(OUT_OZON, data_only=True)
    ws_p = wb_val["Прибыль"]
    print(f"Прибыль (11%): Налог={ws_p['B26'].value:,.2f}, Чистая прибыль={ws_p['B27'].value:,.2f}, Сверка={ws_p['B31'].value}")
    ws_w = wb_val["За последнюю неделю"]
    b1t, b2t, rt, rn, rs = w_refs
    print(f"За последнюю неделю: Расходы={ws_w.cell(b1t,3).value:,.2f}, Реализация={ws_w.cell(b2t,3).value:,.2f}, К оплате={ws_w.cell(b1t,3).value + ws_w.cell(b2t,3).value:,.2f}, Налог={ws_w.cell(rt,6).value:,.2f}, Чистая прибыль={ws_w.cell(rn,6).value:,.2f}")
    print("Сводка сестры (руб. | %):")
    for r in range(rs + 1, rs + 7):
        lbl = ws_w.cell(r, 1).value
        rub = ws_w.cell(r, 2).value
        pct = ws_w.cell(r, 3).value
        pct_s = f"{pct*100:.2f}%" if isinstance(pct, (int, float)) else "-"
        print(f"  {lbl}: {rub:,.2f} | {pct_s}")


if __name__ == "__main__":
    main()
