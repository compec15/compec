# AI 에이전트 파트너스 | 박용문 컨트롤 타워

박용문 사장님(바른해농장 · 서홍애플망고)의 개인 웹 대시보드입니다.
정적 페이지라 서버 없이 GitHub Pages에서 바로 열리고, 내용은 같은 폴더의 `data.json` 하나로 관리합니다.

- 주소: <https://compec15.github.io/compec/> (GitHub Pages 활성화 후)
- 저장소: <https://github.com/compec15/compec>
- 저장소 이름을 `control-tower`로 바꾸면 주소도 `https://compec15.github.io/control-tower/`로 따라 바뀝니다(예전 주소는 자동 리디렉션).

## 발표용 농장 소개서 (`farm.html`)

방문객·거래처에게 TV·모니터(HDMI)로 보여 주는 16:9 슬라이드 8장 소개서입니다. (카페24 자사몰 상단 메뉴 `농장 소개서`에서도 열립니다)

- 주소: <https://compec15.github.io/compec/farm.html>
- 조작: `←` `→` `Space` 이동 · `F` 전체화면 · `O` 목차 · 하단 진행바·점 클릭 · 모바일 스와이프
- 슬라이드: 표지 → 농장 한눈에 보기 → 맛있는 이유 → 사계절 재배력 → 2026년 선물 포장·가격 → 2027년 가공품 → 온라인 채널(QR 7종) → 오시는 길·감사합니다
- 사진·QR 에셋: `assets/farm/` (사진은 `webp` 우선 + `jpg` 대체, 목차 썸네일 `thumb-*.jpg`)
- 공개 페이지이므로 매출·비용·개인 전화번호·가족 페이지 링크는 넣지 않습니다.
- 해시로 장을 바로 열 수 있습니다: `farm.html#5` (5장), 모바일 레이아웃 강제는 `farm.html?mobile=1`

## 화면 구성

| 뷰 | 내용 |
| --- | --- |
| 홈 | 오늘의 핵심 브리핑, 해남 북평면 날씨(7일·미세먼지), 다가오는 일정 TOP 3, 겨울 감자 진행률, 빠른 바로가기 + 🎯 2027년 핵심 목표 카드 |
| 캘린더 · 알림 | 구글 캘린더에서 가져온 향후 14일 일정 + 등록해 둔 알림(디데이) |
| 농사 캘린더 | 1~12월 연간 재배력(`#farmcal`) — 연도 전환(2026 ↔ 2027), 연간 타임라인 / 월별 카드 보기, 상태 배지(계속 · 신규 · 확대 · 축소 · 시험 · 검토 · 종료)와 상태별 요약 카운트, 단계 범례. 800평 망고 · 600평 하우스 · 노지를 통틀어 하나의 타임라인으로 보여 줍니다 |
| 농장 · 하우스 | 🎯 2027년 핵심 목표 카드, 800평 애플망고 개요, 600평 비가림 하우스 작물 현황, 최근 작업일지 5건 |
| 시트 · 채널 | 문서(상품화 기획서), 구글 시트 4종(과수경영기록장 · 비가림 하우스 영농관리장 · 개인 가계부 · 서홍애플망고 시설재배력), 네이버 블로그, 카페24 자사몰, 스마트스토어 바로가기 |

- **PC(768px 이상)**: 왼쪽 고정 사이드바 + 넓은 본문
- **스마트폰(768px 미만)**: 상단 로고·제목 + 한 줄 탭 메뉴
- 로고나 제목을 누르면 언제든 홈으로 돌아옵니다. PIN 잠금은 없습니다(사용자 지시).

## 파일

```
control-tower/
├── index.html          화면 뼈대 (뷰 5개)
├── css/style.css       스타일·반응형
├── js/app.js           data.json을 읽어 렌더링
├── data.json           ← 매일 바뀌는 데이터는 모두 여기
├── farm-calendar.json  ← 농사 캘린더 원본 (연도별 작목·월별 일정, 손으로 편집)
└── tools/
    ├── update-data.py  데이터 자동 갱신 (날씨·캘린더·600평 시트)
    └── deploy.sh       저장소 push + GitHub Pages 활성화
```

