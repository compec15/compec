#!/usr/bin/env python3
"""컨트롤 타워 data.json 자동 갱신.

화면(index.html · css · js)은 건드리지 않고 data.json만 다시 씁니다.
갱신 뒤 git commit / push만 하면 GitHub Pages 화면이 바뀝니다.

사용 예
    python3 tools/update-data.py                # 실제 갱신
    python3 tools/update-data.py --dry-run      # 결과만 미리보기
    python3 tools/update-data.py --xlsx ../../downloads/600pyeong-20261211-after.xlsx

값을 못 가져온 항목은 이전 data.json 값을 그대로 둡니다(덮어쓰지 않음).
"""
from __future__ import annotations

import argparse
import datetime as dt
import glob
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data.json"
FARM_CALENDAR_PATH = ROOT / "farm-calendar.json"
WEEK = ["일", "월", "화", "수", "목", "금", "토"]

COND = {
    "clear": ("맑음", "clear"),
    "mostly clear": ("대체로 맑음", "mostly-clear"),
    "partly cloudy": ("구름 조금", "partly-cloudy"),
    "mostly cloudy": ("구름 많음", "mostly-cloudy"),
    "cloudy": ("흐림", "cloudy"),
    "drizzle": ("이슬비", "drizzle"),
    "rain": ("비", "rain"),
    "showers": ("소나기", "rain"),
    "thunderstorm": ("천둥·번개", "rain"),
    "snow": ("눈", "snow"),
    "fog": ("안개", "fog"),
    "haze": ("연무", "fog"),
    "windy": ("바람 많음", "cloudy"),
    "breezy": ("바람 있음", "cloudy"),
}

WIND = {
    "N": "북풍", "NNE": "북북동풍", "NE": "북동풍", "ENE": "동북동풍",
    "E": "동풍", "ESE": "동남동풍", "SE": "남동풍", "SSE": "남남동풍",
    "S": "남풍", "SSW": "남남서풍", "SW": "남서풍", "WSW": "서남서풍",
    "W": "서풍", "WNW": "서북서풍", "NW": "북서풍", "NNW": "북북서풍",
}

# --------------------------------------------------------------------------
# 2027년 핵심 목표 (고정값)
#   날씨·일정·농장 데이터를 다시 써도 이 블록은 지워지지 않도록 여기서 매번 채운다.
#   확인되지 않은 규격·원가·판매가·유통기한은 넣지 않고 "미정"으로만 표기한다.
# --------------------------------------------------------------------------

GOAL_2027 = {
    "label": "2027년 핵심 목표",
    "title": "망고청 · 망고 젤리 스틱 상품화",
    "summary": "생과 수확기(6~8월) 밖에서도 팔 수 있는 가공품 2종을 2027년에 내놓는다",
    "stage": "시제품 완료 · 규격 확정 대기",
    "docUrl": (
        "https://docs.google.com/document/d/"
        "1QSYR0IvVhBh3CFddByg5OxigUc9XPLouR1VtoQWD6II/edit"
    ),
    "docLabel": "상품화 기획서 열기",
    "products": [
        {
            "name": "망고청",
            "tone": "mango",
            "facts": [
                "스파우트 파우치 3개 시제품",
                "진한 농도 · 식빵에 발라도 좋을 맛",
                "2026-12-17 냉동 보관 테스트 시작",
            ],
            "spec": "용기 규격 · 용량 미정",
        },
        {
            "name": "망고 젤리 스틱",
            "tone": "mint",
            "facts": [
                "시제품 6개 · 맛 만족",
                "지금은 크기가 커서 소형 규격으로 줄일 예정",
                "규격 확정 후 포장 디자인 시안",
            ],
            "spec": "스틱 규격 · 중량 미정",
        },
    ],
    "done": [
        {"date": "2026-11-30", "text": "디저트 메뉴개발 멘토링 1회차"},
        {"date": "2026-12-09", "text": "땅끝이랑협동조합 가입"},
        {"date": "2026-12-09", "text": "즉석판매제조·가공업 요건 확인"},
        {"date": "2026-12-16", "text": "멘토링 2회차 실습 · 망고 4.4kg로 2종 제조"},
        {"date": "2026-12-17", "text": "숙성 완료 · 냉동 보관 테스트"},
        {"date": "2026-12-25", "text": "망고청·곤약젤리 레시피·구매처 기획서 수록 (비공개)"},
    ],
    "steps": [
        {"label": "스틱 크기·용량과 망고청 용기 규격 확정", "status": "next"},
        {"label": "포장 디자인·라벨 시안 제작", "status": "todo"},
        {"label": "가공지원센터 가공창업 교육 · 땅끝이랑협동조합 생산 연계", "status": "todo"},
        {"label": "식품위생교육·보건증·영업신고", "status": "todo"},
        {"label": "냉동·해동 식감 · 유통기한 · 원가·판매가", "status": "doing"},
        {"label": "판매 채널 등록 (스마트스토어·카페24·로컬푸드·아이디어스)", "status": "todo"},
    ],
    "note": "규격·원가·판매가·유통기한은 아직 미정입니다. 정해지는 대로 이 카드에 반영합니다.",
}


