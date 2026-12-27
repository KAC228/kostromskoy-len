import copy
import datetime
import json
from pathlib import Path
import openpyxl
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
CACHE_PATH = ROOT / "scripts" / "data" / "wb-reports-2026.json"
XLSX_PATH = ROOT / "Аналитика WB — чистая прибыль.xlsx"


def to_num(val, default=0.0):
    if val is None or val == "":
        return default
    if isinstance(val, (int, float)):
        return val
    s = str(val).strip().replace(",", ".")
    try:
        f = float(s)
        return int(f) if f.is_integer() and "." not in s else f
    except ValueError:
        return default


def to_int_or_str(val):
    if val is None or val == "":
        return None
    if isinstance(val, int):
        return val
    s = str(val).strip()
    if s.isdigit():
        return int(s)
    return s


def to_date(val):
    if not val:
        return None
    s = str(val).strip()
    if len(s) >= 10 and s[4] == "-" and s[7] == "-":
        try:
            y, m, d = int(s[0:4]), int(s[5:7]), int(s[8:10])
            return datetime.datetime(y, m, d)
        except ValueError:
            return None
    return None


def opt_str(val):
    if val is None:
        return None
    s = str(val)
    return s if s != "" else None


def map_row(idx: int, r: dict) -> list:
    return [
        idx,                                          # 1 A: №
        to_num(r.get("giId"), 0),                     # 2 B: Номер поставки
        opt_str(r.get("subjectName")),                # 3 C: Предмет
        to_num(r.get("nmId"), 0),                     # 4 D: Код номенклатуры
        opt_str(r.get("brandName")),                  # 5 E: Бренд
        opt_str(r.get("vendorCode")),                 # 6 F: Артикул поставщика
        opt_str(r.get("title")),                      # 7 G: Название
        to_int_or_str(r.get("techSize")),             # 8 H: Размер
        to_int_or_str(r.get("sku")),                  # 9 I: Баркод
        opt_str(r.get("docTypeName")),                # 10 J: Тип документа
        opt_str(r.get("sellerOperName")),             # 11 K: Обоснование для оплаты
        to_date(r.get("orderDt")),                    # 12 L: Дата заказа покупателем
        to_date(r.get("saleDt")),                     # 13 M: Дата продажи
        to_num(r.get("quantity"), 0),                 # 14 N: Кол-во
        to_num(r.get("retailPrice"), 0),              # 15 O: Цена розничная
        to_num(r.get("retailAmount"), 0),             # 16 P: Вайлдберриз реализовал Товар (Пр)
        to_num(r.get("productDiscountForReport"), 0), # 17 Q: Согласованный продуктовый дисконт, %
        to_num(r.get("sellerPromo"), 0),              # 18 R: Промокод, %
        to_num(r.get("salePercent"), 0),              # 19 S: Итоговая согласованная скидка, %
        to_num(r.get("retailPriceWithDisc"), 0),      # 20 T: Цена розничная с учетом согласованной скидки
        to_num(r.get("supRatingUp"), 0),              # 21 U: Размер снижения кВВ из-за рейтинга, %
        to_num(r.get("isKgvpV2"), 0),                 # 22 V: Размер изменения кВВ из-за акции, %
        to_num(r.get("spp"), 0),                      # 23 W: Платформенные скидки, %
        to_num(r.get("commissionPercent"), 0),        # 24 X: Размер кВВ, %
        to_num(r.get("kvwBase"), 0),                  # 25 Y: Размер кВВ без НДС, % Базовый
        to_num(r.get("kvw"), 0),                      # 26 Z: Итоговый кВВ без НДС, %
        to_num(r.get("ppvzSalesCommission"), 0),      # 27 AA: Вознаграждение с продаж до вычета услуг поверенного, без НДС
        to_num(r.get("ppvzReward"), 0),               # 28 AB: Возмещение за выдачу и возврат товаров на ПВЗ
        to_num(r.get("acquiringFee"), 0),             # 29 AC: Компенсация платёжных услуг/...
        to_num(r.get("acquiringPercent"), 0),         # 30 AD: Размер компенсации платёжных услуг/...
        opt_str(r.get("paymentProcessing")),          # 31 AE: Тип платежа...
        to_num(r.get("vw"), 0),                       # 32 AF: Вознаграждение Вайлдберриз (ВВ), без НДС
        to_num(r.get("vwNds"), 0),                    # 33 AG: НДС с Вознаграждения Вайлдберриз
        to_num(r.get("forPay"), 0),                   # 34 AH: К перечислению Продавцу за реализованный Товар
        to_num(r.get("deliveryAmount"), 0),           # 35 AI: Количество доставок
        to_num(r.get("returnAmount"), 0),             # 36 AJ: Количество возврата
        to_num(r.get("deliveryService"), 0),          # 37 AK: Услуги по доставке товара покупателю
        to_date(r.get("fixTariffDateFrom")),          # 38 AL: Дата начала действия фиксации
        to_date(r.get("fixTariffDateTo")),            # 39 AM: Дата конца действия фиксации
        "Да" if r.get("srvDbs") else None,            # 40 AN: Признак услуги платной доставки
        to_num(r.get("penalty"), 0),                  # 41 AO: Общая сумма штрафов
        to_num(r.get("additionalPayment"), 0),        # 42 AP: Корректировка Вознаграждения Вайлдберриз (ВВ)
        opt_str(r.get("bonusTypeName")),              # 43 AQ: Виды доставок, штрафов и корректировок ВВ
        to_int_or_str(r.get("stickerId")),            # 44 AR: Стикер МП
        opt_str(r.get("acquiringBank")),              # 45 AS: Наименование банка-эквайера
        to_num(r.get("ppvzOfficeId"), 0),             # 46 AT: Номер офиса
        opt_str(r.get("ppvzOfficeName")),             # 47 AU: Наименование офиса доставки
        opt_str(r.get("ppvzSupplierInn")),            # 48 AV: ИНН партнера
        opt_str(r.get("ppvzSupplierName")),           # 49 AW: Партнер
        opt_str(r.get("officeName")),                 # 50 AX: Склад
        opt_str(r.get("country")),                    # 51 AY: Страна
        opt_str(r.get("giBoxTypeName")),              # 52 AZ: Тип коробов
        opt_str(r.get("declarationNumber")),          # 53 BA: Номер таможенной декларации
        to_num(r.get("orderId"), 0),                  # 54 BB: Номер сборочного задания
        None,                                         # 55 BC: Код маркировки
        to_num(r.get("shkId"), 0),                    # 56 BD: ШК
        opt_str(r.get("srid")),                       # 57 BE: Srid
        to_num(r.get("rebillLogisticCost"), 0),       # 58 BF: Возмещение издержек по перемещению и операционной обработке товара
        opt_str(r.get("rebillLogisticOrg")),          # 59 BG: Организатор перевозки
        to_num(r.get("paidStorage"), 0),              # 60 BH: Хранение
        to_num(r.get("deduction"), 0),                # 61 BI: Удержания
        to_num(r.get("paidAcceptance"), 0),           # 62 BJ: Операции на приемке
        to_num(r.get("dlvPrc"), 0),                   # 63 BK: Фиксированный коэффициент склада по поставке
        "Да" if r.get("isB2b") else "Нет",            # 64 BL: Признак продажи юридическому лицу
        to_num(r.get("trbxId"), 0),                   # 65 BM: Номер короба для обработки товара
        to_num(r.get("installmentCofinancingAmount"), 0),  # 66 BN: Скидка по программе софинансирования
        to_num(r.get("wibesDiscountPercent"), 0),     # 67 BO: Скидка Wibes, %
        to_num(r.get("cashbackDiscount"), 0),         # 68 BP: Компенсация скидки по программе лояльности
        to_num(r.get("cashbackAmount"), 0),           # 69 BQ: Стоимость участия в программе лояльности
        to_num(r.get("cashbackCommissionChange"), 0), # 70 BR: Сумма баллов, удержанных по программе лояльности
        opt_str(r.get("orderUid")),                   # 71 BS: Id корзины заказа
        to_num(r.get("paymentSchedule"), 0),          # 72 BT: Разовое изменение срока перечисления денежных средств
        to_num(r.get("sellerPromoId"), 0),            # 73 BU: Id собственной акции продавца с дополнительной скидкой
        to_num(r.get("sellerPromoDiscount"), 0),      # 74 BV: Размер дополнительной скидки по собственной акции продавца, %
        opt_str(r.get("deliveryMethod")),             # 75 BW: Способы продажи и тип товара
        to_num(r.get("loyaltyId"), 0),                # 76 BX: Уникальный идентификатор скидки лояльности от продавца
        to_num(r.get("loyaltyDiscount"), 0),          # 77 BY: Размер скидки лояльности от продавца, %
        opt_str(r.get("uuidPromocode")),              # 78 BZ: Id промокода
        to_num(r.get("salePricePromocodeDiscountPrc"), 0), # 79 CA: Скидка за промокод, %
        opt_str(r.get("articleSubstitution")),        # 80 CB: Id подменного артикула
        to_num(r.get("salePriceAffiliatedDiscountPrc"), 0), # 81 CC: Скидка по подменному артикулу, %
        to_num(r.get("salePriceWholesaleDiscountPrc"), 0),  # 82 CD: Оптовая скидка для бизнеса, %
        opt_str(r.get("b2bCustomerTin")),             # 83 CE: ИНН покупателя-юрлица или ИП
        opt_str(r.get("paidWithSocialCertificate")),  # 84 CF: Оплата социальным сертификатом
        to_num(r.get("warehouseLogisticsCoeff"), 0),  # 85 CG: Коэффициент доставки
        opt_str(r.get("buyerTaxRegistrationReasonCode")), # 86 CH: КПП покупателя-юрлица
        opt_str(r.get("utdUcdNumber")),               # 87 CI: Номер УПД или УКД
        opt_str(r.get("utdUcdDate")),                 # 88 CJ: Дата УПД или УКД
    ]