## data.json 구조

```jsonc
{
  "site":      { "title", "owner", "farm", "place" },
  "updatedAt": "2026-12-11T20:55:00+09:00",   // 화면의 '마지막 업데이트'
  "weather": {
    "place": "전남 해남군 북평면",
    "now":   { "observed", "code", "condition", "tempC", "feelsC", "humidity", "windKmh", "windDir" },
    "today": { "date", "code", "condition", "highC", "lowC", "precipChance", "sunrise", "sunset" },
    "days":  [ { "date", "code", "condition", "highC", "lowC", "precipChance" } ],   // 최대 7일
    "air":   { "station", "observed", "pm10": {value, grade}, "pm25": {value, grade} },
    "attribution": "...", "airAttribution": "..."      // 출처 표기 (지우지 마세요)
  },
  "schedule": [
    { "id", "date": "2026-12-16", "time": "13:00", "endTime": "15:00",
      "allDay": false, "title", "location", "kind", "note" }
  ],
  "reminders": [
    { "date": "2026-12-18", "time": "18:00", "title", "type": "deadline|reminder", "note" }
  ],
  "farm": {
    "mango": { "brand", "area", "structure", "varieties", "planted", "harvest", "winter", "note" },
    "house": {
      "area", "structure", "soil",
      "summary": { "registered", "growing", "harvested", "preparing" },
      "crops": [ { "name", "variety", "scale", "status", "planted", "note" } ]
    },
    "potato": { "cellsTotal", "cellsDone", "cellRows", "rowsTotal", "rowsDone", "note", "window", "seed" },
    "logs": [ { "date", "weather", "crop", "kind", "content", "labor" } ]   // 최신순 5건
  },
  "links": [ { "group", "items": [ { "label", "desc", "url", "icon", "tone" } ] } ],
  "goal2027": {
    "label": "2027년 핵심 목표", "title": "망고청 · 망고 젤리 스틱 상품화",
    "summary", "stage", "docUrl", "docLabel", "note",
    "products": [ { "name", "tone", "facts": [], "spec" } ],
    "done":     [ { "date", "text" } ],
    "steps":    [ { "label", "status": "next|doing|todo" } ]
  },
  "farmCalendar": {                      // farm-calendar.json을 그대로 옮겨 담은 값
    "defaultYear": "2027", "yearOrder": ["2026", "2027"],
    "stageLegend": [ { "id": "prep|plant|grow|harvest|rest|admin", "label", "desc" } ],
    "statuses": ["계속", "신규", "확대", "축소", "시험", "검토", "종료"],
    "years": {
      "2027": {
        "label", "tag", "note",
        "items": [
          { "id", "crop", "place", "status", "note",
            "months": [ { "from": 1, "to": 2, "stage": "grow", "short": "막대 문구", "label": "상세 문구" } ] }
        ]
      }
    }
  }
}
```

- `weather.code` 값: `clear` `mostly-clear` `partly-cloudy` `mostly-cloudy` `cloudy` `drizzle` `rain` `snow` `fog`
- `schedule.kind` 값: `mentoring` `event` `holiday` `moon` (`moon`은 달의 위상 → 캘린더 하단 참고 줄로만 표시)
- `icon` 값: `sheet` `doc` `shop` `blog`
- `tone` 값: `mango` `mint` `sky`
- `status` 값: `재배 중` `수확 완료` `준비 중` `휴경`

### 손으로 고칠 때