# --------------------------------------------------------------------------
# 고정 바로가기 (시트·채널 탭)
#   날씨·일정·농장 데이터를 다시 써도 이 카드가 빠지지 않도록 매번 확인해 채운다.
#   비공개 시트라도 링크만 두고 시트 내용·금액은 여기에 적지 않는다.
# --------------------------------------------------------------------------

FIXED_LINKS = [
    {
        "group": "농장 안내",
        "item": {
            "label": "발표용 농장 소개서",
            "desc": (
                "방문객·거래처에게 TV·모니터로 보여 주는 16:9 슬라이드 8장 "
                "(농장 소개 · 가격 안내 · QR 채널 · 오시는 길)"
            ),
            "url": "https://compec15.github.io/compec/farm.html",
            "icon": "leaf",
            "tone": "mango",
        },
    },
    {
        "group": "구글 시트",
        "item": {
            "label": "서홍애플망고 시설재배력 (800평)",
            "desc": (
                "표준재배력 틀 + 2026년 실측·2027년 5년차 시비 환산 · 월별 체크 "
                "(본인 계정 로그인 시 열림)"
            ),
            "url": (
                "https://docs.google.com/spreadsheets/d/"
                "1Kwxtl1TSpRg3rfDNw1lsCNw2mAnp7kXXUXeszX1M3Us/edit"
            ),
            "icon": "sheet",
            "tone": "mango",
        },
    },
]


def ensure_fixed_links(data: dict) -> None:
    """고정 바로가기 카드가 links에 없으면 그룹 끝에 넣고, 내용이 다르면 맞춘다."""
    links = data.setdefault("links", [])
    for fixed in FIXED_LINKS:
        item = fixed["item"]
        group = next((g for g in links if g.get("group") == fixed["group"]), None)
        if group is None:
            group = {"group": fixed["group"], "items": []}
            links.append(group)
        group.setdefault("items", [])
        same = next((i for i in group["items"] if i.get("url") == item["url"]), None)
        if same is None:
            group["items"].append(json.loads(json.dumps(item)))
            log(f"· 고정 바로가기 추가: {item['label']}")
            continue
        changed = False
        for key, value in item.items():
            if same.get(key) != value:
                same[key] = value
                changed = True
        if changed:
            log(f"· 고정 바로가기 갱신: {item['label']}")


# --------------------------------------------------------------------------
# 농사 캘린더 (별도 파일 farm-calendar.json → data.json["farmCalendar"])
#   연도별 작목·일정은 farm-calendar.json 하나만 고치면 다음 날 갱신 때 그대로 실린다.
#   파일이 없거나 형식이 어긋나면 이전 data.json의 farmCalendar 값을 그대로 둔다.
# --------------------------------------------------------------------------