def da_formula(row_num: int) -> str:
    return (
        f'=IF(COUNTA($A{row_num}:$CZ{row_num})=0,"",'
        f'IF(OR(Столбцы!$E$4=0,Столбцы!$E$5=0,Столбцы!$E$7=0,Столбцы!$E$8=0),0,'
        f'IF(OR(INDEX($A{row_num}:$CZ{row_num},1,Столбцы!$E$4)="Продажа",'
        f'INDEX($A{row_num}:$CZ{row_num},1,Столбцы!$E$4)="Возврат"),'
        f'N(INDEX($A{row_num}:$CZ{row_num},1,Столбцы!$E$5))*'
        f'N(INDEX($A{row_num}:$CZ{row_num},1,Столбцы!$E$7))-'
        f'N(INDEX($A{row_num}:$CZ{row_num},1,Столбцы!$E$8)),0)))'
    )


def load_cost_map(ws_fill) -> list:
    items = []
    for r in range(4, ws_fill.max_row + 1):
        art = ws_fill.cell(r, 1).value
        if not art:
            continue
        size = ws_fill.cell(r, 2).value
        cost = to_num(ws_fill.cell(r, 3).value, 0.0)
        items.append((str(art).strip().lower(), "" if size is None else str(size).strip().lower(), float(cost)))
    return items


