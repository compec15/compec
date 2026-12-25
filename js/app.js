/* ==========================================================================
   AI 에이전트 파트너스 | 박용문 컨트롤 타워
   data.json 하나만 갱신하면 화면 전체가 바뀝니다.
   ========================================================================== */
(function () {
  'use strict';

  var VIEWS = ['home', 'calendar', 'farmcal', 'farm', 'links'];
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  var DATA = null;
  var BASE = null; // 기준일(자정)

  /* ---------------- 유틸 ---------------- */

  function $(sel, root) { return (root || document).querySelector(sel); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3]);
  }

  function midnight(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function daysUntil(dateStr) {
    var t = parseDate(dateStr);
    if (!t || !BASE) return null;
    return Math.round((t - BASE) / 86400000);
  }

  function ddayText(n) {
    if (n == null) return '';
    if (n === 0) return '오늘';
    if (n === 1) return '내일';
    if (n < 0) return 'D+' + Math.abs(n);
    return 'D-' + n;
  }

  function ddayClass(n) {
    if (n === 0) return 'dday is-today';
    if (n != null && n <= 3) return 'dday is-soon';
    return 'dday';
  }

  function dateLabel(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return dateStr || '';
    return (d.getMonth() + 1) + '/' + d.getDate() + '(' + WEEK[d.getDay()] + ')';
  }

  function fullDateLabel(s) {
    var d = parseDate(s);
    if (!d) return '';
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WEEK[d.getDay()] + '요일';
  }

  function stampLabel(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso || '—';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' (' + WEEK[d.getDay()] + ') ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ---------------- 아이콘 ---------------- */

  var ICONS = {
    weather: '<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5"/>',
    calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3.5v4M16 3.5v4"/>',
    alert: '<path d="M12 3.6 21 19.4H3z"/><path d="M12 9.6v4.2M12 16.6v.5"/>',
    leaf: '<path d="M20 4c0 9-5.5 15-16 16 0-10 5.5-15.5 16-16z"/><path d="M4.5 19.5C8 15 11.5 12.5 15.5 10.5"/>',
    check: '<path d="M4.5 12.6 9.6 17.6 19.5 6.6"/>',
    drop: '<path d="M12 3.6c3.6 4.2 6 7 6 9.8a6 6 0 0 1-12 0c0-2.8 2.4-5.6 6-9.8z"/>',
    sheet: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M4 9h16M4 14.5h16M10 3.5v17"/>',
    doc: '<path d="M4.5 19.5V6.5a2 2 0 0 1 2-2h6.5l5 5v10a2 2 0 0 1-2 2h-9.5a2 2 0 0 1-2-2z"/><path d="M13 4.5v5h5"/>',
    shop: '<path d="M4 8.5h16l-1 11.5H5z"/><path d="M8.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5"/>',
    arrow: '<path d="M7 17 17 7M9 7h8v8"/>',
    pin: '<path d="M12 21s6.5-5.3 6.5-10.5A6.5 6.5 0 0 0 5.5 10.5C5.5 15.7 12 21 12 21z"/><circle cx="12" cy="10.4" r="2.4"/>',
    target: '<circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2.5"/>'
  };

  function ico(name, size) {
    var s = size || 18;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || '') + '</svg>';
  }

  function weatherIco(code, size) {
    var s = size || 24;
    var open = '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" ' +
      'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    var sun = '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>';
    var cloud = '<path d="M7 18.5h10.2a3.3 3.3 0 0 0 .2-6.6 5.2 5.2 0 0 0-10-1.2A3.8 3.8 0 0 0 7 18.5z"/>';
    var body;
    switch (code) {
      case 'clear': body = sun; break;
      case 'mostly-clear': body = sun; break;
      case 'partly-cloudy': body = '<circle cx="9" cy="9" r="3"/><path d="M9 3.2v1.4M3.2 9h1.4M4.8 4.8l1 1M13.2 4.8l-1 1"/>' + cloud; break;
      case 'drizzle':
      case 'rain': body = cloud + '<path d="M9 20.4l-.7 1.4M12.6 20.4l-.7 1.4M16.2 20.4l-.7 1.4"/>'; break;
      case 'snow': body = cloud + '<path d="M9 20.3v.6M12.5 20.3v.6M16 20.3v.6"/>'; break;
      case 'fog': body = '<path d="M6 10h12M4 14h16M7 18h10"/>'; break;
      default: body = cloud;
    }
    return open + body + '</svg>';
  }

  /* ---------------- 브리핑 생성 ---------------- */

  function buildBriefing(data) {
    var items = [];
    var w = data.weather || {};
    var today = w.today || {};
    var nowW = w.now || {};

    if (today.date) {
      var windMs = nowW.windKmh ? (nowW.windKmh / 3.6).toFixed(1) : null;
      items.push({
        tone: 'sky',
        icon: 'weather',
        title: '오늘 ' + (today.condition || '') + ' ' + (today.highC != null ? '최고 ' + today.highC + '°' : '') +
          (today.lowC != null ? ' / 최저 ' + today.lowC + '°' : '') +
          ', 강수 ' + (today.precipChance || 0) + '%',
        desc: '지금 ' + (nowW.tempC != null ? nowW.tempC + '°' : '-') +
          (nowW.feelsC != null ? ' (체감 ' + nowW.feelsC + '°)' : '') +
          (windMs ? ' · ' + (nowW.windDir || '') + ' 초속 ' + windMs + 'm' : '') +
          (nowW.humidity != null ? ' · 습도 ' + nowW.humidity + '%' : '')
      });
    }

    var rainy = (data.weather && data.weather.days ? data.weather.days : []).filter(function (d) {
      return d.precipChance >= 60 && (daysUntil(d.date) || 0) > 0;
    })[0];
    if (rainy) {
      items.push({
        tone: 'sky',
        icon: 'drop',
        title: dateLabel(rainy.date) + ' ' + rainy.condition + ' 예보 · 강수 ' + rainy.precipChance + '%',
        desc: '비가 여러 날 이어집니다. 하우스 관수와 야외 작업 순서를 미리 조정해 두세요.'
      });
    }

    // 가장 가까운 일정
    var evs = (data.schedule || []).filter(function (e) { return e.kind !== 'moon'; }).filter(function (e) {
      var n = daysUntil(e.date); return n != null && n >= 0;
    }).sort(function (a, b) { return (daysUntil(a.date) - daysUntil(b.date)); });
    if (evs.length) {
      var e = evs[0];
      var n = daysUntil(e.date);
      items.push({
        tone: 'mint',
        icon: 'calendar',
        title: (n === 0 ? '오늘' : ddayText(n)) + ' · ' + (e.time || '종일') + ' ' + e.title,
        desc: [e.location, e.note].filter(Boolean).join(' · ')
      });
    }

    // 임박한 마감
    var dl = (data.reminders || []).filter(function (r) { return r.type === 'deadline'; })
      .filter(function (r) { var n = daysUntil(r.date); return n != null && n >= 0; })
      .sort(function (a, b) { return daysUntil(a.date) - daysUntil(b.date); })[0];
    if (dl) {
      var dn = daysUntil(dl.date);
      items.push({
        tone: 'rose',
        icon: 'alert',
        title: dl.title + ' · ' + dateLabel(dl.date) + ' ' + (dl.time || '') + (dn === 0 ? ' (오늘 마감)' : ' (D-' + dn + ')'),
        desc: dl.note || ''
      });
    }

    // 감자 진행률
    var p = (data.farm || {}).potato;
    if (p) {
      var pct = Math.round((p.rowsDone / p.rowsTotal) * 100);
      items.push({
        tone: 'earth',
        icon: 'leaf',
        title: '겨울 감자 이랑 ' + p.rowsDone + '/' + p.rowsTotal + '줄 완료 (' + pct + '%)',
        desc: p.note || ''
      });
    }

    // 최근 작업
    var log = ((data.farm || {}).logs || [])[0];
    if (log) {
      items.push({
        tone: 'mango',
        icon: 'check',
        title: '최근 작업 · ' + dateLabel(log.date) + ' ' + log.crop + ' — ' + log.content,
        desc: [log.kind, log.labor].filter(Boolean).join(' · ')
      });
    }

    // 2027년 핵심 목표
    var g = data.goal2027;
    if (g && g.title) {
      var nextStep = (g.steps || []).filter(function (s) { return s.status === 'next'; })[0];
      items.push({
        tone: 'mango',
        icon: 'target',
        title: '2027년 목표 · ' + g.title + (g.stage ? ' (' + g.stage + ')' : ''),
        desc: nextStep ? '다음 단계 · ' + nextStep.label : (g.summary || '')
      });
    }

    return items;
  }

  /* ---------------- 렌더: 공통 ---------------- */

  function renderHeader() {
    var st = stampLabel(DATA.updatedAt);
    $('#updated-side').textContent = st;
    $('#hero-date').textContent = fullDateLabel(DATA.updatedAt) + ' · ' + (DATA.site.place || '');
  }

  function renderHeroChips() {
    var w = DATA.weather || {};
    var nowW = w.now || {};
    var chips = [];

    if (nowW.tempC != null) {
      chips.push('<span class="chip is-sky">' + weatherIco(nowW.code, 15) + ' <b>' + nowW.tempC + '°</b> ' + esc(nowW.condition || '') + '</span>');
    }
    var p = (DATA.farm || {}).potato;
    if (p) {
      var pct = Math.round((p.rowsDone / p.rowsTotal) * 100);
      chips.push('<span class="chip is-mango">감자 이랑 <b>' + p.rowsDone + '/' + p.rowsTotal + '</b> · ' + pct + '%</span>');
    }
    var dl = (DATA.reminders || []).filter(function (r) { return r.type === 'deadline'; })[0];
    if (dl) {
      var n = daysUntil(dl.date);
      chips.push('<span class="chip">성과조사 마감 <b>' + (n === 0 ? '오늘' : n > 0 ? 'D-' + n : '지남') + '</b></span>');
    }
    var nextEv = (DATA.schedule || []).filter(function (e) { return e.kind !== 'moon'; })[0];
    if (nextEv) {
      chips.push('<span class="chip is-mint">다음 일정 <b>' + dateLabel(nextEv.date) + '</b></span>');
    }
    $('#hero-chips').innerHTML = chips.join('');

    var sub = [];
    if (nextEv) sub.push('가장 가까운 일정은 ' + dateLabel(nextEv.date) + ' ' + (nextEv.time || '') + ' ' + nextEv.title + '입니다.');
    sub.push('마지막 업데이트 ' + stampLabel(DATA.updatedAt));
    $('#hero-sub').textContent = sub.join(' ');
  }

  /* ---------------- 렌더: 홈 ---------------- */

  function renderBriefing() {
    var items = buildBriefing(DATA);
    $('#brief-list').innerHTML = items.length ? items.map(function (it) {
      return '<li class="brief-item tone-' + it.tone + '">' +
        '<span class="brief-icon">' + ico(it.icon, 14) + '</span>' +
        '<div class="brief-body">' +
        '<p class="brief-title">' + esc(it.title) + '</p>' +
        (it.desc ? '<p class="brief-desc">' + esc(it.desc) + '</p>' : '') +
        '</div></li>';
    }).join('') : '<li class="empty">브리핑할 항목이 없습니다.</li>';
  }

  function renderWeather() {
    var w = DATA.weather || {};
    var nowW = w.now || {};
    var today = w.today || {};
    var windMs = nowW.windKmh ? (nowW.windKmh / 3.6).toFixed(1) + 'm/s' : '-';

    $('#weather-observed').textContent = nowW.observed ? '관측 ' + nowW.observed.slice(11, 16) : '';

    var meta = [];
    if (nowW.feelsC != null) meta.push('<span>체감 <b>' + nowW.feelsC + '°</b></span>');
    if (nowW.humidity != null) meta.push('<span>습도 <b>' + nowW.humidity + '%</b></span>');
    meta.push('<span>바람 <b>' + esc(nowW.windDir || '') + ' ' + windMs + '</b></span>');
    if (nowW.feelsC != null) meta.push('<span>자외선 <b>낮음</b></span>');

    $('#weather-now').innerHTML =
      '<div class="wn-main">' +
      '<span class="wn-icon">' + weatherIco(nowW.code, 54) + '</span>' +
      '<div><div class="wn-temp">' + (nowW.tempC != null ? nowW.tempC : '-') + '<sup>°C</sup></div>' +
      '<div class="wn-cond">' + esc(nowW.condition || '') + ' <em>· ' + esc(w.place || '') + '</em></div></div>' +
      '</div>' +
      '<div>' +
      '<div class="wn-meta">' + meta.join('') + '</div>' +
      '<div class="wn-hl" style="margin-top:8px">' +
      '<span>최고 <b>' + (today.highC != null ? today.highC + '°' : '-') + '</b></span>' +
      '<span class="sep">|</span>' +
      '<span>최저 <b>' + (today.lowC != null ? today.lowC + '°' : '-') + '</b></span>' +
      '<span class="sep">|</span>' +
      '<span>강수 <b>' + (today.precipChance || 0) + '%</b></span>' +
      '</div>' +
      (today.sunrise ? '<div class="wn-hl" style="margin-top:4px"><span>일출 ' + today.sunrise + ' · 일몰 ' + today.sunset + '</span></div>' : '') +
      '</div>';

    // 7일
    var days = w.days || [];
    $('#weather-days').innerHTML = days.map(function (d) {
      var dd = parseDate(d.date);
      var isToday = daysUntil(d.date) === 0;
      var dayName = dd ? WEEK[dd.getDay()] : '';
      return '<div class="wd' + (isToday ? ' is-today' : '') + '" title="' + esc(d.condition) + '">' +
        '<span class="wd-day">' + (isToday ? '오늘' : dayName) + '</span>' +
        '<span class="wd-icon">' + weatherIco(d.code, 22) + '</span>' +
        '<span class="wd-high">' + d.highC + '°</span>' +
        '<span class="wd-low">' + d.lowC + '°</span>' +
        '<span class="wd-rain">' + (d.precipChance >= 30 ? d.precipChance + '%' : '') + '</span>' +
        '</div>';
    }).join('');

    // 대기질
    var air = w.air || {};
    var airHtml = '';
    if (air.pm10) {
      airHtml += '<span class="air-chip"><b>미세먼지</b> ' + air.pm10.value + '㎍/㎥ <span class="grade ' + gradeClass(air.pm10.grade) + '">' + esc(air.pm10.grade) + '</span></span>';
    }
    if (air.pm25) {
      airHtml += '<span class="air-chip"><b>초미세먼지</b> ' + air.pm25.value + '㎍/㎥ <span class="grade ' + gradeClass(air.pm25.grade) + '">' + esc(air.pm25.grade) + '</span></span>';
    }
    if (air.station) airHtml += '<span class="air-chip">' + esc(air.station) + ' 측정소 · ' + (air.observed ? air.observed.slice(11, 16) : '') + '</span>';
    $('#weather-air').innerHTML = airHtml;

    // 출처
    var attr = mdLink(w.attribution) + (w.airAttribution ? ' · ' + mdLink(w.airAttribution) : '');
    $('#weather-attrib').innerHTML = attr;
  }

  function gradeClass(g) {
    if (!g) return 'grade-normal';
    if (g.indexOf('매우') === 0) return 'grade-verybad';
    if (g.indexOf('나쁨') >= 0) return 'grade-bad';
    if (g.indexOf('보통') >= 0) return 'grade-normal';
    if (g.indexOf('좋음') >= 0) return 'grade-good';
    return 'grade-normal';
  }

  function mdLink(s) {
    if (!s) return '';
    return String(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, url) {
      return '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    });
  }

  function renderHomeSchedule() {
    var items = [];
    (DATA.schedule || []).filter(function (e) { return e.kind !== 'moon'; }).forEach(function (e) {
      items.push({
        date: e.date,
        time: e.time || '',
        title: e.title,
        meta: (e.allDay ? '종일' : (e.time || '')) + (e.location ? ' · ' + e.location : '')
      });
    });
    (DATA.reminders || []).forEach(function (r) {
      items.push({
        date: r.date,
        time: r.time || '',
        title: r.title,
        meta: '알림 · ' + (r.time || '')
      });
    });

    items.sort(function (a, b) {
      var diff = (daysUntil(a.date) || 0) - (daysUntil(b.date) || 0);
      return diff !== 0 ? diff : String(a.time).localeCompare(String(b.time));
    });

    var rows = items.slice(0, 3).map(function (e) {
      var n = daysUntil(e.date);
      var d = parseDate(e.date);
      if (!d) return '';
      return '<li class="mini-item">' +
        '<span class="mini-date"><span class="m">' + (d.getMonth() + 1) + '월</span><span class="d">' + d.getDate() + '</span></span>' +
        '<span class="mini-body"><span class="mini-title">' + esc(e.title) + '</span>' +
        '<span class="mini-meta">' + esc(e.meta) + '</span></span>' +
        '<span class="' + ddayClass(n) + '">' + ddayText(n) + '</span>' +
        '</li>';
    });

    $('#home-schedule').innerHTML = rows.length ? rows.join('') : '<li class="empty">예정된 일정이 없습니다.</li>';
  }

  function renderPotato() {
    var p = (DATA.farm || {}).potato;
    if (!p) { $('#potato').innerHTML = '<p class="empty">감자 기록이 없습니다.</p>'; return; }
    var pct = Math.round((p.rowsDone / p.rowsTotal) * 100);

    var cells = '';
    for (var c = 0; c < p.cellsTotal; c++) {
      var filled = Math.max(0, Math.min(p.cellRows, p.rowsDone - c * p.cellRows));
      var partial = filled > 0 && filled < p.cellRows;
      cells += '<div class="cell-box' + (partial ? ' is-partial' : '') + '">' +
        '<div class="cell-label">' + (c + 1) + '칸' + (filled === p.cellRows ? ' ✓' : filled === 0 ? '' : ' · ' + filled + '/' + p.cellRows) + '</div>' +
        '<div class="cell-rows">';
      for (var r = 0; r < p.cellRows; r++) {
        cells += '<span class="cell-row' + (r < filled ? ' on' : '') + '"></span>';
      }
      cells += '</div></div>';
    }

    $('#potato').innerHTML =
      '<div class="potato-top"><span class="potato-num">' + p.rowsDone + '<span> / ' + p.rowsTotal + '줄</span></span>' +
      '<span class="potato-pct">' + pct + '%</span></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="cells">' + cells + '</div>' +
      '<p class="potato-note">' + esc(p.note || '') + '</p>' +
      '<div class="potato-facts">' +
      '<span class="fact">' + p.cellsDone + ' / ' + p.cellsTotal + '칸 완료</span>' +
      (p.window ? '<span class="fact">' + esc(p.window) + '</span>' : '') +
      (p.seed ? '<span class="fact">' + esc(p.seed) + '</span>' : '') +
      '</div>';
  }

  function renderQuickLinks() {
    var items = [];
    (DATA.links || []).forEach(function (g) { (g.items || []).forEach(function (i) { items.push(i); }); });
    $('#quick-links').innerHTML = items.slice(0, 4).map(function (i) {
      return '<a href="' + esc(i.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="q-ico">' + ico(i.icon || 'sheet', 17) + '</span>' +
        '<span class="q-text"><span class="q-name">' + esc(i.label) + '</span>' +
        '<span class="q-desc">' + esc(i.desc || '') + '</span></span></a>';
    }).join('');
  }

  /* ---------------- 렌더: 캘린더 ---------------- */

  function renderCalendar() {
    var all = DATA.schedule || [];
    var events = all.filter(function (e) { return e.kind !== 'moon'; });
    var moons = all.filter(function (e) { return e.kind === 'moon'; });

    $('#cal-count').textContent = '일정 ' + events.length + '건';

    // 날짜별 묶기
    var groups = {};
    events.forEach(function (e) {
      (groups[e.date] = groups[e.date] || []).push(e);
    });
    var dates = Object.keys(groups).sort();

    $('#cal-timeline').innerHTML = dates.length ? dates.map(function (date) {
      var n = daysUntil(date);
      var d = parseDate(date);
      var list = groups[date].sort(function (a, b) { return (a.time || '00:00').localeCompare(b.time || '00:00'); });
      return '<div class="tl-day">' +
        '<div class="tl-date' + (n === 0 ? ' is-today' : '') + '">' +
        '<span class="wd2">' + WEEK[d.getDay()] + '요일</span>' +
        '<span class="d2">' + d.getDate() + '</span>' +
        '<span class="m2">' + (d.getMonth() + 1) + '월</span>' +
        '</div><div class="tl-events">' +
        list.map(function (e) {
          return '<div class="tl-ev kind-' + esc(e.kind) + '">' +
            '<div class="ev-top">' +
            '<span class="ev-time">' + (e.allDay ? '종일' : (e.time || '') + (e.endTime ? '~' + e.endTime : '')) + '</span>' +
            '<span class="ev-title">' + esc(e.title) + '</span>' +
            '<span class="' + ddayClass(n) + '">' + ddayText(n) + '</span>' +
            '</div>' +
            (e.location ? '<div class="ev-meta"><span class="ev-place">' + ico('pin', 12) + ' ' + esc(e.location) + '</span></div>' : '') +
            (e.note ? '<div class="ev-meta">' + esc(e.note) + '</div>' : '') +
            '</div>';
        }).join('') +
        '</div></div>';
    }).join('') : '<p class="empty">향후 14일 안에 등록된 일정이 없습니다.</p>';

    // 달의 위상은 참고로만
    $('#cal-moon').innerHTML = moons.length ? moons.map(function (m) {
      return '<span class="fact">' + dateLabel(m.date) + ' ' + esc(m.title) + (m.time ? ' ' + m.time : '') + '</span>';
    }).join('') : '';

    // 알림
    var rems = (DATA.reminders || []).slice().sort(function (a, b) { return daysUntil(a.date) - daysUntil(b.date); });
    $('#reminder-list').innerHTML = rems.length ? rems.map(function (r) {
      var n = daysUntil(r.date);
      var d = parseDate(r.date);
      return '<li class="rem-item' + (r.type === 'deadline' ? ' is-deadline' : '') + '">' +
        '<span class="rem-title">' + esc(r.title) + '</span>' +
        '<span class="rem-date">' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + (r.time || '') + '</span>' +
        '<span class="rem-meta">' + ddayText(n) + (r.type === 'deadline' ? ' · 마감' : '') + '</span>' +
        (r.note ? '<span class="rem-note">' + esc(r.note) + '</span>' : '') +
        '</li>';
    }).join('') : '<li class="empty">등록된 알림이 없습니다.</li>';
  }

  /* ---------------- 렌더: 농사 캘린더 ---------------- */

  var FC = { year: null, mode: null };
  var FC_STAGE = {};
  var FC_STATUS_CLASS = {
    '계속': 'is-continue', '신규': 'is-new', '확대': 'is-expand', '축소': 'is-reduce',
    '시험': 'is-trial', '검토': 'is-review', '종료': 'is-end'
  };

  function fcData() {
    var fc = DATA && DATA.farmCalendar;
    return (fc && fc.years && typeof fc.years === 'object') ? fc : null;
  }

  function fcStatusClass(s) { return FC_STATUS_CLASS[s] || 'is-review'; }

  function fcBadge(s) {
    return '<span class="fc-badge ' + fcStatusClass(s) + '">' + esc(s) + '</span>';
  }

  function fcRange(a, b) { return a === b ? a + '월' : a + '~' + b + '월'; }

  function fcNowMonth() { return BASE ? (BASE.getMonth() + 1) : 0; }
  function fcNowYear() { return BASE ? String(BASE.getFullYear()) : ''; }

  function fcInitState(d) {
    var order = d.yearOrder || Object.keys(d.years);
    if (!FC.year || !d.years[FC.year]) {
      FC.year = d.years[d.defaultYear] ? String(d.defaultYear) : String(order[order.length - 1]);
    }
    if (!FC.mode) {
      var narrow = window.matchMedia ? window.matchMedia('(max-width: 767px)').matches : window.innerWidth < 768;
      FC.mode = narrow ? 'month' : 'year';
    }
  }

  function fcByMonth(list) {
    return (list || []).slice().sort(function (a, b) { return a.from - b.from; });
  }

  function fcYearHtml(d, items) {
    if (!items.length) return '<p class="empty">이 해에 등록된 작목이 없습니다.</p>';
    var nowY = fcNowYear(), nowM = fcNowMonth();
    var heads = '';
    for (var m = 1; m <= 12; m++) {
      heads += '<span class="fc-m' + (FC.year === nowY && m === nowM ? ' is-now' : '') + '">' + m + '월</span>';
    }

    var rows = items.map(function (it) {
      var months = fcByMonth(it.months);
      var cells = '';
      for (var c = 1; c <= 12; c++) cells += '<span class="fc-cell" style="grid-column:' + c + '"></span>';
      var bars = months.map(function (sg) {
        var span = Math.max(0, sg.to - sg.from + 1);
        return '<div class="fc-bar stage-' + esc(sg.stage) + '" style="grid-column:' + sg.from + ' / span ' + span + '" title="' +
          esc(fcRange(sg.from, sg.to) + ' · ' + sg.label) + '"><span>' + esc(sg.short || sg.label) + '</span></div>';
      }).join('');
      var detail = months.map(function (sg) {
        return '<span class="fc-dchip"><b>' + fcRange(sg.from, sg.to) + '</b>' + esc(sg.label) + '</span>';
      }).join('');
      return '<div class="fc-grow" role="row">' +
        '<div class="fc-glabel">' +
          '<span class="fc-crop">' + esc(it.crop) + '</span>' +
          '<span class="fc-sub">' + fcBadge(it.status) +
            (it.place ? '<span class="fc-place">' + esc(it.place) + '</span>' : '') + '</span>' +
        '</div>' +
        '<div class="fc-track" aria-hidden="true">' + cells + bars + '</div>' +
        '<div class="fc-gdetail">' + detail +
          (it.note ? '<p class="fc-gnote">' + esc(it.note) + '</p>' : '') +
        '</div>' +
      '</div>';
    }).join('');

    return '<div class="fc-gantt-scroll"><div class="fc-gantt" role="table" aria-label="' + esc(FC.year + '년 월별 작물 일정') + '">' +
      '<div class="fc-ghead" role="row"><div class="fc-glabel-head">작목 · 상태</div><div class="fc-months">' + heads + '</div></div>' +
      rows +
      '</div></div>';
  }

  function fcMonthHtml(items) {
    if (!items.length) return '<p class="empty">이 해에 등록된 작목이 없습니다.</p>';
    var nowY = fcNowYear(), nowM = fcNowMonth();
    var out = '<div class="fc-months-grid">';
    for (var m = 1; m <= 12; m++) {
      var rows = [];
      items.forEach(function (it) {
        (it.months || []).forEach(function (sg) {
          if (m >= sg.from && m <= sg.to) rows.push({ it: it, sg: sg });
        });
      });
      var isNow = (FC.year === nowY && m === nowM);
      out += '<section class="fc-month-card' + (isNow ? ' is-now' : '') + (rows.length ? '' : ' is-empty') + '">' +
        '<header class="fc-month-head"><span class="fc-month-num">' + m + '<small>월</small></span>' +
        '<span class="fc-month-count">' + (rows.length ? rows.length + '개 작목' : '일정 없음') + '</span></header>';
      if (rows.length) {
        out += '<ul class="fc-month-list">' + rows.map(function (r) {
          var sg = r.sg;
          return '<li class="fc-mrow stage-' + esc(sg.stage) + '">' +
            '<div class="fc-mrow-top"><span class="fc-mcrop">' + esc(r.it.crop) + '</span>' + fcBadge(r.it.status) + '</div>' +
            '<div class="fc-mrow-act"><span class="fc-stage stage-' + esc(sg.stage) + '"><i></i>' + esc(FC_STAGE[sg.stage] || sg.stage) + '</span>' +
              '<span>' + esc(sg.label) + '</span></div>' +
            '<div class="fc-mrow-sub">' + esc(r.it.place || '') + (sg.from !== sg.to ? ' · ' + fcRange(sg.from, sg.to) : '') + '</div>' +
            '</li>';
        }).join('') + '</ul>';
      } else {
        out += '<p class="fc-month-empty">이 달에 잡힌 일정이 없습니다</p>';
      }
      out += '</section>';
    }
    return out + '</div>';
  }

  function renderFarmCal() {
    var body = $('#fc-body');
    if (!body) return;
    var d = fcData();
    if (!d) {
      $('#fc-years').innerHTML = '';
      $('#fc-modes').innerHTML = '';
      $('#fc-stats').innerHTML = '';
      $('#fc-legend').innerHTML = '';
      $('#fc-count').textContent = '';
      $('#fc-title').textContent = '농사 캘린더';
      body.innerHTML = '<p class="empty">농사 캘린더 데이터가 아직 없습니다. farm-calendar.json을 추가한 뒤 갱신해 주세요.</p>';
      return;
    }
    fcInitState(d);

    var order = d.yearOrder || Object.keys(d.years);
    var yd = d.years[FC.year] || {};
    var items = yd.items || [];

    FC_STAGE = {};
    (d.stageLegend || []).forEach(function (sg) { FC_STAGE[sg.id] = sg.label; });

    var sub = $('#fc-sub');
    if (sub && d.subtitle) sub.textContent = d.subtitle + ' 해마다 이어 갈 작목과 새로 시작하거나 줄일 작목을 상태 배지로 점검합니다.';

    // 연도 전환
    $('#fc-years').innerHTML = order.map(function (y) {
      var ydata = d.years[y] || {};
      var on = (String(y) === FC.year);
      return '<button type="button" class="fc-year' + (on ? ' is-active' : '') + '" data-fc-year="' + esc(y) + '" role="tab" aria-selected="' + on + '">' +
        '<b>' + esc(y) + '년</b>' + (ydata.tag ? '<small>' + esc(ydata.tag) + '</small>' : '') + '</button>';
    }).join('');

    // 보기 방식 (연간 타임라인 / 월별 카드)
    $('#fc-modes').innerHTML = [['year', '연간 보기'], ['month', '월별 보기']].map(function (mm) {
      var on = (FC.mode === mm[0]);
      return '<button type="button" class="fc-mode' + (on ? ' is-active' : '') + '" data-fc-mode="' + mm[0] + '" aria-pressed="' + on + '">' + mm[1] + '</button>';
    }).join('');

    // 상태 요약 카운트
    var counts = {};
    items.forEach(function (it) { counts[it.status] = (counts[it.status] || 0) + 1; });
    var statuses = d.statuses || ['계속', '신규', '확대', '축소', '시험', '검토', '종료'];
    $('#fc-stats').innerHTML =
      '<div class="fc-stat fc-stat-total"><span class="k">등록 작목</span><span class="v">' + items.length + '<small>개</small></span></div>' +
      statuses.map(function (s) {
        var n = counts[s] || 0;
        return '<div class="fc-stat ' + fcStatusClass(s) + (n ? '' : ' is-zero') + '"><span class="k">' + esc(s) + '</span><span class="v">' + n + '<small>개</small></span></div>';
      }).join('');

    // 단계 범례
    $('#fc-legend').innerHTML = '<span class="fc-legend-title">단계</span>' + (d.stageLegend || []).map(function (sg) {
      return '<span class="fc-legend-item"><i class="fc-swatch stage-' + esc(sg.id) + '" title="' + esc(sg.desc || '') + '"></i>' + esc(sg.label) + '</span>';
    }).join('');

    $('#fc-title').textContent = FC.year + '년 농사 캘린더';
    $('#fc-count').textContent = (yd.tag ? yd.tag + ' · ' : '') + '작목 ' + items.length + '개';
    body.innerHTML = (yd.note ? '<p class="fc-yearnote">' + esc(yd.note) + '</p>' : '') +
      (FC.mode === 'month' ? fcMonthHtml(items) : fcYearHtml(d, items));
  }

  function bindFarmCal() {
    var view = $('#view-farmcal');
    if (!view) return;
    view.addEventListener('click', function (ev) {
      var t = ev.target;
      var yBtn = t.closest ? t.closest('[data-fc-year]') : null;
      if (yBtn) { FC.year = yBtn.getAttribute('data-fc-year'); renderFarmCal(); return; }
      var mBtn = t.closest ? t.closest('[data-fc-mode]') : null;
      if (mBtn) { FC.mode = mBtn.getAttribute('data-fc-mode'); renderFarmCal(); }
    });
  }

  /* ---------------- 렌더: 농장 ---------------- */

  function renderFarm() {
    var f = DATA.farm || {};
    var m = f.mango || {};

    $('#mango').innerHTML =
      '<div class="mango-head">' +
      '<span class="mango-emoji">🥭</span>' +
      '<div><div class="mango-name">' + esc(m.brand || '서홍애플망고') + ' · ' + esc(m.area || '') + '</div>' +
      '<div class="mango-sub">' + esc((DATA.site && DATA.site.place ? DATA.site.place + ' · ' : '') + '애플망고 하우스') + '</div></div>' +
      '</div>' +
      '<div class="mango-grid">' +
      cell('규모', m.structure) +
      cell('품종', m.varieties) +
      cell('정식', m.planted) +
      cell('수확', m.harvest) +
      cell('겨울 관리', m.winter) +
      cell('기록', m.note) +
      '</div>';

    var h = f.house || {};
    var s = h.summary || {};
    var cnt = $('#house-count');
    if (cnt) cnt.textContent = s.registered != null ? '등록 ' + s.registered + '종' : '';
    $('#house-summary').innerHTML =
      '<div class="stat is-mint"><div class="k">재배 중</div><div class="v">' + (s.growing != null ? s.growing : '-') + '<small>종</small></div></div>' +
      '<div class="stat is-sky"><div class="k">수확 완료</div><div class="v">' + (s.harvested != null ? s.harvested : '-') + '<small>종</small></div></div>' +
      '<div class="stat is-mango"><div class="k">준비 중</div><div class="v">' + (s.preparing != null ? s.preparing : '-') + '<small>종</small></div></div>' +
      '<div class="stat"><div class="k">등록 작물</div><div class="v">' + (s.registered != null ? s.registered : '-') + '<small>종</small></div></div>' +
      '<div class="stat"><div class="k">면적 · 토양</div><div class="v" style="font-size:13px;font-weight:600;line-height:1.5">' + esc(h.area || '') + '<br>' + esc(h.soil || '') + '</div></div>';

    var crops = h.crops || [];
    $('#crop-list').innerHTML =
      '<div class="crop-head"><span>작물</span><span>규모</span><span>상태</span><span>메모</span></div>' +
      crops.map(function (c) {
        return '<div class="crop-row">' +
          '<span class="crop-name">' + esc(c.name) + (c.variety ? '<em>' + esc(c.variety) + '</em>' : '') + '</span>' +
          '<span class="crop-scale">' + (esc(c.scale || '—') + (c.planted ? '<br><span style="font-size:11px;color:var(--muted)">' + esc(c.planted) + '</span>' : '')) + '</span>' +
          '<span class="pill ' + pillClass(c.status) + '">' + esc(c.status) + '</span>' +
          '<span class="crop-note">' + esc(c.note || '') + '</span>' +
          '</div>';
      }).join('');

    var logs = f.logs || [];
    $('#log-timeline').innerHTML = logs.length ? logs.map(function (l) {
      var d = parseDate(l.date);
      return '<div class="log-item">' +
        '<div class="log-date">' + (d.getMonth() + 1) + '/' + d.getDate() +
        '<small>' + WEEK[d.getDay()] + '요일</small></div>' +
        '<div class="log-body"><div class="log-top">' +
        '<span class="log-crop">' + esc(l.crop) + '</span>' +
        '<span class="log-kind">' + esc(l.kind) + '</span>' +
        '</div>' +
        '<p class="log-text">' + esc(l.content) + '</p>' +
        '<p class="log-meta">' + [l.weather, l.labor].filter(Boolean).map(esc).join(' · ') + '</p>' +
        '</div></div>';
    }).join('') : '<p class="empty">작업일지가 없습니다.</p>';
  }

  function cell(k, v) {
    return '<div class="mango-cell"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v || '—') + '</div></div>';
  }

  function pillClass(status) {
    if (!status) return 'pill-prep';
    if (status.indexOf('수확') >= 0) return 'pill-done';
    if (status.indexOf('재배') >= 0) return 'pill-growing';
    return 'pill-prep';
  }

  /* ---------------- 렌더: 2027년 핵심 목표 ---------------- */

  var STEP_PATH = {
    done: '<path d="M5 12.6 9.6 17 19 6.8"/>',
    next: '<path d="M9 6.5l5.5 5.5L9 17.5"/>',
    doing: '<circle cx="12" cy="12" r="7.6"/><path d="M12 8.2V12l2.8 1.8"/>',
    todo: '<rect x="4.6" y="4.6" width="14.8" height="14.8" rx="4.4"/>'
  };

  function stepIco(status) {
    return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" ' +
      'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (STEP_PATH[status] || STEP_PATH.todo) + '</svg>';
  }

  function shortDate(s) {
    var d = parseDate(s);
    return d ? (d.getMonth() + 1) + '/' + d.getDate() : (s || '');
  }

  function renderGoal() {
    var g = DATA.goal2027;
    var boxes = [$('#goal2027'), $('#goal2027-farm')];
    if (!g || !(g.products || []).length) {
      boxes.forEach(function (b) { if (b) b.hidden = true; });
      return;
    }

    var products = (g.products || []).map(function (p) {
      return '<div class="goal-prod tone-' + esc(p.tone || 'mango') + '">' +
        '<div class="gp-top"><span class="gp-name">' + esc(p.name) + '</span>' +
        '<span class="gp-spec">' + esc(p.spec || '미정') + '</span></div>' +
        '<ul class="gp-facts">' + (p.facts || []).map(function (f) {
          return '<li>' + esc(f) + '</li>';
        }).join('') + '</ul></div>';
    }).join('');

    var done = (g.done || []).map(function (d) {
      return '<li class="goal-done-item"><span class="gd-date">' + esc(shortDate(d.date)) + '</span>' +
        '<span class="gd-text">' + esc(d.text) + '</span></li>';
    }).join('');

    var steps = (g.steps || []).map(function (s) {
      var st = s.status || 'todo';
      return '<li class="goal-step is-' + esc(st) + '"><span class="goal-chk">' + stepIco(st) + '</span>' +
        '<span class="gs-text">' + esc(s.label) + '</span>' +
        (st === 'next' ? '<span class="gs-flag">다음</span>' :
          st === 'doing' ? '<span class="gs-flag">진행 중</span>' :
          st === 'done' ? '<span class="gs-flag">완료</span>' : '') +
        '</li>';
    }).join('');

    var html =
      '<header class="card-head">' +
      '<span class="dot dot-mango" aria-hidden="true"></span>' +
      '<h2>🎯 ' + esc(g.label || '2027년 핵심 목표') + ' · ' + esc(g.title || '') + '</h2>' +
      (g.docUrl ? '<a class="card-link" href="' + esc(g.docUrl) + '" target="_blank" rel="noopener noreferrer">' +
        esc(g.docLabel || '기획서 열기') + ' ↗</a>' : '') +
      '</header>' +
      '<p class="goal-lede">' + esc(g.summary || '') + '</p>' +
      '<div class="goal-products">' + products + '</div>' +
      '<div class="goal-cols">' +
      '<div class="goal-col">' +
      '<h3 class="goal-h">지금까지 <span class="goal-count">' + (g.done || []).length + '건</span></h3>' +
      '<ul class="goal-done-list">' + done + '</ul>' +
      '</div>' +
      '<div class="goal-col">' +
      '<h3 class="goal-h">다음 단계' + (g.stage ? ' <span class="goal-stage">' + esc(g.stage) + '</span>' : '') + '</h3>' +
      '<ul class="goal-steps">' + steps + '</ul>' +
      '</div>' +
      '</div>' +
      (g.note ? '<p class="goal-note">' + esc(g.note) + '</p>' : '');

    boxes.forEach(function (b) {
      if (!b) return;
      b.hidden = false;
      b.innerHTML = html;
    });
  }

  /* ---------------- 렌더: 링크 ---------------- */

  function renderLinks() {
    var groups = DATA.links || [];
    $('#link-groups').innerHTML = groups.map(function (g) {
      return '<section class="link-group"><h2>' + esc(g.group) + '</h2><div class="link-grid">' +
        (g.items || []).map(function (i) {
          return '<a class="link-card tone-' + esc(i.tone || 'mango') + '" href="' + esc(i.url) + '" target="_blank" rel="noopener noreferrer">' +
            '<div class="lc-top"><span class="lc-ico">' + ico(i.icon || 'sheet', 20) + '</span>' +
            '<span class="lc-label">' + esc(i.label) + '</span></div>' +
            '<p class="lc-desc">' + esc(i.desc || '') + '</p>' +
            '<span class="lc-go">열기 ' + ico('arrow', 13) + '</span>' +
            '</a>';
        }).join('') +
        '</div></section>';
    }).join('');
  }

  /* ---------------- 라우팅 ---------------- */

  function currentView() {
    var h = (location.hash || '').replace('#', '');
    return VIEWS.indexOf(h) >= 0 ? h : 'home';
  }

  function setView(name, opts) {
    var view = VIEWS.indexOf(name) >= 0 ? name : 'home';
    VIEWS.forEach(function (v) {
      var el = document.getElementById('view-' + v);
      if (el) el.hidden = (v !== view);
    });
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var on = a.getAttribute('data-nav') === view;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (!opts || opts.scroll !== false) window.scrollTo({ top: 0, behavior: 'auto' });
    document.title = viewTitle(view);
  }

  function viewTitle(v) {
    var base = 'AI 에이전트 파트너스 | 박용문 컨트롤 타워';
    var map = { home: '', calendar: '캘린더 · 알림', farmcal: '농사 캘린더', farm: '농장 · 하우스', links: '시트 · 채널' };
    return map[v] ? map[v] + ' · ' + base : base;
  }

  /* ---------------- 부팅 ---------------- */

  function renderAll() {
    BASE = midnight(new Date(DATA.updatedAt || Date.now()));

    renderHeader();
    renderHeroChips();
    renderBriefing();
    renderWeather();
    renderHomeSchedule();
    renderPotato();
    renderQuickLinks();
    renderCalendar();
    renderFarmCal();
    renderFarm();
    renderGoal();
    renderLinks();

    setView(currentView(), { scroll: false });
    var loader = $('#loader');
    if (loader) loader.hidden = true;
  }

  function showError(err) {
    var loader = $('#loader');
    if (loader) loader.hidden = true;
    var box = document.querySelector('#view-home');
    if (!box) return;
    box.innerHTML = '<div class="card" style="margin-top:10px">' +
      '<h2 style="font-size:16px;margin-bottom:8px">데이터를 불러오지 못했습니다</h2>' +
      '<p style="font-size:13px;color:var(--muted);line-height:1.7">' +
      '같은 폴더의 <b>data.json</b>을 읽지 못했습니다. 인터넷 주소로 열었는지 확인하거나, data.json 형식이 올바른지 확인해 주세요.' +
      (err && err.message ? '<br><span style="font-size:11.5px;opacity:.7">(' + esc(err.message) + ')</span>' : '') +
      '</p></div>';
  }

  function boot() {
    if (location.hash && VIEWS.indexOf(location.hash.replace('#', '')) < 0) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file:// 등 */ }
    }
    setView(currentView(), { scroll: false });
    bindFarmCal();

    fetch('data.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (json) {
        DATA = json;
        renderAll();
      })
      .catch(showError);
  }

  window.addEventListener('hashchange', function () { setView(currentView()); });

  document.addEventListener('DOMContentLoaded', boot);
})();