- 알림 추가: `reminders` 배열에 `{date, time, title, type, note}` 한 줄 추가
- 링크 추가: `links[].items`에 카드 한 줄 추가. 단, `서홍애플망고 시설재배력 (800평)` 카드는 `update-data.py`의 `FIXED_LINKS`에 들어 있어 자동 갱신 때 빠지거나 되살아나므로, 주소·문구를 바꾸려면 `tools/update-data.py`의 `FIXED_LINKS`도 같이 고쳐 주세요.
- 일정 메모: `schedule[]`의 해당 `id` 항목 `note` 수정 (자동 갱신 때 `id` 기준으로 유지됩니다)
- 2027년 목표 진행 상황: `data.json`의 `goal2027.steps[].status`를 `todo` → `doing` → `done`으로 바꾸면 카드에 바로 반영됩니다. 단, `goal2027` 블록이 통째로 비면 `update-data.py`가 `GOAL_2027` 기본값으로 되살리므로 내용은 `tools/update-data.py`의 `GOAL_2027`도 같이 고쳐 주세요.
- 농사 캘린더(연도별 작목·일정): **`farm-calendar.json`만 고치면** 됩니다. 매일 갱신(`update-data.py`) 때 이 파일을 그대로 읽어 `data.json["farmCalendar"]`에 넣습니다. 해를 넘길 때는 `years`에 `"2028"` 블록을 추가하고 `yearOrder`에 넣으면 연도 버튼이 하나 늘어납니다. `stage` 값은 `prep` `plant` `grow` `harvest` `rest` `admin`, `status` 값은 `계속` `신규` `확대` `축소` `시험` `검토` `종료` 중 하나를 씁니다. 파일이 없거나 형식이 어긋나면 갱신은 이전 `farmCalendar` 값을 그대로 둡니다.

## 매일 자동 갱신

```bash
python3 tools/update-data.py --dry-run   # 미리보기
python3 tools/update-data.py             # data.json 갱신
git add data.json && git commit -m "chore: data.json 갱신" && git push
```

- `update-data.py`는 `weather`(해남 북평면 좌표), `gog --readonly calendar events --days 14`,
  가장 최근 `downloads/600pyeong-*.xlsx`를 읽어 `data.json`만 다시 씁니다.
- 값을 못 가져온 항목은 이전 값을 그대로 둡니다. 쓰기 전에 `data.json.bak`을 남기고,
  결과가 올바른 JSON이 아니면 저장하지 않습니다.
- 시트 경로를 직접 지정하려면 `--xlsx ../../downloads/600pyeong-YYYYMMDD-after.xlsx`.

## 배포

```bash
bash tools/deploy.sh
```

스크립트가 `main` push → GitHub Pages 활성화(`source: main / root`) → `https://compec15.github.io/compec/` 200 확인까지 합니다.
Pages 활성화는 GitHub 앱 권한이 아니라 **저장소 Settings → Pages**에서 한 번 켜야 합니다(아래 참고).
Pages 반영은 보통 30~60초 걸립니다.

## 개인정보

- 모든 페이지에 `<meta name="robots" content="noindex, nofollow">` — 검색엔진에 노출하지 않습니다.
- 공개 페이지·공개 저장소이므로 **계좌번호·카드정보·인증서·개인 가계부 상세 금액은 넣지 않습니다.**
  시트 링크는 로그인한 본인 계정에서만 열립니다.
- 농장 매출·경영비 같은 사업 금액도 이 화면에는 넣지 않고 시트에서 확인하도록 두었습니다.
- PIN 잠금은 걸지 않았습니다(사용자 지시). 나중에 필요하면 정적 페이지 한정으로 간단한 잠금을 추가할 수 있습니다.

## Pages 켜기 (한 번만)

저장소 → **Settings → Pages** → Source: `Deploy from a branch` → Branch: `main` / `/ (root)` → **Save**.
1~2분 뒤 위 주소가 열립니다. 이후에는 `data.json`을 push할 때마다 자동으로 다시 배포됩니다.

## 날씨 출처

표시되는 날씨는 Apple Weather(WeatherKit)이고, 대기질은 AirKorea(한국환경공단)입니다.
화면 하단 출처 표기는 서비스 조건이므로 지우지 마세요.