def compute_weekly_summary(api_rows: list, cost_items: list, tax_rate: float) -> list:
    by_week = {}
    for r in api_rows:
        key = (r.get("dateFrom") or "", r.get("dateTo") or "")
        by_week.setdefault(key, []).append(r)

    summary = []
    for (df, dt), rows in sorted(by_week.items()):
        sales_rub = 0.0
        sales_pcs = 0.0
        ret_rub = 0.0
        ret_pcs = 0.0
        comm_rub = 0.0
        logistics = 0.0
        storage = 0.0
        other_ded = 0.0
        additional = 0.0
        for_pay_net = 0.0

        for r in rows:
            op = r.get("sellerOperName") or ""
            qty = float(to_num(r.get("quantity"), 0))
            ra = float(to_num(r.get("retailAmount"), 0))
            rpd = float(to_num(r.get("retailPriceWithDisc"), 0))
            fp = float(to_num(r.get("forPay"), 0))

            if op == "Продажа":
                sales_rub += ra
                sales_pcs += qty
                comm_rub += qty * rpd - fp
                for_pay_net += fp
            elif op == "Коррекция продаж":
                for_pay_net += fp
            elif op == "Возврат":
                ret_rub += ra
                ret_pcs += qty
                comm_rub -= (qty * rpd - fp)
                for_pay_net -= fp

            logistics += float(to_num(r.get("deliveryService"), 0))
            storage += float(to_num(r.get("paidStorage"), 0))
            other_ded += (
                float(to_num(r.get("deduction"), 0))
                + float(to_num(r.get("penalty"), 0))
                + float(to_num(r.get("paidAcceptance"), 0))
            )
            additional += (
                float(to_num(r.get("additionalPayment"), 0))
                + float(to_num(r.get("rebillLogisticCost"), 0))
            )

        # Cost per article matching По артикулам logic
        cost_total = 0.0
        for art, size, unit_cost in cost_items:
            sold_a = 0.0
            ret_a = 0.0
            no_size = size in ("", "0")
            for r in rows:
                r_art = str(r.get("vendorCode") or "").strip().lower()
                if r_art != art:
                    continue
                if not no_size:
                    r_size = str(r.get("techSize") or "").strip().lower()
                    if r_size != size:
                        continue
                op = r.get("sellerOperName") or ""
                qty = float(to_num(r.get("quantity"), 0))
                if op in ("Продажа", "Коррекция продаж"):
                    sold_a += qty
                elif op == "Возврат":
                    ret_a += qty
            cost_total += (sold_a - ret_a) * unit_cost

        buyout = sales_pcs / (sales_pcs + ret_pcs) if (sales_pcs + ret_pcs) > 0 else None
        total_payout = for_pay_net - logistics - storage - other_ded + additional
        gross_profit = total_payout - cost_total
        tax = max(0.0, sales_rub - ret_rub) * tax_rate
        net_profit = gross_profit - tax
        margin = net_profit / (sales_rub - ret_rub) if (sales_rub - ret_rub) != 0 else None
        roi = net_profit / cost_total if cost_total != 0 else None

        summary.append([
            f"{df} — {dt}",
            round(sales_rub, 2),
            round(sales_pcs, 2),
            round(ret_rub, 2),
            round(ret_pcs, 2),
            buyout,
            round(comm_rub, 2),
            round(logistics, 2),
            round(storage, 2),
            round(other_ded, 2),
            round(additional, 2),
            round(total_payout, 2),
            round(cost_total, 2),
            round(tax, 2),
            round(net_profit, 2),
            margin,
            roi,
        ])
    return summary


