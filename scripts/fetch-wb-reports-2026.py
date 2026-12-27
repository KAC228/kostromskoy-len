import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = ROOT / ".env.local"
CACHE_PATH = ROOT / "scripts" / "data" / "wb-reports-2026.json"
API_URL = "https://finance-api.wildberries.ru/api/finance/v1/sales-reports/detailed"


def load_wb_token() -> str:
    if not ENV_PATH.exists():
        raise FileNotFoundError(f"Не найден файл {ENV_PATH}")
    with ENV_PATH.open("r", encoding="utf-8", errors="replace") as f:
        for line in f:
            line = line.strip()
            if line.startswith("WB_API_TOKEN="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise ValueError("WB_API_TOKEN не найден в .env.local")


def post_report_page(token: str, date_from: str, date_to: str, rrd_id: int = 0, limit: int = 100000):
    payload = json.dumps({
        "dateFrom": date_from,
        "dateTo": date_to,
        "limit": limit,
        "rrdId": rrd_id,
        "period": "weekly",
    }).encode("utf-8")

    while True:
        req = urllib.request.Request(
            API_URL,
            data=payload,
            method="POST",
            headers={
                "Authorization": token,
                "Content-Type": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                raw = resp.read().decode("utf-8")
                data = json.loads(raw)
                if data is None:
                    return []
                if not isinstance(data, list):
                    raise RuntimeError(f"Неожиданный тип ответа API: {type(data).__name__}: {str(data)[:300]}")
                return data
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="replace")
            if e.code == 429:
                retry_hdr = e.headers.get("X-RateLimit-Retry") or e.headers.get("Retry-After")
                try:
                    wait_sec = int(float(retry_hdr)) + 2 if retry_hdr else 62
                except ValueError:
                    wait_sec = 62
                wait_sec = max(wait_sec, 5)
                print(f"[429] Лимит запросов ({date_from}..{date_to}, rrdId={rrd_id}). Жду {wait_sec} сек...", flush=True)
                time.sleep(wait_sec)
                continue
            raise RuntimeError(f"HTTP {e.code} для {date_from}..{date_to}: {body[:500]}") from e


def fetch_range(token: str, date_from: str, date_to: str, limit: int = 100000):
    all_rows = []
    rrd_id = 0
    page = 1
    while True:
        print(f"Запрос {date_from}..{date_to}, страница {page}, rrdId={rrd_id}...", flush=True)
        rows = post_report_page(token, date_from, date_to, rrd_id=rrd_id, limit=limit)
        print(f"  получено строк: {len(rows)}", flush=True)
        if not rows:
            break
        all_rows.extend(rows)
        if len(rows) < limit:
            break
        next_rrd = rows[-1].get("rrdId")
        if not next_rrd or next_rrd == rrd_id:
            break
        rrd_id = next_rrd
        page += 1
        time.sleep(62)
    return all_rows


def quarter_ranges(year: int, end_date: date):
    ranges = []
    starts = [
        date(year, 1, 1),
        date(year, 4, 1),
        date(year, 7, 1),
        date(year, 10, 1),
    ]
    ends = [
        date(year, 3, 31),
        date(year, 6, 30),
        date(year, 9, 30),
        end_date,
    ]
    for s, e in zip(starts, ends):
        if s <= end_date:
            ranges.append((s.isoformat(), min(e, end_date).isoformat()))
    return ranges


def main():
    token = load_wb_token()
    date_from = "2026-01-01"
    date_to = "2026-12-26"

    try:
        rows = fetch_range(token, date_from, date_to)
    except RuntimeError as err:
        if "HTTP 400" in str(err):
            print(f"Диапазон 1 год отклонён ({err}), переключаюсь на квартальные запросы...", flush=True)
            rows = []
            chunks = quarter_ranges(2026, date(2026, 12, 26))
            for idx, (cf, ct) in enumerate(chunks):
                if idx > 0:
                    time.sleep(62)
                rows.extend(fetch_range(token, cf, ct))
        else:
            raise

    dedup = {}
    no_id = []
    for row in rows:
        rid = row.get("rrdId")
        if rid is not None:
            dedup[rid] = row
        else:
            no_id.append(row)

    result = list(dedup.values()) + no_id
    result.sort(key=lambda r: (r.get("dateFrom") or "", r.get("rrDate") or "", r.get("rrdId") or 0))

    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    with CACHE_PATH.open("w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False)

    reports = sorted({(r.get("reportId"), r.get("dateFrom"), r.get("dateTo")) for r in result})
    print(f"Готово! Уникальных строк: {len(result)}, отчётов (недель): {len(reports)}")
    if reports:
        print(f"Первый отчёт: {reports[0]}, последний отчёт: {reports[-1]}")
    print(f"Кэш сохранён в: {CACHE_PATH}")


if __name__ == "__main__":
    main()