def load_farm_calendar() -> dict | None:
    if not FARM_CALENDAR_PATH.exists():
        log("- farm-calendar.json이 없어 농사 캘린더는 이전 값을 유지합니다.")
        return None
    try:
        cal = json.loads(FARM_CALENDAR_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        log(f"! farm-calendar.json을 읽지 못했습니다({exc}). 이전 농사 캘린더 값을 유지합니다.")
        return None
    years = cal.get("years") if isinstance(cal, dict) else None
    if not isinstance(years, dict) or not years:
        log("! farm-calendar.json에 years가 없어 이전 농사 캘린더 값을 유지합니다.")
        return None
    order = cal.get("yearOrder") or list(years.keys())
    cal["yearOrder"] = [str(y) for y in order if str(y) in years]
    if not cal["yearOrder"]:
        cal["yearOrder"] = list(years.keys())
    if str(cal.get("defaultYear")) not in years:
        cal["defaultYear"] = cal["yearOrder"][-1]
    else:
        cal["defaultYear"] = str(cal["defaultYear"])

    for y, ydata in years.items():
        items = (ydata or {}).get("items") or []
        for it in items:
            crop = it.get("crop") or "(이름 없음)"
            if not it.get("crop") or not it.get("status"):
                log(f"! 농사 캘린더 형식 오류: {y}년 항목에 crop/status가 없습니다")
                return None
            for sg in it.get("months") or []:
                a, b = sg.get("from"), sg.get("to")
                if not (isinstance(a, int) and isinstance(b, int) and 1 <= a <= b <= 12) or not sg.get("stage"):
                    log(f"! 농사 캘린더 형식 오류: {y}년 {crop} → {sg}")
                    return None

    summary = ", ".join(
        f"{y}년 {len((v or {}).get('items') or [])}개" for y, v in years.items()
    )
    log(f"· 농사 캘린더 반영: {summary} (기본 {cal['defaultYear']}년)")
    return cal


# --------------------------------------------------------------------------
# 공통
# --------------------------------------------------------------------------

def log(msg: str) -> None:
    print(msg, flush=True)


def run(cmd: list[str], timeout: int = 150) -> tuple[bool, str]:
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    except Exception as exc:  # noqa: BLE001
        return False, f"{type(exc).__name__}: {exc}"
    out = (p.stdout or "") + (("\n" + p.stderr) if p.stderr else "")
    return p.returncode == 0, out


def extract_json(text: str):
    """CLI 출력(외부 콘텐츠 마커·preamble 포함)에서 첫 JSON 값만 꺼낸다."""
    start = text.find("{")
    if start < 0:
        return None
    try:
        value, _ = json.JSONDecoder().raw_decode(text[start:])
        return value
    except json.JSONDecodeError:
        return None


def load_old() -> dict:
    if DATA_PATH.exists():
        try:
            return json.loads(DATA_PATH.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            log("! 기존 data.json을 읽지 못했습니다. 새로 만듭니다.")
    return {}


def cond_of(text: str) -> tuple[str, str]:
    key = (text or "").strip().lower()
    if key in COND:
        return COND[key]
    for k, v in COND.items():
        if k in key:
            return v
    return (text or "", "cloudy")


# --------------------------------------------------------------------------
# 날씨
# --------------------------------------------------------------------------

def fetch_weather(place: str) -> dict | None:
    ok, out = run(["weather", place], timeout=90)
    if not ok:
        log(f"! weather 실패: {out.strip()[:200]}")
        return None
    raw = extract_json(out)
    if not raw or not raw.get("ok"):
        log("! weather 응답 형식이 예상과 다릅니다.")
        return None
    d = raw.get("data") or {}
    now = d.get("now") or {}
    days = d.get("days") or []
    if not days:
        return None

    today = days[0]
    n_cond, n_code = cond_of(now.get("condition", ""))
    t_cond, t_code = cond_of(today.get("condition", ""))

    out_days = []
    for day in days[:7]:
        c_ko, c_code = cond_of(day.get("condition", ""))
        out_days.append({
            "date": day.get("date"),
            "code": c_code,
            "condition": c_ko,
            "highC": day.get("high_c"),
            "lowC": day.get("low_c"),
            "precipChance": day.get("precipitation_chance", 0),
        })

    air = d.get("air_quality") or {}
    pm10 = air.get("pm10") or {}
    pm25 = air.get("pm25") or {}

    result = {
        "place": place_name(place),
        "now": {
            "observed": now.get("time"),
            "code": n_code,
            "condition": n_cond,
            "tempC": now.get("temperature_c"),
            "feelsC": now.get("feels_like_c"),
            "humidity": now.get("humidity"),
            "windKmh": now.get("wind_kmh"),
            "windDir": WIND.get((now.get("wind_direction") or "").upper(), now.get("wind_direction") or ""),
        },
        "today": {
            "date": today.get("date"),
            "code": t_code,
            "condition": t_cond,
            "highC": today.get("high_c"),
            "lowC": today.get("low_c"),
            "precipChance": today.get("precipitation_chance", 0),
            "sunrise": today.get("sunrise"),
            "sunset": today.get("sunset"),
        },
        "days": out_days,
        "air": {
            "station": (air.get("station") or {}).get("name", ""),
            "observed": air.get("observed_at", ""),
            "pm10": {"value": pm10.get("value"), "grade": pm10.get("grade_1h") or ""},
            "pm25": {"value": pm25.get("value"), "grade": pm25.get("grade_1h") or ""},
        },
        "attribution": d.get("attribution", ""),
        "airAttribution": air.get("attribution", ""),
    }
    log(f"· 날씨 갱신: {n_cond} {result['now']['tempC']}° / 최고 {result['today']['highC']}°")
    return result


def place_name(place: str) -> str:
    if "해남" in place or place.strip().startswith("34.5"):
        return "전남 해남군 북평면"
    return place


# --------------------------------------------------------------------------
# 캘린더
# --------------------------------------------------------------------------

def fetch_schedule(keep_notes: dict) -> list[dict] | None:
    cmd = [
        "gog", "--readonly", "calendar", "events", "--all", "--days", "14",
        "--all-pages", "--results-only", "--select", "id,summary,start,end,location",
    ]
    ok, out = run(cmd, timeout=180)
    if not ok:
        log(f"! gog calendar 실패: {out.strip()[:200]}")
        return None
    raw = extract_json(out)
    if not raw or not raw.get("ok"):
        log("! gog calendar 응답 형식이 예상과 다릅니다.")
        return None
    events = raw.get("data", {}).get("result") or []

    rows = []
    for ev in events:
        start = ev.get("start") or {}
        end = ev.get("end") or {}
        all_day = "date" in start
        date = (start.get("date") or start.get("dateTime") or "")[:10]
        if not date:
            continue
        summary = ev.get("summary") or ""
        ev_id = ev.get("id") or ""
        if ev_id.startswith("moonphase") or "달" in summary:
            kind = "moon"
        elif all_day:
            kind = "holiday"
        elif "멘토링" in summary:
            kind = "mentoring"
        else:
            kind = "event"
        rows.append({
            "id": ev_id,
            "date": date,
            "time": "" if all_day else (start.get("dateTime") or "")[11:16],
            "endTime": "" if all_day else (end.get("dateTime") or "")[11:16],
            "allDay": all_day,
            "title": summary,
            "location": ev.get("location") or "",
            "kind": kind,
            "note": keep_notes.get(ev_id, ""),
        })

    rows.sort(key=lambda r: (r["date"], r["time"]))
    log(f"· 일정 갱신: {len(rows)}건")
    return rows


# --------------------------------------------------------------------------
# 600평 시트
# --------------------------------------------------------------------------

def newest_xlsx(explicit: str | None) -> str | None:
    if explicit:
        return explicit if os.path.exists(explicit) else None
    here = Path.cwd()
    patterns = [
        str(ROOT.parent / "downloads" / "600pyeong-*.xlsx"),
        str(here / "downloads" / "600pyeong-*.xlsx"),
        "/workspace/downloads/600pyeong-*.xlsx",
    ]
    files: list[str] = []
    for pat in patterns:
        files.extend(glob.glob(pat))
    files = [f for f in files if os.path.isfile(f)]
    if not files:
        return None
    return max(files, key=os.path.getmtime)


def fmt_cell(value) -> str:
    if value is None:
        return ""
    if isinstance(value, dt.datetime):
        return value.strftime("%Y-%m-%d")
    if isinstance(value, dt.date):
        return value.strftime("%Y-%m-%d")
    return str(value).strip()


def fetch_farm(xlsx: str | None, old_farm: dict) -> dict | None:
    if not xlsx:
        log("- 600평 xlsx를 찾지 못해 농장 데이터는 이전 값을 유지합니다.")
        return None
    try:
        import openpyxl  # noqa: PLC0415
    except ImportError:
        log("! openpyxl이 없어 농장 데이터는 이전 값을 유지합니다.")
        return None

    try:
        wb = openpyxl.load_workbook(xlsx, data_only=True)
    except Exception as exc:  # noqa: BLE001
        log(f"! xlsx 열기 실패: {exc}")
        return None

    farm = json.loads(json.dumps(old_farm)) if old_farm else {}

    # --- 작물현황 ---
    if "하우스·작물현황" in wb.sheetnames:
        ws = wb["하우스·작물현황"]
        crops = []
        for row in ws.iter_rows(min_row=6, max_row=ws.max_row, values_only=True):
            num = row[0]
            name = fmt_cell(row[1])
            if not isinstance(num, int) or not name:
                continue
            note_full = fmt_cell(row[8])
            note = note_full.split("\n")[0][:160]
            crops.append({
                "name": name,
                "variety": fmt_cell(row[2]),
                "scale": fmt_cell(row[3]),
                "status": fmt_cell(row[4]),
                "planted": fmt_cell(row[5]),
                "note": note,
            })
        if crops:
            farm.setdefault("house", {})["crops"] = crops
            counts = {"재배 중": 0, "수확 완료": 0, "준비 중": 0}
            for c in crops:
                s = c["status"]
                if s in counts:
                    counts[s] += 1
            farm["house"]["summary"] = {
                "registered": len(crops),
                "growing": counts["재배 중"],
                "harvested": counts["수확 완료"],
                "preparing": counts["준비 중"],
            }
            log(f"· 작물현황 갱신: {len(crops)}종 (재배 중 {counts['재배 중']})")

    # --- 작업일지 (최근 5건) ---
    if "작업·관리일지" in wb.sheetnames:
        ws = wb["작업·관리일지"]
        logs = []
        for row in ws.iter_rows(min_row=6, max_row=ws.max_row, values_only=True):
            date = fmt_cell(row[0])
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", date):
                continue
            content = fmt_cell(row[4])[:180]
            crop = re.sub(r"\s*\(.*\)\s*$", "", fmt_cell(row[2])) or fmt_cell(row[2])
            logs.append({
                "date": date,
                "weather": fmt_cell(row[1]),
                "crop": crop,
                "kind": fmt_cell(row[3]),
                "content": content[:260],
                "labor": fmt_cell(row[6]),
            })
        if logs:
            logs.sort(key=lambda r: r["date"])
            farm["logs"] = list(reversed(logs[-5:]))
            log(f"· 작업일지 갱신: 전체 {len(logs)}건 중 최근 5건")

    # --- 겨울 감자 진행률 ---
    potato = farm.get("potato") or {}
    rows_total = potato.get("rowsTotal", 16)
    cell_rows = potato.get("cellRows", 4)
    # 완료를 명시한 기록만 센다 ("4칸(16줄) 계획" 같은 계획 문구는 제외)
    blob = " ".join(l.get("content", "") for l in farm.get("logs", []) if "감자" in l.get("crop", ""))
    found_rows = 0
    cell_done = 0
    for m in re.finditer(r"(\d+)\s*칸\s*\(\s*(\d+)\s*(?:줄|이랑)\s*\)\s*완료", blob):
        cell_done = max(cell_done, int(m.group(1)))
        found_rows = max(found_rows, int(m.group(2)))
    for m in re.finditer(r"중\s*(\d+)\s*줄(?:\([^)]*\))?\s*(?:진행|완료)", blob):
        found_rows = max(found_rows, int(m.group(1)))
    for m in re.finditer(r"(\d+)\s*줄\s*\)?\s*완료", blob):
        found_rows = max(found_rows, int(m.group(1)))
    if 0 < found_rows <= rows_total:
        potato["rowsTotal"] = rows_total
        potato["cellRows"] = cell_rows
        potato["rowsDone"] = found_rows
        potato["cellsTotal"] = potato.get("cellsTotal", 4)
        cells_done = max(cell_done, found_rows // cell_rows)
        potato["cellsDone"] = cells_done
        left = rows_total - found_rows
        if left > 0:
            potato["note"] = (
                f"{potato['cellsTotal']}칸({rows_total}줄) 중 {cells_done}칸({found_rows}줄) 완료 — "
                f"{left}줄이 남았습니다."
            )
        else:
            potato["note"] = f"{rows_total}줄 모두 완료했습니다."
        farm["potato"] = potato
        log(f"· 겨울 감자: {found_rows}/{rows_total}줄")
    elif potato:
        farm["potato"] = potato
        log("- 겨울 감자 진척도를 시트에서 읽지 못해 이전 값을 유지합니다.")

    return farm or None


# --------------------------------------------------------------------------
# main
# --------------------------------------------------------------------------

def main() -> int:
    ap = argparse.ArgumentParser(description="컨트롤 타워 data.json 갱신")
    ap.add_argument("--place", default="34.5683, 126.6075", help="날씨 좌표")
    ap.add_argument("--xlsx", default=None, help="600평 시트 경로 (기본: 최신 파일)")
    ap.add_argument("--dry-run", action="store_true", help="파일을 쓰지 않고 결과만 출력")
    args = ap.parse_args()

    old = load_old()
    data = json.loads(json.dumps(old)) if old else {}

    data.setdefault("site", {
        "title": "AI 에이전트 파트너스 | 박용문 컨트롤 타워",
        "owner": "박용문",
        "farm": "바른해농장 · 서홍애플망고",
        "place": "전남 해남군 북평면",
    })
    data.setdefault("reminders", [])
    data.setdefault("links", [])
    data.setdefault("schedule", [])

    # 0) 2027년 핵심 목표 — 지워졌거나 비어 있으면 고정값으로 되살린다
    goal = data.get("goal2027")
    if not isinstance(goal, dict) or not goal.get("products") or not goal.get("steps"):
        data["goal2027"] = json.loads(json.dumps(GOAL_2027))
        log("· 2027년 핵심 목표 블록을 (다시) 채웠습니다.")

    # 0-2) 고정 바로가기(시설재배력 등) — 빠졌거나 내용이 다르면 맞춘다
    ensure_fixed_links(data)

    # 0-3) 농사 캘린더 — 별도 farm-calendar.json을 읽어 그대로 넣는다
    farmcal = load_farm_calendar()
    if farmcal:
        data["farmCalendar"] = farmcal

    # 1) 날씨
    w = fetch_weather(args.place)
    if w:
        data["weather"] = w

    # 2) 일정 (기존 note는 id 기준으로 유지)
    keep_notes = {e.get("id"): e.get("note", "") for e in (old.get("schedule") or []) if e.get("id")}
    sched = fetch_schedule(keep_notes)
    if sched is not None:
        data["schedule"] = sched

    # 3) 농장
    xlsx = newest_xlsx(args.xlsx)
    if xlsx:
        log(f"· 시트: {xlsx}")
    farm = fetch_farm(xlsx, old.get("farm") or {})
    if farm:
        data["farm"] = farm

    # 4) 갱신 시각
    now = dt.datetime.now().astimezone()
    data["updatedAt"] = now.isoformat(timespec="seconds")
    data["updatedBy"] = "자비스 자동 갱신"

    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"

    if args.dry_run:
        log("— 미리보기 (파일을 쓰지 않았습니다) —")
        fc_years = (data.get("farmCalendar") or {}).get("years") or {}
        fc_txt = ", ".join(f"{y}년 {len((v or {}).get('items') or [])}개" for y, v in fc_years.items()) or "없음"
        log(f"updatedAt={data['updatedAt']} 일정={len(data.get('schedule', []))}건 "
            f"작물={len((data.get('farm', {}).get('house', {}) or {}).get('crops', []))}종 "
            f"농사캘린더={fc_txt}")
        return 0

    try:
        json.loads(text)
    except json.JSONDecodeError as exc:
        log(f"! 결과 JSON이 올바르지 않아 저장하지 않습니다: {exc}")
        return 1

    if DATA_PATH.exists():
        shutil.copy2(DATA_PATH, DATA_PATH.with_suffix(".json.bak"))
    DATA_PATH.write_text(text, encoding="utf-8")
    log(f"✔ data.json 갱신 완료 ({DATA_PATH})")
    log("  다음: git add data.json && git commit -m 'chore: data.json 갱신' && git push")
    return 0


if __name__ == "__main__":
    sys.exit(main())