def main():
    with CACHE_PATH.open("r", encoding="utf-8") as f:
        api_rows = json.load(f)

    wb = openpyxl.load_workbook(XLSX_PATH, data_only=False)
    ws_ot = wb["Отчет ВБ"]

    # 1. Clear A:CJ from row 2 to max_row
    old_max_row = ws_ot.max_row
    for r in range(2, old_max_row + 1):
        for c in range(1, 89):
            ws_ot.cell(r, c).value = None

    # 2. Write all fetched rows starting at row 2
    for idx, r_data in enumerate(api_rows, start=1):
        row_num = idx + 1
        mapped = map_row(idx, r_data)
        for c, val in enumerate(mapped, start=1):
            ws_ot.cell(row_num, c).value = val

    # 3. Extend DA formula & update $7828 references if needed
    new_last_row = max(7828, len(api_rows) + 501)
    if new_last_row > 7828:
        for r in range(7829, new_last_row + 1):
            ws_ot.cell(r, 105).value = da_formula(r)

        for sheet_name in ("Прибыль", "По артикулам"):
            ws_s = wb[sheet_name]
            for row in ws_s.iter_rows():
                for cell in row:
                    if isinstance(cell.value, str) and cell.value.startswith("=") and "$7828" in cell.value:
                        cell.value = cell.value.replace("$7828", f"${new_last_row}")

    # 4. Populate Сводка
    ws_sv = wb["Сводка"]
    tax_rate = float(to_num(wb["Прибыль"]["B4"].value, 0.06))
    cost_items = load_cost_map(wb["Для заполнения"])
    weekly = compute_weekly_summary(api_rows, cost_items, tax_rate)

    # Clear existing values in cols A..Q for rows 4..ws_sv.max_row
    for r in range(4, ws_sv.max_row + 1):
        for c in range(1, 18):
            ws_sv.cell(r, c).value = None

    # Extend Сводка rows if > 53 periods
    last_sv_row = 3 + len(weekly)
    if last_sv_row > ws_sv.max_row:
        tmpl_row = ws_sv.max_row
        for r in range(ws_sv.max_row + 1, last_sv_row + 1):
            for c in range(1, 25):
                src = ws_sv.cell(tmpl_row, c)
                dst = ws_sv.cell(r, c)
                if src.has_style:
                    dst.font = copy.copy(src.font)
                    dst.fill = copy.copy(src.fill)
                    dst.border = copy.copy(src.border)
                    dst.alignment = copy.copy(src.alignment)
                    dst.number_format = src.number_format
            ws_sv.cell(r, 24).value = f'=IF(A{r}="","",N(O{r})-N(R{r})-N(S{r})-N(T{r})-N(U{r})-N(V{r})-N(W{r}))'

    for i, wrow in enumerate(weekly):
        r = 4 + i
        for c, val in enumerate(wrow, start=1):
            ws_sv.cell(r, c).value = val

    wb.save(XLSX_PATH)
    print(f"Сохранено в {XLSX_PATH}: строк в Отчет ВБ = {len(api_rows)}, диапазон формул = $2:${new_last_row}, недель в Сводка = {len(weekly)}")


if __name__ == "__main__":
    main()
