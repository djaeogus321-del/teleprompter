/* =========================================================
   VENEL COLOR LAB v3.2 — app.js
   통합 진단 (전체/뿌리 · 톤업/톤다운 · 원래 색 맞춤/새치 커버)
   · 전·후 사진 후보 3점 자동 + 직접 탭/드래그 + 돋보기
   · 디자이너 직접 선택값 최우선
   · 1순위 · 2순위 추천 분리
   순수 프론트엔드 · 외부 서버 전송 0 · 사진 분석 100% 브라우저 로컬
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     0. 데이터
  --------------------------------------------------------- */
  const D = window.VENEL_DATA;
  const PIG = D.pigments;
  const PIG_ORDER = D.pigmentOrder;
  const WEIGHT = D.colorWeights;
  const LINES = D.lines;
  const TONES = D.tones;
  const SKUS = D.skus;
  const OFF = D.official;

  const TONE_BY_ID = {};
  const SKU_BY = {};
  const SKUS_BY_TONE = {};
  TONES.forEach(function (t) { TONE_BY_ID[t.id] = t; SKUS_BY_TONE[t.id] = []; });
  SKUS.forEach(function (s) { SKU_BY[s.code] = s; SKUS_BY_TONE[s.toneId].push(s); });
  Object.keys(SKUS_BY_TONE).forEach(function (k) {
    SKUS_BY_TONE[k].sort(function (a, b) { return (a.level == null ? 99 : a.level) - (b.level == null ? 99 : b.level); });
  });

  const HISTORY = {
    virgin: { label: '염색 안 했어요', sub: '버진모' },
    dyed: { label: '염색 경험 있어요', sub: '염색모' },
    bleach: { label: '탈색 경험 있어요', sub: '탈색모' },
    black: { label: '블랙 염색 이력', sub: '블랙 이력' },
    damaged: { label: '극손상 · 펌 잦음', sub: '극손상' }
  };
  const GREY = {
    none: { label: '없어요', sub: '0%' },
    low: { label: '조금 있어요', sub: '10~30%' },
    high: { label: '많아요', sub: '30% 이상' }
  };
  const UNDERTONE = {
    red: { label: '붉은기 강함', short: '붉은기', adj: '10', pct: 10 },
    orange: { label: '주황기', short: '주황기', adj: '10', pct: 15 },
    yellow: { label: '노란기', short: '노란기', adj: '12', pct: 15 },
    neutral: { label: '중립', short: '중립', adj: null, pct: 0 }
  };
  // 모발 이력별 1회 시술 도달 레벨 상승폭 [염색만, 탈색 1회, 탈색 2회+] (현장 참고 휴리스틱)
  const LIFT = { virgin: [3, 5, 8], dyed: [0, 3, 6], bleach: [0, 2, 4], black: [0, 1, 2], damaged: [0, 1, 2] };
  const LEVEL_DESC = {
    3: '거의 블랙', 4: '짙은 흑갈색', 5: '어두운 갈색', 6: '어두운 브라운', 7: '중간 갈색',
    8: '밝은 갈색', 9: '밝은 브라운', 10: '아주 밝은 노랑', 11: '플래티넘 옐로', 12: '아주 연한 레몬', 13: '밝은 플래티넘'
  };
  const OXIDANTS = ['3%', '6%', '9%'];

  // 디자이너 색감(톤) 선택 — VENEL 카탈로그 계열에 정확히 매핑
  const FAMILIES = [
    { id: 'NB', label: '내추럴/브라운', short: '내추럴', code: 'NB', dot: '#7A5A47', undertone: 'neutral', tones: ['B-NB'], adj: ['GB', 'M', 'CB'] },
    { id: 'A', label: '애쉬', short: '애쉬', code: 'A/AB', dot: '#8F8F8A', undertone: 'neutral', tones: ['11', '12', '10', 'B-FG'], adj: ['BP', 'M', 'NB'] },
    { id: 'R', label: '레드', short: '레드', code: 'R/RB', dot: '#9A3B44', undertone: 'red', tones: ['B-RS', '55', 'B-VR'], adj: ['CB', 'V', 'NB'] },
    { id: 'CB', label: '카퍼/오렌지', short: '카퍼', code: 'C/CB', dot: '#B26B3A', undertone: 'orange', tones: ['CB'], adj: ['GB', 'NB', 'R'] },
    { id: 'GB', label: '골드/옐로우', short: '골드', code: 'G/GB', dot: '#B49A5A', undertone: 'yellow', tones: ['B-GB'], adj: ['NB', 'CB', 'M'] },
    { id: 'M', label: '매트/카키', short: '매트', code: 'M', dot: '#5F6B4E', undertone: 'neutral', tones: ['B-MG', 'MB', 'B-OB', '20'], adj: ['A', 'NB', 'BP'] },
    { id: 'V', label: '바이올렛/퍼플', short: '바이올렛', code: 'V', dot: '#7A5A8E', undertone: 'neutral', tones: ['60', 'B-VR'], adj: ['R', 'A'] },
    { id: 'BP', label: '베이지/핑크', short: '베이지', code: 'BP', dot: '#C29A8E', undertone: 'neutral', tones: ['13', 'B-RS'], adj: ['A', 'NB', 'R'] }
  ];
  const FAM_BY = {};
  const FAM_BY_TONE = {};
  FAMILIES.forEach(function (f) {
    FAM_BY[f.id] = f;
    f.tones.forEach(function (tid) { FAM_BY_TONE[tid] = f.id; });
  });
  function familyFromTone(toneId) { return FAM_BY_TONE[toneId] || null; }
  function familyFromUndertone(u) {
    if (u === 'red') return 'R';
    if (u === 'orange') return 'CB';
    if (u === 'yellow') return 'GB';
    return 'NB';
  }

  /* ---------------------------------------------------------
     1. 상태
  --------------------------------------------------------- */
  function freshDiag() {
    return {
      area: null, sub: null,
      cur: { source: null, level: 6, undertone: 'neutral', family: 'NB', history: 'virgin', grey: 'none' },
      tgt: { source: null, level: 8, family: 'NB', forcedCode: null, photoSku: null },
      lengthLevel: 7, rootLen: 'short', greyAmt: 'low', rootHistory: 'dyed',
      oxidant: '6%', totalG: 60
    };
  }
  function freshPhotoState() {
    return { has: false, canvas: null, ctx: null, points: [], gains: null, calibrating: false, last: null, cands: null, activeCand: null, undoStack: [], pid: 1, draggingId: null };
  }
  const state = {
    tab: 'diag',
    nightDismissed: false,
    diag: freshDiag(),
    mix: { mode: 'g', slots: [{ code: '', val: 0 }, { code: '', val: 0 }, { code: '', val: 0 }, { code: '', val: 0 }], cl13: { on: false, val: 0 }, totalG: 60 },
    atlas: { line: 'all', level: 'all' },
    guideGraph: 'all',
    modalCode: null,
    pendingBlack: null,
    lastPlan: null,
    lastPlanSource: null,
    lastPlans: null,
    rankPlans: null
  };
  const timer = { running: false, startAt: null, acc: 0, twoStage: false, gapMin: 10, fired: {} };
  const weigh = { open: false, items: [], done: [] };

  const photos = {
    current: freshPhotoState(),
    target: freshPhotoState()
  };
  const PHOTO_W = 360, PHOTO_H = 420;

  /* ---------------------------------------------------------
     2. 유틸
  --------------------------------------------------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function round1(v) { return Math.round(v * 10) / 10; }
  function fmtNum(v) {
    const r = Math.round(v * 10) / 10;
    return Math.abs(r - Math.round(r)) < 0.05 ? String(Math.round(r)) : r.toFixed(1);
  }
  function fmtPct(v) { return String(Math.round(v * 10) / 10); }
  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) { return clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'); }).join('');
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
  }
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;
    if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = function (t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [Math.round(hue2rgb(h + 1 / 3) * 255), Math.round(hue2rgb(h) * 255), Math.round(hue2rgb(h - 1 / 3) * 255)];
  }
  function hslToHex(h, s, l) { const c = hslToRgb(h, s, l); return rgbToHex(c[0], c[1], c[2]); }
  function srgbToLab(rgb) {
    const f = function (c) { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; };
    const R = f(rgb[0]), G = f(rgb[1]), B = f(rgb[2]);
    let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    let Y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
    let Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const g = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    X = g(X); Y = g(Y); Z = g(Z);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  }
  function deltaE(rgbA, rgbB) {
    const a = srgbToLab(rgbA), b = srgbToLab(rgbB);
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2400);
  }
  function hideToast() { const el = $('#toast'); if (el) el.classList.remove('is-show'); clearTimeout(toastTimer); }
  function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  let audioCtx = null;
  function beep() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.22, audioCtx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.7);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.72);
    } catch (e) {}
  }
  function copyText(text, okMsg) {
    function done() { toast(okMsg || '복사했어요'); }
    function fail() { toast('복사에 실패했어요. 길게 눌러 직접 복사해 주세요.'); }
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (!ok) throw new Error('copy failed');
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(function () { try { fallback(); done(); } catch (e) { fail(); } });
    } else {
      try { fallback(); done(); } catch (e) { fail(); }
    }
  }
  function loadLS(key, def) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function saveLS(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  /* ---------------------------------------------------------
     3. 색 계산 (색소 분포 · 예상 색감 · 탁색)
  --------------------------------------------------------- */
  function mixColor(pig) {
    let r = 0, g = 0, b = 0, w = 0;
    for (const k in pig) {
      const v = pig[k];
      if (!v) continue;
      const c = hexToRgb(PIG[k].hex);
      const ww = v * (WEIGHT[k] || 1);
      w += ww; r += c[0] * ww; g += c[1] * ww; b += c[2] * ww;
    }
    if (!w) return '#CFC4B4';
    return rgbToHex(r / w, g / w, b / w);
  }
  function blendPigmentsFromCodes(parts) {
    const out = {}; let tot = 0;
    parts.forEach(function (pt) {
      const sku = SKU_BY[pt.code]; if (!sku) return;
      const tone = TONE_BY_ID[sku.toneId]; if (!tone) return;
      const pig = tone.pigments || {};
      let has = false;
      for (const k in pig) { if (pig[k]) has = true; }
      if (!has) return;
      tot += pt.pct;
      for (const k in pig) out[k] = (out[k] || 0) + pig[k] * pt.pct;
    });
    if (!tot) return {};
    for (const k in out) out[k] = out[k] / tot;
    return out;
  }
  function sortedPigments(pig) {
    return PIG_ORDER.map(function (k) { return { k: k, v: pig[k] || 0 }; }).filter(function (e) { return e.v > 0.01; });
  }
  function stackbarHTML(pig, big) {
    return '<div class="stackbar' + (big ? ' lg' : '') + '" role="img" aria-label="합산 색소 분포 막대그래프">' +
      sortedPigments(pig).map(function (e) { return '<i style="width:' + e.v.toFixed(3) + '%;background:' + PIG[e.k].hex + '"></i>'; }).join('') + '</div>';
  }
  function legendHTML(pig) {
    const list = sortedPigments(pig).filter(function (e) { return e.v >= 0.05; }).sort(function (a, b) { return b.v - a.v; });
    if (!list.length) return '';
    return '<ul class="pig-legend">' + list.map(function (e) {
      return '<li><i style="background:' + PIG[e.k].hex + '"></i>' + PIG[e.k].name + ' <b>' + fmtPct(e.v) + '%</b></li>';
    }).join('') + '</ul>';
  }
  function swatchGradient(hex) {
    const c = hexToRgb(hex);
    const hsl = rgbToHsl(c[0], c[1], c[2]);
    const light = hslToHex(hsl.h, Math.min(100, hsl.s * 1.04), Math.min(92, hsl.l + 15));
    const dark = hslToHex(hsl.h, hsl.s, Math.max(4, hsl.l - 15));
    return 'linear-gradient(155deg, ' + light + ' 0%, ' + hex + ' 48%, ' + dark + ' 100%)';
  }
  function turbidity(pig) {
    const pairs = [['red', 'green', '빨강 ↔ 초록'], ['blue', 'orange', '파랑 ↔ 주황'], ['yellow', 'purple', '노랑 ↔ 보라']];
    const hits = [];
    let score = 0;
    pairs.forEach(function (p) {
      const a = pig[p[0]] || 0, b = pig[p[1]] || 0;
      const m = Math.min(a, b);
      if (m >= 5) { hits.push({ pair: p[2], amt: m }); score += m; }
    });
    if (!hits.length) return null;
    hits.sort(function (x, y) { return y.amt - x.amt; });
    const high = score >= 25;
    return {
      level: high ? 'high' : 'caution',
      pairs: hits.map(function (h) { return h.pair + ' ' + fmtNum(h.amt) + '%'; }).join(' · '),
      text: high
        ? '보색 성분이 많이 맞물려 색이 탁해질 수 있어요 (' + hits[0].pair + '). 한쪽 색소를 줄이거나 단독으로 가보세요.'
        : '보색 성분이 조금 섞여 있어요 (' + hits[0].pair + '). 소량이면 중화에 도움이 되지만 많이 넣으면 탁해져요.'
    };
  }

  /* ---------------------------------------------------------
     4. 공식 규칙 · 엔진
  --------------------------------------------------------- */
  function ratioFor(level) {
    if (level == null) return null;
    if (level >= 13) return { label: '13레벨', a: 1, b: 3, text: '1 : 3' };
    if (level >= 11) return { label: '11레벨', a: 1, b: 2, text: '1 : 2' };
    return { label: '9레벨 이하', a: 1, b: 1, text: '1 : 1' };
  }
  function skuRatioInfo(sku) {
    if (sku && sku.ratio && sku.level != null) {
      const r = ratioFor(sku.level);
      return { known: true, label: r.label, a: r.a, b: r.b, text: r.text };
    }
    return { known: false, text: '제조사 확인 필요' };
  }
  function hairHex(level, undertone) {
    const hue = undertone === 'red' ? 6 : undertone === 'orange' ? 26 : undertone === 'yellow' ? 46 : 32;
    const sat = undertone === 'red' ? 44 : undertone === 'orange' ? 56 : undertone === 'yellow' ? 52 : 16;
    const L = clamp(10 + (level - 3) * 8.2, 8, 88);
    return hslToHex(hue, clamp(sat * (level >= 9 ? 0.8 : 1), 10, 70), L);
  }
  // v3.1 estimateLevel 앵커 — assets/models 실제 스와치 평균 픽셀 밝기(HSL L%) 실측
  //   3~9LV: BASE 스와치 실측/iMac 참고치 (B3-NB 7.1 · B4-NB 15.1 · B5-NB 20.2 · B6-NB 24.6 · B7-NB 30.4 · B8-NB 37.2 · B9-NB 44.4)
  //   10~13LV: FASHION 스와치 실측 기준 단조 증가 앵커 (9LV 평균 54.4 · 11LV 66.8 · 13LV 73.1)
  //   · tools/measure_swatches.py 로 재실측 가능 · 전(前)·후(後) 모두 이 표 하나로 읽는다
  const LEVEL_ANCHORS = [
    { lv: 3, l: 7 }, { lv: 4, l: 15 }, { lv: 5, l: 20 }, { lv: 6, l: 25 }, { lv: 7, l: 30 },
    { lv: 8, l: 37 }, { lv: 9, l: 45 }, { lv: 10, l: 54 }, { lv: 11, l: 64 }, { lv: 12, l: 69 }, { lv: 13, l: 73 }
  ];
  function estimateLevel(l) {
    const A = LEVEL_ANCHORS;
    if (l <= A[0].l) return A[0].lv;
    for (let i = 0; i < A.length - 1; i++) {
      const a = A[i], b = A[i + 1];
      if (l >= a.l && l <= b.l) return clamp(Math.round(a.lv + (l - a.l) / (b.l - a.l) * (b.lv - a.lv)), 3, 13);
    }
    return 13;
  }
  function estimateUndertone(hsl) {
    if (hsl.s < 10) return 'neutral';
    const h = hsl.h;
    if (h < 16 || h >= 335) return 'red';
    if (h < 42) return 'orange';
    if (h < 68) return 'yellow';
    return 'neutral';
  }
  function toneWarmthLabel(hsl) {
    if (hsl.s < 10 || hsl.l < 9) return '뉴트럴 · 무채색';
    const h = hsl.h;
    if (h < 16 || h >= 335) return '레드 · 로즈';
    if (h < 42) return '오렌지 · 브라운';
    if (h < 68) return '옐로우 · 골드';
    if (h < 165) return '그린 · 카키';
    if (h < 260) return '블루 · 네이비';
    if (h < 320) return '퍼플 · 바이올렛';
    return '레드 · 로즈';
  }
  function bleachPlan(level, hist, req) {
    const diff = req - level;
    if (diff <= 0) return { sessions: 0, feasible: true, status: diff < 0 ? 'tonedown' : 'same' };
    const l = LIFT[hist] || LIFT.dyed;
    if (req <= level + l[0]) return { sessions: 0, feasible: true, status: 'lift' };
    if (req <= level + l[1]) return { sessions: 1, feasible: true, status: 'bleach1' };
    if (req <= level + l[2]) return { sessions: 2, feasible: true, status: 'bleach2' };
    return { sessions: null, feasible: false, status: 'impossible' };
  }
  function pickShadeCode(toneId, level) {
    const arr = SKUS_BY_TONE[toneId] || [];
    if (!arr.length) return null;
    if (arr.length === 1) return arr[0].code;
    let best = null;
    arr.forEach(function (s) {
      if (s.level == null) return;
      if (!best) { best = s; return; }
      const d = Math.abs(s.level - level), bd = Math.abs(best.level - level);
      if (d < bd || (d === bd && s.level < best.level)) best = s;
    });
    return best ? best.code : arr[0].code;
  }
  function findAlternative(level, hist, sku) {
    const tone = TONE_BY_ID[sku.toneId];
    const maxDye = Math.min(12, level + (LIFT[hist] || LIFT.dyed)[0]);
    let cand = null;
    (SKUS_BY_TONE[sku.toneId] || []).forEach(function (s) {
      if (s.level != null && s.level <= maxDye && s.code !== sku.code) {
        if (!cand || s.level > cand.level) cand = s;
      }
    });
    if (cand) {
      return {
        type: 'same-tone', code: cand.code,
        title: '대안 · ' + cand.code + ' (' + tone.name + ' ' + cand.level + '호)',
        text: '탈색 없이 지금 ' + level + '레벨 모발에서 1회에 도달 가능한 가장 가까운 밝기예요.'
      };
    }
    const partnerId = tone.partnerBase || 'B-NB';
    const pTone = TONE_BY_ID[partnerId];
    if (pTone && sku.line !== 'base') {
      const code = pickShadeCode(partnerId, Math.min(maxDye, 9));
      if (code) {
        return {
          type: 'base-alt', code: code,
          title: '대안 · ' + code + ' (' + pTone.name + ' ' + SKU_BY[code].level + '호)',
          text: '비슷한 분위기를 내는 BASE 톤으로 1회에 마무리하는 방법이에요.'
        };
      }
    }
    return {
      type: 'prep',
      title: '대안 · 먼저 밝히기',
      text: '원하는 밝기까지는 탈색 선행(1~2회)이 필요해요. 탈색 후 이 화면에서 다시 계산해 주세요.'
    };
  }

  /* buildPlan — 전체/뿌리 공통 단일 처방 엔진 (v2.3 로직 유지) */
  function buildPlan(o) {
    const sku = SKU_BY[o.skuCode];
    const tone = TONE_BY_ID[sku.toneId];
    const line = sku.line;
    const ratioInfo = skuRatioInfo(sku);
    const totalG = o.totalG || 60;
    let grams;
    if (ratioInfo.known) {
      const one = round1(totalG * ratioInfo.a / (ratioInfo.a + ratioInfo.b));
      grams = { one: one, two: round1(totalG - one), total: round1(totalG), assumed: false };
    } else {
      const one = round1(totalG / 2);
      grams = { one: one, two: round1(totalG - one), total: round1(totalG), assumed: true };
    }
    const reqLevel = sku.level != null ? sku.level : 9;
    const hist = o.history || 'virgin';
    const level = o.level;
    const isRootArea = o.area === 'root';
    const isRootMode = o.mode === 'root' && isRootArea;
    const isProRoot = o.mode === 'pro' && !isRootArea && !!o.rootType;
    const rootCtx = isRootMode || isProRoot;
    const isRootBleach = rootCtx && o.rootType === 'bleach';
    const calcHist = isRootBleach ? 'virgin' : hist;
    const isGreyCover = rootCtx && o.rootType === 'grey';
    const lengthLevel = o.lengthLevel != null ? o.lengthLevel : null;
    const plan = bleachPlan(level, calcHist, reqLevel);
    const warnings = [];
    const seniorReasons = [];

    if (line === 'base') {
      if (o.grey === 'high') {
        warnings.push({ kind: 'info', icon: 'ℹ️', title: 'BASE 색상표는 새치 30% 기준', text: '새치가 30% 이상이면 색상표와 결과가 다를 수 있어요. 선배 디자이너 확인을 권해요.' });
      } else if (o.grey === 'low') {
        warnings.push({ kind: 'info', icon: 'ℹ️', title: 'BASE 색상표는 새치 30% 기준', text: '지금 새치 10~30%면 색상표와 비슷하게 나와요.' });
      }
    } else {
      if (level < 9) {
        warnings.push({
          kind: 'warn', icon: '⚠️', title: '지금 모발이면 색상표처럼 안 나와요',
          text: (line === 'vivid' ? 'VIVID' : 'FASHION') + ' 색상표는 아주 밝은 틴트 헤어 기준이에요. 지금 ' + level + '레벨에서는 색이 더 어둡고 탁하게 나올 수 있어요.'
        });
      } else {
        warnings.push({ kind: 'info', icon: 'ℹ️', title: '색상표 기준 : 아주 밝은 틴트 헤어', text: 'FASHION · VIVID 색상표는 아주 밝은 틴트 헤어 기준이에요.' });
      }
      if (o.grey === 'high') {
        warnings.push({ kind: 'warn', icon: '⚠️', title: '새치가 많아요', text: '새치 커버는 BASE TONE이 유리해요. 병행 배합 비율은 제조사 확인 필요.' });
      }
    }

    if (hist === 'bleach' && !isRootBleach) seniorReasons.push('탈색모');
    if (hist === 'black') seniorReasons.push('블랙 염색 이력');
    if (hist === 'damaged') seniorReasons.push('극손상 · 펌 잦음');
    if (o.grey === 'high') seniorReasons.push('새치 30% 이상');
    if (isRootBleach) seniorReasons.push('탈색모 뿌리');

    if (rootCtx) {
      if (isRootBleach) {
        warnings.push({ kind: 'info', icon: 'ℹ️', title: '탈색모 뿌리 · 자란 뿌리는 버진모 기준', text: '자란 뿌리(신생모)는 탈색 이력이 없는 새 머리라 밝기·리프트·탈색 필요를 버진모 기준으로 계산했어요. 기염색·탈색 기장의 손상과 색 맞추기 리스크가 있어 선배 디자이너 확인은 그대로 유지해요.' });
      }
      const lift = LIFT[calcHist] || LIFT.dyed;
      const diff = reqLevel - level;
      if (diff > 0) {
        let liftTitle, liftText, liftKind = 'warn', liftIcon = '⚠️';
        if (plan.sessions === 0) {
          liftKind = 'info'; liftIcon = 'ℹ️';
          liftTitle = '자란 뿌리 ' + level + '레벨 → 목표 ' + reqLevel + '호 · ' + diff + '레벨 리프트';
          liftText = '염색 1회로 도달 가능한 범위(최대 +' + lift[0] + '레벨)예요. 색상표 기준 모발보다 어두우니 색이 더 어둡게 나올 수 있어요.';
        } else if (plan.sessions === 1) {
          liftTitle = '탈색 1회 필요 · 자란 뿌리 ' + level + '레벨 → 목표 ' + reqLevel + '호 (' + diff + '레벨 리프트)';
          liftText = '염색만으로는 1회 최대 +' + lift[0] + '레벨이라 도달하지 못해요. 자란 뿌리에 탈색 1회를 먼저 하고 목표 색을 올려 주세요. 손상 부담이 있어 선배 디자이너 확인이 필요해요.';
        } else if (plan.sessions === 2) {
          liftTitle = '탈색 2회 이상 필요 · 자란 뿌리 ' + level + '레벨 → 목표 ' + reqLevel + '호 (' + diff + '레벨 리프트)';
          liftText = '염색 1회 · 탈색 1회로는 도달하지 못해요. 탈색 2회 선행이 필요할 수 있으니 손상도를 확인하고 선배 디자이너와 상의해 주세요.';
        } else {
          liftTitle = '목표 밝기 도달 어려움 · 자란 뿌리 ' + level + '레벨 → 목표 ' + reqLevel + '호 (' + diff + '레벨 리프트)';
          liftText = '탈색 2회로도 도달 범위를 넘어요. 목표 호수를 낮추거나 선배 디자이너와 상담해 주세요.';
        }
        warnings.push({ kind: liftKind, icon: liftIcon, title: liftTitle, text: liftText });
      }
    }

    let infeasible = false, alternative = null;
    if (plan.sessions >= 1 || !plan.feasible) {
      infeasible = true;
      alternative = findAlternative(level, calcHist, sku);
      seniorReasons.push('1회 시술로는 목표 밝기 도달이 어려움');
    }

    if (o.oxidant !== '6%') {
      warnings.push({ kind: 'warn', icon: '⚠️', title: '색상표와 결과가 다를 수 있어요', text: '공식 색상표는 산화제 6%(OX6) 기준이에요. ' + o.oxidant + ' 선택 시 발색이 달라질 수 있고 세부 용도는 제조사 확인 필요예요.' });
    }

    const rootChecklist = isRootArea ? (isGreyCover ? [
      '<b>섹션 4등분</b> — 정수리 중심으로 4구역을 나눠요.',
      '<b>뿌리부터 밀착 도포 · 귀·이마 가장자리엔 바셀린</b> — 새치 커버는 자란 뿌리(신생모)에 약제가 충분히 닿도록 밀착 발라요.',
      '<b>경계선 겹침 금지(띠 방지)</b> — 기염색 모발에 약제가 겹치지 않게 뿌리에서 멈춰요.'
    ] : [
      '<b>섹션 4등분</b> — 정수리 중심으로 4구역을 나눠요.',
      '<b>두피에서 1cm 띄워 도포 · 귀·이마 가장자리엔 바셀린</b> — 두피 자극을 줄여요.',
      '<b>경계선 겹침 금지(띠 방지)</b> — 기염색 모발에 약제가 겹치지 않게 뿌리에서 멈춰요.'
    ]) : [];

    return {
      source: o.area === 'root' ? 'root' : (o.mode || 'diag'),
      mode: o.mode || 'diag',
      area: o.area || 'full',
      rootType: o.rootType || null,
      rootLen: o.rootLen || 'short',
      rootLevel: o.rootLevel != null ? o.rootLevel : null,
      rootCtx: rootCtx,
      sku: sku, tone: tone, line: line,
      ratioInfo: ratioInfo,
      oxidant: o.oxidant,
      grams: grams,
      totalG: totalG,
      reqLevel: reqLevel,
      currentLevel: level,
      lengthLevel: lengthLevel,
      rootLevelMode: rootCtx,
      history: calcHist,
      grey: o.grey,
      undertone: o.undertone || 'neutral',
      plan: plan,
      warnings: warnings,
      seniorReasons: seniorReasons,
      infeasible: infeasible,
      alternative: alternative,
      rootChecklist: rootChecklist,
      isGreyCover: isGreyCover,
      twoStage: isRootArea && o.rootLen === 'long' && !isGreyCover
    };
  }

  /* ---------------------------------------------------------
     5. 스와치 HTML · 작은 범용 HTML
  --------------------------------------------------------- */
  function swatchHTML(code, opts) {
    opts = opts || {};
    const s = SKU_BY[code];
    const hex = s ? s.hex : '#E8E1D8';
    const label = opts.label !== undefined ? opts.label : code;
    return '<span class="swatch" style="--sw:' + hex + '">' +
      '<img src="assets/models/' + encodeURIComponent(code) + '.jpg" alt="' + esc(code) + ' 실물 모발 스와치"' + (opts.eager ? '' : ' loading="lazy"') +
      ' onerror="this.parentNode.classList.add(\'is-fallback\')">' +
      (label ? '<span class="sw-code">' + esc(label) + '</span>' : '') +
      (opts.top ? '<span class="sw-top">' + esc(opts.top) + '</span>' : '') +
      '</span>';
  }
  function oxidantChipsHTML(act, cur, lock9) {
    return '<div class="chip-row">' + OXIDANTS.map(function (x) {
      const locked = lock9 && x === '9%';
      return '<button type="button" class="chip' + (cur === x ? ' is-active' : '') + '" data-act="' + act + '" data-v="' + x + '"' + (locked ? ' disabled aria-disabled="true"' : '') + '>' +
        x + (x === '6%' ? '<small>색상표</small>' : '') + (locked ? ' 🔒' : '') + '</button>';
    }).join('') + '</div>';
  }
  function totalChipsHTML(act, cur) {
    return '<div class="chip-row">' + [30, 60, 90].map(function (g) {
      return '<button type="button" class="chip' + (cur === g ? ' is-active' : '') + '" data-act="' + act + '" data-v="' + g + '">' + g + 'g</button>';
    }).join('') + '</div>';
  }
  function lvChipsScrollerHTML(act, cur, min, max) {
    let h = '<div class="lv-chips-scroll" role="group" aria-label="레벨 선택">';
    for (let lv = min; lv <= max; lv++) {
      const hex = hairHex(lv, 'neutral'); const c = hexToRgb(hex); const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
      h += '<button type="button" class="lv-pick' + (lv === cur ? ' is-active' : '') + '" data-act="' + act + '" data-v="' + lv + '" style="background:' + hex + ';color:' + (lum > 150 ? '#1C1A18' : '#fff') + '" aria-label="' + lv + '레벨">' + lv + '</button>';
    }
    return h + '</div>';
  }

  /* ---------------------------------------------------------
     6. 처방 결과 HTML
  --------------------------------------------------------- */
  function warningsHTML(plan) {
    let h = '';
    if (plan.seniorReasons.length) {
      h += '<div class="callout callout-warn"><span class="c-ico">🙋</span><div><b class="callout-title">선배 디자이너 확인이 필요해요</b>' +
        esc(plan.seniorReasons.join(' · ')) + ' — 결과를 그대로 쓰기 전에 선배 디자이너와 한 번 확인해 주세요.</div></div>';
    }
    if (plan.infeasible && plan.alternative) {
      h += '<div class="callout callout-danger"><span class="c-ico">⚠️</span><div><b class="callout-title">1회 시술로는 어려워요</b>' +
        (plan.rootLevelMode ? '자란 뿌리 ' + plan.currentLevel + '레벨' : '현재 ' + plan.currentLevel + '레벨') + ' · ' + esc(HISTORY[plan.history].sub) + ' 기준으로 목표 ' + plan.reqLevel + '레벨까지는 한 번에 도달하지 못해요.</div></div>';
      h += '<div class="callout callout-plum"><span class="c-ico">💡</span><div><b class="callout-title">' + esc(plan.alternative.title) + '</b>' +
        esc(plan.alternative.text) + '</div></div>';
    }
    plan.warnings.forEach(function (w) {
      h += '<div class="callout callout-' + w.kind + '"><span class="c-ico">' + w.icon + '</span><div><b class="callout-title">' + esc(w.title) + '</b>' + esc(w.text) + '</div></div>';
    });
    return h ? '<div class="result-callouts" style="display:grid;gap:10px;margin-top:12px">' + h + '</div>' : '';
  }

  function rankCardHTML(plan, rank, reason) {
    const sku = plan.sku, tone = plan.tone, r = plan.ratioInfo;
    const pl = plan.plan || {};
    // v3.1 UX3: 탈색이 필요한 색은 1순위·2순위 카드 자체에도 탈색 필요 배지 표시
    const bleach = plan.infeasible
      ? '<div class="rank-bleach"><span class="badge badge-warn">🧪 탈색 필요</span><span class="rank-bleach-txt">' +
        (pl.sessions === 1 ? '탈색 1회 선행 후 도포' : pl.sessions === 2 ? '탈색 2회 이상 선행 필요' : '탈색 2회로도 도달 어려움 · 목표 밝기 조정 필요') +
        '</span></div>'
      : '';
    return '<article class="rank-card rank-' + rank + '" data-rank="' + rank + '">' +
      '<div class="rank-head"><span class="rank-badge rank-badge-' + rank + '">' + (rank === 1 ? '1순위 추천' : '2순위 대안') + '</span>' +
        '<span class="rank-level">' + (sku.level != null ? sku.level + '레벨 · ' : '') + esc(LINES[sku.line].name.replace(' TONE', '')) + '</span></div>' +
      bleach +
      swatchHTML(sku.code, { eager: true, top: rank === 1 ? '1순위' : '2순위' }) +
      '<div class="rank-code">' + esc(sku.code) + ' <small>' + esc(tone.name) + '</small></div>' +
      '<p class="rank-reason">' + esc(reason) + '</p>' +
      '<div class="rank-formula">' +
        '<span><i>1제</i> ' + esc(sku.code) + ' <b>' + fmtNum(plan.grams.one) + 'g</b></span>' +
        '<span class="eq">+</span>' +
        '<span><i>2제</i> 산화제 ' + esc(plan.oxidant) + ' <b>' + fmtNum(plan.grams.two) + 'g</b></span>' +
        '<span class="eq">=</span><span><b>' + fmtNum(plan.grams.total) + 'g</b></span>' +
      '</div>' +
      '<div class="rank-facts"><span>배합 비율 <b>' + (r.known ? esc(r.text) + ' (' + esc(r.label) + ')' : '제조사 확인 필요') + '</b></span>' +
        '<span>방치 <b>자연 20~30분</b></span></div>' +
      (plan.grams.assumed ? '<p class="rank-note">※ 카탈로그에 배합 비율 표기 없음 — <b>1:1 임시 적용</b> (제조사 확인 필요)</p>' : '') +
      (tone.needsCheck ? '<p class="rank-note">※ 성분 수치 확인 필요 컬러예요.</p>' : '') +
      '<div class="rank-btns">' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="rank-weigh" data-rank="' + rank + '">🧤 계량 모드</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-act="rank-copy" data-rank="' + rank + '">레시피 복사</button>' +
      '</div>' +
    '</article>';
  }

  function planDetailCardHTML(plan, ctx) {
    const sku = plan.sku, r = plan.ratioInfo;
    const oxidWarn = plan.oxidant !== '6%';
    const ratioText = r.known ? (r.text + ' (' + r.label + ')') : '제조사 확인 필요';
    const lock9 = ctx.isRoot;
    return '<section class="card rec-card">' +
      '<div class="card-title"><h3>1순위 처방 상세 · ' + esc(sku.code) + '</h3><span class="hint">' + (plan.area === 'root' ? '뿌리 염색' : '전체 염색') + ' · 총 ' + fmtNum(plan.totalG) + 'g</span></div>' +
      '<div class="rec-formula">' +
        '<span class="rec-pill"><span class="k">1제</span><span class="v">' + esc(sku.code) + '</span><span class="g">' + fmtNum(plan.grams.one) + 'g</span></span>' +
        '<span class="rec-plus">+</span>' +
        '<span class="rec-pill"><span class="k">2제</span><span class="v">산화제 ' + esc(plan.oxidant) + '</span><span class="g">' + fmtNum(plan.grams.two) + 'g</span></span>' +
        '<span class="rec-plus">=</span>' +
        '<span class="rec-pill"><span class="k">총량</span><span class="v">' + fmtNum(plan.grams.total) + 'g</span></span>' +
      '</div>' +
      (plan.grams.assumed ? '<p class="fine-print">※ 이 컬러는 카탈로그에 배합 비율 표기가 없어 <b>1:1 임시 적용</b>했어요 (제조사 확인 필요).</p>' : '') +
      '<div class="kv-list">' +
        '<div class="kv"><span class="k">배합 비율</span><span class="v">' + esc(ratioText) + (r.known ? '' : ' <span class="badge badge-check">확인 필요</span>') + '</span></div>' +
        '<div class="kv"><span class="k">방치 시간</span><span class="v">자연 방치 20~30분<small>' + (plan.isGreyCover ? '뿌리부터 밀착 도포 후 20분 컬러체크 · 30분 종료' : '20분 컬러체크 · 30분 종료') + '</small></span></div>' +
        '<div class="kv"><span class="k">색상표 기준 모발</span><span class="v">' + (plan.line === 'base' ? '새치 30% 헤어' : '아주 밝은 틴트 헤어') + '</span></div>' +
        '<div class="kv"><span class="k">색상표 기준 산화제</span><span class="v">6% (OX6)' + (oxidWarn ? ' <span class="badge badge-warn">결과 다를 수 있음</span>' : '') + '</span></div>' +
      '</div>' +
      '<div class="divider"></div>' +
      '<div class="card-title" style="margin-bottom:8px"><h3 style="font-size:13.5px">산화제</h3>' + (lock9 ? '<span class="hint">🔒 뿌리·두피 보호를 위해 9%는 잠겨 있어요</span>' : '<span class="hint">6%가 색상표 기준</span>') + '</div>' +
      oxidantChipsHTML('diag-oxid', plan.oxidant, lock9) +
      (oxidWarn ? '<p class="fine-print">⚠️ 색상표는 6% 기준이에요. ' + esc(plan.oxidant) + ' 선택 시 결과가 다를 수 있고 세부 용도는 제조사 확인 필요예요.</p>' : '') +
      '<div class="divider"></div>' +
      '<div class="card-title" style="margin-bottom:8px"><h3 style="font-size:13.5px">총량 고정 역산</h3><span class="hint">과다계량 · 흐름 방지</span></div>' +
      totalChipsHTML('diag-total', plan.totalG) +
      '<p class="fine-print">목표 총량을 고르면 공식 비율로 1제·2제를 역산해요.' + (r.known ? ' (예: 13레벨 · 60g → 1제 15g + 2제 45g)' : '') + '</p>' +
      '</section>';
  }

  function zonesHTML(plan) {
    const skuCode = plan.sku.code, reqLevel = plan.reqLevel;
    const lengthLevel = plan.lengthLevel;
    const calcLevel = plan.currentLevel;
    const rootCtx = !!plan.rootCtx;
    const two = !!plan.twoStage; // 뿌리 원래 색 맞춤 + 2cm 초과 → ① 중간 띠 → ② 뿌리
    const endLevel = lengthLevel != null ? lengthLevel : calcLevel;
    const endBasis = lengthLevel != null ? ' (기염색 기장 ' + lengthLevel + '레벨 기준)' : '';
    let endCode = skuCode, endNote = '';
    if (endLevel > reqLevel) {
      endCode = pickShadeCode(plan.tone.id, Math.min(endLevel, reqLevel + 1)) || skuCode;
      endNote = '끝은 이미 목표보다 밝아요 — 같은 톤 ' + endCode + '로 톤다운.' + endBasis;
    } else if (endLevel < reqLevel) {
      endNote = '끝은 목표보다 어두워요 — 같은 처방으로 마지막에 도포. 도포 시간 차이는 제조사 확인 필요.' + endBasis;
    } else {
      endNote = '끝도 같은 처방으로 마지막에 도포.' + endBasis;
    }
    const rootZone = {
      name: '뿌리 · 신생모', badge: two ? '②' : '①', main: skuCode,
      tip: two
        ? '① 중간 띠 다음에 도포 · 두피에서 1cm 띄워 도포 · 체온으로 먼저 발색돼요.'
        : (rootCtx && plan.isGreyCover ? '뿌리부터 밀착 도포 · 체온으로 먼저 발색돼요.' : '두피에서 1cm 띄워 도포 · 체온으로 먼저 발색돼요.')
    };
    const midZone = {
      name: '중간 · 기염색', badge: two ? '①' : '②', main: skuCode,
      tip: two
        ? '먼저 도포 · 두피 1cm 띄우고 중간 띠부터 (타이머 ① 중간 띠 → ② 뿌리).'
        : '뿌리 도포 후 남은 시간에 맞춰 · 경계선 겹침 금지(띠 방지).'
    };
    const endZone = { name: '끝 · 기염색 기장', badge: '③', main: endCode, tip: endNote };
    function zcard(z) {
      const zs = SKU_BY[z.main];
      return '<div class="zone-card" data-zone-badge="' + esc(z.badge) + '"><div class="z-head"><strong>' + esc(z.name) + '</strong><span class="badge badge-plum z-badge">' + esc(z.badge) + '</span></div>' +
        '<div class="z-body"><b>' + esc(z.main) + '</b>' + (zs && zs.level != null ? ' · ' + zs.level + '호' : '') + ' — ' + esc(z.tip) + '</div></div>';
    }
    if (rootCtx) {
      // v3.1: 뿌리 염색 결과는 뿌리 섹션만 기본 표시 · 중간·끝 안내는 <details> 접힘
      const orderLine = two
        ? '<div class="zone-order"><span class="badge badge-plum">① 중간 띠</span><span class="z-arrow">→</span><span class="badge badge-plum">② 뿌리</span><span class="z-arrow">→</span><span class="badge badge-plum">③ 끝</span><span class="hint">타이머 단계와 같은 순서</span></div>'
        : '';
      return '<section class="card zones-card " data-root-collapsed="1" data-two-stage="' + (two ? '1' : '0') + '">' +
        '<div class="card-title"><h3>뿌리 · 중간 · 끝 분리</h3><span class="hint">뿌리 염색 · 도포 순서</span></div>' +
        orderLine +
        '<div class="zone-grid zone-grid-root">' + zcard(rootZone) + '</div>' +
        '<details class="zone-details"><summary>' + (two ? '① 중간 띠 · ③ 끝 안내 펼쳐 보기' : '중간 · 끝 안내 펼쳐 보기') + '</summary>' +
          '<div class="zone-grid zone-grid-more">' + zcard(midZone) + zcard(endZone) + '</div></details>' +
        '<div class="zone-order-note"><span class="badge badge-check">도포 순서: 현장 참고 / 제조사·원장님 확인 필요</span></div>' +
        '</section>';
    }
    return '<section class="card zones-card"><div class="card-title"><h3>뿌리 · 중간 · 끝 분리</h3><span class="hint">도포 순서</span></div><div class="zone-grid">' +
      zcard(rootZone) + zcard(midZone) + zcard(endZone) + '</div></section>';
  }

  /* ---------------------------------------------------------
     7. 타이머
  --------------------------------------------------------- */
  function timerCardHTML(twoStage, greyLong) {
    return '<section class="card timer-card" data-twostage="' + (twoStage ? '1' : '0') + '">' +
      (greyLong ? '<div class="callout callout-info" style="margin-bottom:10px"><span class="c-ico">🖌️</span><div><b class="callout-title">새치 커버 · 뿌리부터 밀착 도포</b>2cm를 넘어도 새치 커버는 중간 띠를 먼저 바르지 않고 뿌리부터 밀착 도포한 뒤 <b>일반 20~30분 타이머</b>로 진행해요. <span class="badge badge-check">도포 순서: 현장 참고 / 제조사·원장님 확인 필요</span></div></div>' : '') +
      '<div class="timer-label t-label">컬러체크까지</div>' +
      '<div class="timer-time t-time">20:00</div>' +
      '<div class="timer-sub t-sub">자연 방치 20~30분 · 20분에 컬러 체크 · 30분 종료</div>' +
      '<div class="timer-marks t-marks"></div>' +
      (twoStage ? '<div class="gap-row"><span class="hint" style="font-size:11.5px;color:var(--ink-3)">① 중간 띠 후 뿌리 도포까지</span>' +
        [5, 10, 15].map(function (m) { return '<button type="button" class="chip' + (timer.gapMin === m ? ' is-active' : '') + '" style="height:30px;font-size:12px;padding:0 10px" data-act="gap-set" data-v="' + m + '">' + m + '분</button>'; }).join('') +
        '<span class="badge badge-check">도포 순서: 현장 참고 / 제조사·원장님 확인 필요</span></div>' : '') +
      '<div class="timer-btns"><button type="button" class="btn btn-primary btn-sm t-toggle" data-act="timer-toggle">시작</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-act="timer-reset">리셋</button></div>' +
      '</section>';
  }
  function mmss(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }
  function elapsedMs() { return timer.acc + (timer.running && timer.startAt ? Date.now() - timer.startAt : 0); }
  function timerView() {
    const e = elapsedMs();
    const gapMs = timer.gapMin * 60000;
    const M20 = 20 * 60000, M30 = 30 * 60000;
    const marks = [];
    if (timer.twoStage) {
      marks.push({ k: 'gap', label: '① 중간 띠', done: e >= gapMs, on: timer.twoStage && e < gapMs });
      marks.push({ k: 'stage2', label: '② 뿌리 도포', done: e >= gapMs, on: e >= gapMs && e < M20 });
    }
    marks.push({ k: 'm20', label: '20분 컬러체크', done: e >= M20, on: e >= M20 && e < M30 });
    marks.push({ k: 'm30', label: '30분 종료', done: e >= M30, on: e >= M30 });
    let label, time, sub, cls = '';
    if (timer.twoStage && e < gapMs) {
      label = '① 중간 띠 먼저 — 뿌리 도포까지'; time = mmss(gapMs - e);
      sub = '두피 1cm 띄우고 중간 띠 도포 → 이후 뿌리 도포';
    } else if (e < M20) {
      label = '컬러체크까지'; time = mmss(M20 - e); sub = '자연 방치 20~30분 · 20분에 컬러 체크';
    } else if (e < M30) {
      label = '지금 컬러 체크!'; time = mmss(M30 - e); sub = '컬러 체크 후 30분에 종료하세요'; cls = 'is-alert';
    } else {
      label = '종료!'; time = '00:00'; sub = '애프터 샴푸 → 마무리'; cls = 'is-done';
    }
    return { label: label, time: time, sub: sub, cls: cls, marks: marks, e: e, active: e > 0 || timer.running };
  }
  function timerToggle() {
    if (timer.running) { timer.acc = elapsedMs(); timer.running = false; timer.startAt = null; }
    else { timer.startAt = Date.now(); timer.running = true; if (!timer.acc) timer.fired = {}; }
    updateTimerUI();
  }
  function timerReset() { timer.running = false; timer.startAt = null; timer.acc = 0; timer.fired = {}; updateTimerUI(); }
  function updateTimerUI() {
    const v = timerView();
    const cards = $$('.timer-card');
    if (!cards.length) return;
    cards.forEach(function (c) {
      c.classList.toggle('is-alert', v.cls === 'is-alert');
      c.classList.toggle('is-done', v.cls === 'is-done');
      const l = $('.t-label', c), t = $('.t-time', c), s = $('.t-sub', c), m = $('.t-marks', c), b = $('.t-toggle', c);
      if (l) l.textContent = v.label;
      if (t) t.textContent = v.time;
      if (s) s.textContent = v.sub;
      if (m) m.innerHTML = v.marks.map(function (mk) {
        return '<span class="timer-mark' + (mk.done ? ' is-done' : mk.on ? ' is-on' : '') + '">' + (mk.done ? '✓ ' : '') + esc(mk.label) + '</span>';
      }).join('');
      if (b) b.textContent = timer.running ? '일시정지' : (v.e > 0 ? '계속' : '시작');
    });
  }
  function checkTimerAlerts() {
    const e = elapsedMs();
    if (!(timer.running || e > 0)) return;
    const gapMs = timer.gapMin * 60000;
    const M20 = 20 * 60000, M30 = 30 * 60000;
    const alerts = [];
    if (timer.twoStage && e >= gapMs && !timer.fired.gap) { timer.fired.gap = true; alerts.push('② 지금 뿌리 도포! 중간 띠 다음은 뿌리예요'); }
    if (e >= M20 && !timer.fired.m20) { timer.fired.m20 = true; alerts.push('20분 컬러 체크! 발색을 확인하세요'); }
    if (e >= M30 && !timer.fired.m30) { timer.fired.m30 = true; alerts.push('30분 종료! 애프터 샴푸로 마무리하세요'); }
    if (alerts.length) { toast(alerts[alerts.length - 1]); vibrate([140, 70, 140]); beep(); updateTimerUI(); }
  }
  function renderTimerGapChips() {
    $$('[data-act="gap-set"]').forEach(function (c) { c.classList.toggle('is-active', Number(c.dataset.v) === timer.gapMin); });
  }

  /* ---------------------------------------------------------
     8. 사진 분석 (후보 3점 · 다점 · 드래그 · 돋보기)
  --------------------------------------------------------- */
  const loupe = { el: null, cv: null, ctx: null, read: null, hideTimer: null };
  function loupeEls() {
    if (loupe.el) return;
    loupe.el = $('#loupe'); loupe.cv = $('#loupeCv'); loupe.read = $('#loupeRead');
    loupe.ctx = loupe.cv ? loupe.cv.getContext('2d') : null;
  }
  function showLoupe(side, nx, ny, clientX, clientY) {
    loupeEls(); if (!loupe.el || !loupe.ctx) return;
    const st = photos[side]; if (!st || !st.has) return;
    clearTimeout(loupe.hideTimer);
    const cw = st.canvas.width, ch = st.canvas.height;
    const L = 96, Z = 2.7, sw = L / Z;
    const sx = clamp(nx * cw - sw / 2, 0, Math.max(0, cw - sw));
    const sy = clamp(ny * ch - sw / 2, 0, Math.max(0, ch - sw));
    loupe.ctx.imageSmoothingEnabled = true;
    loupe.ctx.clearRect(0, 0, L, L);
    loupe.ctx.drawImage(st.canvas, sx, sy, sw, sw, 0, 0, L, L);
    const c = correctedRGB(st, nx, ny);
    const hsl = rgbToHsl(c[0], c[1], c[2]);
    loupe.read.textContent = estimateLevel(hsl.l) + 'LV · ' + rgbToHex(c[0], c[1], c[2]).toUpperCase();
    const size = 108;
    const vw = window.innerWidth, vh = window.innerHeight;
    let left = clamp(clientX - size / 2, 8, Math.max(8, vw - size - 8));
    let top = clientY - size - 34;
    if (top < 8) top = clientY - size - 8;
    if (top < 8) top = Math.min(vh - size - 8, clientY + 34);
    loupe.el.style.left = Math.round(left) + 'px';
    loupe.el.style.top = Math.round(top) + 'px';
    loupe.el.classList.add('is-on');
    loupe.el.setAttribute('aria-hidden', 'false');
  }
  function hideLoupe(soon) {
    loupeEls(); if (!loupe.el) return;
    clearTimeout(loupe.hideTimer);
    const fn = function () { loupe.el.classList.remove('is-on'); loupe.el.setAttribute('aria-hidden', 'true'); };
    if (soon) loupe.hideTimer = setTimeout(fn, 180); else fn();
  }

  function drawCover(ctx, img, cw, ch) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale, dh = ih * scale;
    const dx = -(dw - cw) * 0.5;
    const dy = dh > ch ? -(dh - ch) * 0.35 : -(dh - ch) * 0.5;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }
  function sampleRGBAt(st, nx, ny) {
    const cw = st.canvas.width, ch = st.canvas.height;
    const px = clamp(Math.round(nx * cw), 0, cw - 1);
    const py = clamp(Math.round(ny * ch), 0, ch - 1);
    const r = 4;
    const x0 = Math.max(0, px - r), y0 = Math.max(0, py - r);
    const w = Math.min(cw, px + r + 1) - x0, h = Math.min(ch, py + r + 1) - y0;
    const data = st.ctx.getImageData(x0, y0, w, h).data;
    let R = 0, G = 0, B = 0, n = 0;
    for (let i = 0; i < data.length; i += 4) { R += data[i]; G += data[i + 1]; B += data[i + 2]; n++; }
    return [R / n, G / n, B / n];
  }
  function correctedRGB(st, nx, ny) {
    const rgb = sampleRGBAt(st, nx, ny);
    if (st.gains) {
      const g = st.gains;
      return [clamp(rgb[0] * g[0], 0, 255), clamp(rgb[1] * g[1], 0, 255), clamp(rgb[2] * g[2], 0, 255)];
    }
    return rgb;
  }
  function buildCand(st, kind, nx, ny, raw) {
    let rgb = raw.slice();
    if (st.gains) rgb = [clamp(rgb[0] * st.gains[0], 0, 255), clamp(rgb[1] * st.gains[1], 0, 255), clamp(rgb[2] * st.gains[2], 0, 255)];
    rgb = rgb.map(function (v) { return Math.round(v); });
    const hsl = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    return { kind: kind, x: nx, y: ny, raw: raw, rgb: rgb, hex: rgbToHex(rgb[0], rgb[1], rgb[2]), hsl: hsl, level: estimateLevel(hsl.l) };
  }
  // v3.1 UX5: 채도가 매우 낮고 지나치게 밝은 두피/배경 계열 픽셀을 후보에서 제외
  function isScalpOrBgPixel(r, g, b, l) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const chroma = (mx - mn) / 255;
    if (chroma < 0.08 && l > 180) return true;  // 매우 낮은 채도 + 지나치게 밝은 두피·배경·흰 종이 계열
    if (l > 186 && (mx - mn) < 14) return true;   // 흰 종이 · 밝은 무채색 배경
    return false;
  }
  function computeCandidates(st) {
    const cw = st.canvas.width, ch = st.canvas.height;
    const img = st.ctx.getImageData(0, 0, cw, ch).data;
    let px = [];
    for (let y = 0; y < ch; y += 2) {
      for (let x = 0; x < cw; x += 2) {
        const i = (y * cw + x) * 4;
        const r = img[i], g = img[i + 1], b = img[i + 2];
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        if (l < 8 || l > 228) continue;
        if (isScalpOrBgPixel(r, g, b, l)) continue;
        px.push({ x: x, y: y, r: r, g: g, b: b, l: l });
      }
    }
    if (px.length < 80) {
      // 필터를 유지한 채 중앙 영역만 다시 훑음 (두피·배경이 대부분인 사진)
      px = [];
      for (let y = Math.round(ch * 0.15); y < ch * 0.92; y += 3) {
        for (let x = Math.round(cw * 0.08); x < cw * 0.92; x += 3) {
          const i = (y * cw + x) * 4;
          const r = img[i], g = img[i + 1], b = img[i + 2];
          const l = 0.299 * r + 0.587 * g + 0.114 * b;
          if (l < 8 || l > 228 || isScalpOrBgPixel(r, g, b, l)) continue;
          px.push({ x: x, y: y, r: r, g: g, b: b, l: l });
        }
      }
    }
    if (px.length < 80) {
      px = [];
      for (let y = Math.round(ch * 0.15); y < ch * 0.92; y += 3) {
        for (let x = Math.round(cw * 0.08); x < cw * 0.92; x += 3) {
          const i = (y * cw + x) * 4;
          const r = img[i], g = img[i + 1], b = img[i + 2];
          px.push({ x: x, y: y, r: r, g: g, b: b, l: 0.299 * r + 0.587 * g + 0.114 * b });
        }
      }
    }
    const sorted = px.slice().sort(function (a, b) { return a.l - b.l; });
    function quant(p) { return sorted[Math.max(0, Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1))))].l; }
    const targets = { dark: quant(0.10), mid: quant(0.50), bright: quant(0.90) };
    const chosen = [];
    const cx = cw * 0.5, cy = ch * 0.42;
    const minSep = Math.max(cw, ch) * 0.22;
    ['mid', 'bright', 'dark'].forEach(function (kind) {
      const tl = targets[kind];
      let best = null, bestScore = Infinity;
      for (let k = 0; k < px.length; k++) {
        const p = px[k];
        const dl = Math.abs(p.l - tl);
        if (dl > 3) continue;
        let ok = true;
        for (let c = 0; c < chosen.length; c++) {
          const dx = p.x - chosen[c].x, dy = p.y - chosen[c].y;
          if (dx * dx + dy * dy < minSep * minSep) { ok = false; break; }
        }
        if (!ok) continue;
        const dc = Math.hypot((p.x - cx) * 0.8, p.y - cy);
        const sc = dc + dl * 5;
        if (sc < bestScore) { bestScore = sc; best = p; }
      }
      if (!best) {
        for (let k = 0; k < px.length; k++) {
          const p = px[k];
          const dl = Math.abs(p.l - tl);
          if (dl > 10) continue;
          const dc = Math.hypot((p.x - cx) * 0.8, p.y - cy);
          const sc = dc + dl * 5;
          if (sc < bestScore) { bestScore = sc; best = p; }
        }
      }
      if (!best) best = sorted[Math.floor((kind === 'dark' ? 0.1 : kind === 'mid' ? 0.5 : 0.9) * (sorted.length - 1))];
      chosen.push({ kind: kind, x: best.x, y: best.y, raw: [best.r, best.g, best.b] });
    });
    const out = { bright: null, mid: null, dark: null };
    chosen.forEach(function (c) { out[c.kind] = buildCand(st, c.kind, c.x / cw, c.y / ch, c.raw); });
    st.cands = out;
    return out;
  }
  function refreshCandsForGains(st) {
    if (!st.cands) return;
    ['bright', 'mid', 'dark'].forEach(function (k) {
      const c = st.cands[k]; if (!c) return;
      st.cands[k] = buildCand(st, c.kind, c.x, c.y, c.raw);
    });
  }
  function nearestSku(rgb) {
    let best = null, bestD = Infinity;
    SKUS.forEach(function (s) {
      if (s.code === 'CL13') return;
      const d = deltaE(rgb, hexToRgb(s.hex));
      if (d < bestD) { bestD = d; best = s; }
    });
    return best;
  }
  function ptsSnapshot(st) { return st.points.map(function (p) { return { id: p.id, x: p.x, y: p.y, kind: p.kind || 'manual' }; }); }
  function pushUndo(st) { st.undoStack.push(ptsSnapshot(st)); if (st.undoStack.length > 20) st.undoStack.shift(); }
  function syncActiveCand(st) {
    st.activeCand = null;
    if (st.points.length === 1 && st.cands) {
      const p = st.points[0];
      ['bright', 'mid', 'dark'].forEach(function (k) {
        const c = st.cands[k];
        if (c && Math.abs(c.x - p.x) < 0.01 && Math.abs(c.y - p.y) < 0.01) st.activeCand = k;
      });
    }
  }
  function applyAnalysisToDiag(side) {
    const st = photos[side];
    if (!st.last) return;
    const hsl = st.last.hsl;
    const d = state.diag;
    if (side === 'current') {
      if (d.cur.source === 'designer') return;
      d.cur.source = 'photo';
      d.cur.level = st.last.level;
      d.cur.undertone = estimateUndertone(hsl);
      d.cur.family = familyFromUndertone(d.cur.undertone);
    } else {
      if (d.tgt.source === 'designer') return;
      const best = nearestSku(st.last.rgb);
      d.tgt.source = 'photo';
      d.tgt.forcedCode = null;
      // v3.1: 전(前)·후(後) 같은 밝기 기준(estimateLevel)으로 통일 — 계열·대표 SKU만 ΔE 로 참고 제안
      d.tgt.level = st.last.level;
      if (best) {
        d.tgt.photoSku = best.code;
        d.tgt.family = familyFromTone(best.toneId) || d.tgt.family || 'NB';
      } else {
        d.tgt.family = d.tgt.family || 'NB';
      }
    }
  }
  // v3.1 UX1: 디자이너가 직접 고른 뒤 사진 분석값으로 바로 되돌리기
  function revertToPhoto(side) {
    const st = photos[side];
    if (!st.has || !st.last) { toast('되돌릴 사진 분석값이 없어요'); return; }
    const d = state.diag;
    const hsl = st.last.hsl;
    if (side === 'current') {
      d.cur.source = 'photo';
      d.cur.level = st.last.level;
      d.cur.undertone = estimateUndertone(hsl);
      d.cur.family = familyFromUndertone(d.cur.undertone);
    } else {
      const best = nearestSku(st.last.rgb);
      d.tgt.source = 'photo';
      d.tgt.forcedCode = null;
      d.tgt.level = st.last.level;
      if (best) {
        d.tgt.photoSku = best.code;
        d.tgt.family = familyFromTone(best.toneId) || d.tgt.family || 'NB';
      }
    }
    refreshAll();
    toast((side === 'current' ? '현재 머리' : '원하는 머리') + ' · 사진 분석값 ' + st.last.level + '레벨로 되돌렸어요');
  }
  function applyPhotoPoints(side) {
    const st = photos[side];
    if (!st.has) return;
    if (!st.points.length) {
      st.last = null;
      updatePhotoUI(side);
      renderDiagDynamic();
      return;
    }
    const singleCand = st.activeCand && st.points.length === 1 && st.points[0].kind === st.activeCand && st.cands && st.cands[st.activeCand];
    if (singleCand) {
      // 후보 3점에서 고른 경우: 칩에 표시된 후보 색·레벨과 정확히 일치시킴
      const cc = st.cands[st.activeCand];
      st.points[0].rgb = cc.rgb.slice(); st.points[0].hex = cc.hex;
      st.last = { rgb: cc.rgb.slice(), hex: cc.hex, hsl: cc.hsl, level: cc.level };
    } else {
      let R = 0, G = 0, B = 0;
      st.points.forEach(function (p) {
        const c = correctedRGB(st, p.x, p.y);
        p.rgb = c; p.hex = rgbToHex(c[0], c[1], c[2]);
        R += c[0]; G += c[1]; B += c[2];
      });
      const n = st.points.length;
      const rgb = [Math.round(R / n), Math.round(G / n), Math.round(B / n)];
      const hsl = rgbToHsl(rgb[0], rgb[1], rgb[2]);
      st.last = { rgb: rgb, hex: rgbToHex(rgb[0], rgb[1], rgb[2]), hsl: hsl, level: estimateLevel(hsl.l) };
    }
    applyAnalysisToDiag(side);
    updatePhotoUI(side);
    renderDiagDynamic();
  }
  function selectCand(side, kind) {
    const st = photos[side];
    if (!st.has) { toast('먼저 사진을 올려 주세요'); return; }
    const c = st.cands && st.cands[kind]; if (!c) return;
    pushUndo(st);
    st.points = [{ id: st.pid++, x: c.x, y: c.y, kind: kind }];
    st.activeCand = kind;
    applyPhotoPoints(side);
    const overridden = (side === 'current' && state.diag.cur.source === 'designer') || (side === 'target' && state.diag.tgt.source === 'designer');
    toast((kind === 'bright' ? '밝은 곳' : kind === 'mid' ? '중간' : '어두운 곳') + ' 후보 ' + c.level + '레벨 선택' + (overridden ? ' · 디자이너 선택값은 유지돼요' : ''));
  }
  function deletePoint(side, id) {
    const st = photos[side]; if (!st.has) return;
    const idx = st.points.findIndex(function (p) { return p.id === id; });
    if (idx < 0) return;
    pushUndo(st);
    st.points.splice(idx, 1);
    syncActiveCand(st);
    applyPhotoPoints(side);
    toast(st.points.length ? '점을 하나 삭제했어요' : '점을 모두 지웠어요 — 사진을 탭하거나 후보를 고르세요');
  }
  function undoPhoto(side) {
    const st = photos[side]; if (!st.has) return;
    if (!st.undoStack.length) { toast('되돌릴 점이 없어요'); return; }
    st.points = st.undoStack.pop();
    syncActiveCand(st);
    applyPhotoPoints(side);
    toast('직전 상태로 되돌렸어요');
  }
  function loadPhotoTo(side, file) {
    if (!file) return;
    if (file.type && file.type.indexOf('image/') !== 0) { toast('이미지 파일(JPG·PNG 등)만 올릴 수 있어요'); return; }
    const st = photos[side];
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      drawCover(st.ctx, img, PHOTO_W, PHOTO_H);
      URL.revokeObjectURL(url);
      st.has = true; st.points = []; st.gains = null; st.calibrating = false; st.last = null;
      st.undoStack = []; st.activeCand = null; st.pid = 1; st.draggingId = null;
      st.canvas.hidden = false;
      $('#drop-' + side).classList.add('has-photo');
      $('#reset-' + side).hidden = false;
      const wb = $('[data-act="photo-white"][data-side="' + side + '"]'); if (wb) wb.classList.remove('is-on');
      computeCandidates(st);
      const mid = st.cands && st.cands.mid;
      if (mid) {
        st.points = [{ id: st.pid++, x: mid.x, y: mid.y, kind: 'mid' }];
        st.activeCand = 'mid';
      }
      applyPhotoPoints(side);
      const overridden = (side === 'current' && state.diag.cur.source === 'designer') || (side === 'target' && state.diag.tgt.source === 'designer');
      toast(overridden
        ? '사진은 참고용으로 읽었어요 · 디자이너 선택값이 계속 우선 적용돼요'
        : (side === 'current' ? '현재 머리 사진을 읽었어요 · 후보 3점 중 하나를 고르거나 직접 탭해 보세요' : '원하는 머리 사진을 읽었어요 · 후보 3점 중 하나를 고르거나 직접 탭해 보세요'));
    };
    img.onerror = function () { URL.revokeObjectURL(url); toast('사진을 불러오지 못했어요. 다른 사진을 선택해 주세요.'); };
    img.src = url;
  }
  function dotsHTML(side) {
    const st = photos[side];
    let h = '';
    if (st.has && st.cands) {
      ['bright', 'mid', 'dark'].forEach(function (k) {
        const c = st.cands[k]; if (!c) return;
        const label = k === 'bright' ? '빛' : k === 'mid' ? '중간' : '그림자';
        h += '<button type="button" class="cand-dot k-' + k + (st.activeCand === k ? ' is-active' : '') + '" data-act="cand-pick" data-side="' + side + '" data-cand="' + k + '" style="left:' + (c.x * 100).toFixed(1) + '%;top:' + (c.y * 100).toFixed(1) + '%" aria-label="' + label + ' 후보 ' + c.level + '레벨">' +
          '<i style="background:' + c.hex + '"></i><span>' + label + '</span></button>';
      });
    }
    st.points.forEach(function (p, i) {
      const col = p.hex || '#888888';
      h += '<button type="button" class="photo-dot' + (p.id === st.draggingId ? ' is-dragging' : '') + '" data-id="' + p.id + '" style="left:' + (p.x * 100).toFixed(1) + '%;top:' + (p.y * 100).toFixed(1) + '%;background:' + col + '" aria-label="' + (i + 1) + '번 샘플 점 · 끌어서 이동">' + (i + 1) + '</button>';
    });
    return h;
  }
  function updateDots(side) {
    const dots = $('#dots-' + side);
    if (dots) dots.innerHTML = dotsHTML(side);
  }
  function updatePhotoUI(side) {
    const st = photos[side];
    updateDots(side);
    const candBox = $('#cands-' + side);
    if (candBox) {
      if (!st.has || !st.cands) candBox.innerHTML = '';
      else {
        const defs = [['bright', '밝은 곳'], ['mid', '중간'], ['dark', '어두운 곳']];
        candBox.innerHTML = defs.map(function (dd) {
          const c = st.cands[dd[0]]; if (!c) return '';
          return '<button type="button" class="cand-chip' + (st.activeCand === dd[0] ? ' is-active' : '') + '" data-act="cand-pick" data-side="' + side + '" data-cand="' + dd[0] + '"><i style="background:' + c.hex + '"></i>' + dd[1] + ' <b>' + c.level + 'LV</b></button>';
        }).join('');
      }
    }
    const ptRow = $('#ptrow-' + side);
    if (ptRow) {
      if (!st.has) ptRow.innerHTML = '';
      else {
        const chips = st.points.map(function (p, i) {
          const lv = p.rgb ? estimateLevel(rgbToHsl(p.rgb[0], p.rgb[1], p.rgb[2]).l) : '–';
          return '<button type="button" class="pt-chip" data-act="pt-del" data-side="' + side + '" data-id="' + p.id + '" aria-label="' + (i + 1) + '번 점 삭제"><i style="background:' + (p.hex || '#888') + '"></i>' + ['①', '②', '③', '④', '⑤'][i] + ' ' + lv + 'LV <b>×</b></button>';
        }).join('');
        ptRow.innerHTML = chips + '<button type="button" class="mini-btn pt-undo" data-act="photo-undo" data-side="' + side + '"' + (st.undoStack.length ? '' : ' disabled') + '>↩ 되돌리기</button>' +
          (st.points.length ? '<span class="pt-hint">원을 끌어 이동</span>' : '<span class="pt-hint">사진을 탭하거나 후보를 고르세요</span>');
      }
    }
    const chip = $('#chip-' + side), rt = $('#rt-' + side);
    if (!chip || !rt) return;
    const d = state.diag;
    const dsel = side === 'current' ? d.cur : d.tgt;
    const fam = FAM_BY[dsel.family] || FAM_BY.NB;
    if (!st.has && dsel.source !== 'designer') {
      chip.style.background = 'var(--bg-2)';
      rt.innerHTML = side === 'current' ? '사진을 올리면 <b>밝기 레벨</b>과 <b>언더톤</b>을 읽어요.' : '사진을 올리거나 아래에서 <b>디자이너 선택</b>을 고르세요.';
      return;
    }
    if (dsel.source === 'designer') chip.style.background = fam.dot;
    else if (st.last) chip.style.background = st.last.hex;
    else chip.style.background = 'var(--bg-2)';
    if (dsel.source === 'designer') {
      if (side === 'current') {
        rt.innerHTML = '<b>' + dsel.level + '레벨</b> · ' + esc(fam.label) + ' <span class="src-badge src-designer" style="margin-left:2px">디자이너 선택값 적용 중</span><br><span style="color:var(--ink-3)">사진 분석값보다 우선 적용' + (st.last ? ' · 사진 분석 ' + st.last.level + 'LV는 참고값' : '') + '</span>';
      } else {
        const pv = previewSkuFor(fam.id, dsel.level);
        rt.innerHTML = '<b>' + dsel.level + '레벨</b> · ' + esc(fam.label) + (pv ? ' → <b>' + esc(pv.code) + '</b>' : '') + ' <span class="src-badge src-designer" style="margin-left:2px">디자이너 선택값 적용 중</span><br><span style="color:var(--ink-3)">사진 분석값보다 우선 적용' + (st.last ? ' · 사진 분석 ' + st.last.level + 'LV는 참고값' : '') + '</span>';
      }
      return;
    }
    if (!st.last) {
      chip.style.background = 'var(--bg-2)';
      if (side === 'current') rt.innerHTML = '<b>' + dsel.level + '레벨</b> · ' + esc(UNDERTONE[dsel.undertone].label) + ' <span class="src-badge src-none" style="margin-left:2px">사진 분석값 없음</span>';
      else rt.innerHTML = '<b>' + dsel.level + '레벨</b> · ' + esc(fam.label) + ' <span class="src-badge src-none" style="margin-left:2px">사진 분석값 없음</span>';
      return;
    }
    const nPts = st.points.length;
    const chosenTxt = st.activeCand ? { bright: '밝은 곳', mid: '중간', dark: '어두운 곳' }[st.activeCand] : null;
    const avgTxt = chosenTxt ? ('<b>' + chosenTxt + ' 후보</b>') : ('<b>' + nPts + '곳 평균</b>');
    if (side === 'current') {
      rt.innerHTML = avgTxt + ' · 밝기 <b>' + st.last.level + '레벨</b> · ' + esc(UNDERTONE[dsel.undertone].label) + ' <span class="src-badge src-photo" style="margin-left:2px">사진 분석값 제안</span>' +
        (st.gains ? ' · 흰 종이 보정' : '');
    } else {
      // v3.2: 사진 분석 카드에는 추정 제품명(코드) 없이 추정 레벨·색감만 표시 — 추천 1순위 제품명과 충돌하지 않게
      rt.innerHTML = avgTxt + ' · 추정 <b>' + st.last.level + '레벨</b> · ' + esc(fam.label) + ' <span class="src-badge src-photo" style="margin-left:2px">사진 분석값 제안</span>' + (st.gains ? ' · 보정' : '');
    }
  }
  function bindDots(side) {
    const st = photos[side];
    const dotsEl = $('#dots-' + side);
    if (!dotsEl) return;
    let drag = null;
    dotsEl.addEventListener('pointerdown', function (e) {
      const dot = e.target.closest('.photo-dot');
      if (!dot || !st.has) return;
      e.preventDefault();
      const id = Number(dot.dataset.id);
      const pt = st.points.find(function (p) { return p.id === id; });
      if (!pt) return;
      pushUndo(st);
      drag = { id: id, pid: e.pointerId };
      try { dotsEl.setPointerCapture(e.pointerId); } catch (err) {}
      pt.kind = 'manual';
      st.activeCand = null;
      st.draggingId = id;
      showLoupe(side, pt.x, pt.y, e.clientX, e.clientY);
      updateDots(side);
    });
    dotsEl.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.pid) return;
      const rect = st.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      e.preventDefault();
      const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      const pt = st.points.find(function (p) { return p.id === drag.id; });
      if (!pt) return;
      pt.x = nx; pt.y = ny;
      showLoupe(side, nx, ny, e.clientX, e.clientY);
      applyPhotoPoints(side);
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.pid) return;
      drag = null;
      st.draggingId = null;
      try { dotsEl.releasePointerCapture(e.pointerId); } catch (err) {}
      hideLoupe(true);
      updateDots(side);
    }
    dotsEl.addEventListener('pointerup', endDrag);
    dotsEl.addEventListener('pointercancel', endDrag);
  }
  function initPhoto(side) {
    const st = photos[side];
    st.canvas = $('#cv-' + side);
    if (!st.canvas) return;
    st.canvas.width = PHOTO_W; st.canvas.height = PHOTO_H;
    st.ctx = st.canvas.getContext('2d', { willReadFrequently: true });
    const canvas = st.canvas;
    let pick = null;
    function norm(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: clamp((e.clientX - rect.left) / rect.width, 0, 1), y: clamp((e.clientY - rect.top) / rect.height, 0, 1) };
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (!st.has) return;
      e.preventDefault();
      const n = norm(e);
      pick = { pid: e.pointerId, x: n.x, y: n.y };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      showLoupe(side, n.x, n.y, e.clientX, e.clientY);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!pick || e.pointerId !== pick.pid) return;
      const n = norm(e);
      pick.x = n.x; pick.y = n.y;
      showLoupe(side, n.x, n.y, e.clientX, e.clientY);
    });
    function finishPick(e) {
      if (!pick || e.pointerId !== pick.pid) return;
      const n = norm(e);
      pick = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      hideLoupe(true);
      if (st.calibrating) {
        const ref = sampleRGBAt(st, n.x, n.y);
        st.gains = [245 / Math.max(1, ref[0]), 245 / Math.max(1, ref[1]), 245 / Math.max(1, ref[2])].map(function (v) { return clamp(v, 0.5, 2.2); });
        st.calibrating = false;
        const btn = $('[data-act="photo-white"][data-side="' + side + '"]'); if (btn) btn.classList.remove('is-on');
        refreshCandsForGains(st);
        toast('흰 종이 기준으로 화이트밸런스를 맞췄어요');
        applyPhotoPoints(side);
        return;
      }
      pushUndo(st);
      st.points.push({ id: st.pid++, x: n.x, y: n.y, kind: 'manual' });
      if (st.points.length > 5) st.points.shift();
      st.activeCand = null;
      applyPhotoPoints(side);
    }
    canvas.addEventListener('pointerup', finishPick);
    canvas.addEventListener('pointercancel', function (e) { if (pick && e.pointerId === pick.pid) { pick = null; hideLoupe(true); } });
    bindDots(side);
  }

  /* ---------------------------------------------------------
     9. 통합 진단 렌더링
  --------------------------------------------------------- */
  function nightModeOn() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; }
  }
  function bannersHTML() {
    let h = '';
    if (nightModeOn() && !state.nightDismissed) {
      h += '<div class="banner banner-warn"><span>🌙</span><div><strong>기기 야간 모드가 켜져 있어요</strong>색이 실제와 다르게 보여요. 스와치·사진 색을 정확히 보려면 야간 모드와 저조도를 꺼 주세요.</div><button type="button" class="b-x" data-act="dismiss-night" aria-label="닫기">✕</button></div>';
    }
    return h;
  }
  function renderDiagBanners() {
    const b = $('#diagBanners'); if (b) b.innerHTML = bannersHTML();
  }
  const HOME_STRIP = ['B9-NB', 'B8-GB', 'B7-OB', 'B7-ID', 'B7-FG', 'B7-MG', 'B7-RS', 'B7-VR', '11-CB', '9-MB', '11-10', '9-11', '13-13', '9-20', '9-55', '9-60', '9-31', '9-34', 'Black', 'CL13'];
  function renderStrip(el, list) {
    if (!el) return;
    el.innerHTML = list.map(function (code) {
      const s = SKU_BY[code], t = TONE_BY_ID[s.toneId];
      return '<button type="button" class="strip-item" data-act="atlas-open" data-code="' + esc(code) + '">' +
        swatchHTML(code, { label: s.level != null ? (s.level + '호') : code }) +
        '<b>' + esc(code) + ' ' + esc(t.name) + '</b><span>' + esc(LINES[s.line].name.replace(' TONE', '')) + ' · ' + (s.level != null ? s.level + '레벨' : '단일') + '</span></button>';
    }).join('');
  }
  function renderSub() {
    const box = $('#diagSub'); if (!box) return;
    const d = state.diag;
    $$('.area-card').forEach(function (c) { c.classList.toggle('is-active', c.dataset.v === d.area); });
    if (!d.area) { box.innerHTML = ''; return; }
    const subs = d.area === 'full'
      ? [['up', '톤업', '더 밝은 컬러로 올려요'], ['down', '톤다운', '더 어둡거나 같은 레벨로']]
      : [['match', '원래 색 맞춤', '자란 뿌리를 기존 컬러에 맞춰요'], ['grey', '새치 커버', '새치를 BASE 톤으로 덮어요']];
    box.innerHTML = '<div class="sub-title">' + (d.area === 'full' ? '전체 염색 방향' : '뿌리 염색 목적') + '</div><div class="sub-grid">' +
      subs.map(function (s) {
        return '<button type="button" class="sub-card' + (d.sub === s[0] ? ' is-active' : '') + '" data-act="diag-sub" data-v="' + s[0] + '"><span><b>' + s[1] + '</b><small>' + s[2] + '</small></span><span class="opt-radio"></span></button>';
      }).join('') + '</div>';
  }
  function lvButtonsHTML(side, curLv, undertone) {
    let h = '<div class="lv-grid" role="group" aria-label="' + (side === 'current' ? '현재 머리' : '원하는 머리') + ' 레벨 선택">';
    for (let lv = 3; lv <= 13; lv++) {
      const hex = hairHex(lv, undertone || 'neutral');
      const c = hexToRgb(hex);
      const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
      const fg = lum > 150 ? '#1C1A18' : '#FFFFFF';
      h += '<button type="button" class="lv-pick' + (lv === curLv ? ' is-active' : '') + '" data-act="diag-level" data-side="' + side + '" data-v="' + lv + '" style="background:' + hex + ';color:' + fg + '" aria-label="' + lv + '레벨">' + lv + '</button>';
    }
    return h + '</div>';
  }
  function famButtonsHTML(side, curFam) {
    return '<div class="fam-grid">' + FAMILIES.map(function (f) {
      return '<button type="button" class="fam-pick' + (f.id === curFam ? ' is-active' : '') + '" data-act="diag-family" data-side="' + side + '" data-v="' + f.id + '" title="' + esc(f.label) + ' (' + esc(f.code) + ')" aria-label="' + esc(f.label) + ' ' + esc(f.code) + '">' +
        '<i style="background:' + f.dot + '"></i><span class="fam-name">' + esc(f.label) + '</span><small>' + esc(f.code) + '</small></button>';
    }).join('') + '</div>';
  }
  function designerColHTML(side) {
    const d = state.diag;
    const isCur = side === 'current';
    const sel = isCur ? d.cur : d.tgt;
    const fam = FAM_BY[sel.family] || FAM_BY.NB;
    const badge = sel.source === 'designer'
      ? '<span class="src-badge src-designer">디자이너 선택값 적용 중</span>'
      : sel.source === 'photo'
        ? '<span class="src-badge src-photo">사진 분석값 제안 중</span>'
        : '<span class="src-badge src-none">직접 선택 전</span>';
    const hint = sel.source === 'designer' ? '이 값이 항상 사진 분석보다 우선해요' : '칩을 누르면 이 값이 최우선으로 적용돼요';
    const st = photos[side];
    // v3.1 UX1: 디자이너가 직접 고른 뒤 사진 분석값이 있으면 바로 되돌리기 버튼
    const revertBtn = (sel.source === 'designer' && st && st.has && st.last)
      ? '<button type="button" class="mini-btn dc-revert" data-act="diag-revert" data-side="' + side + '">↩ 사진 값으로 되돌리기 <small>사진 분석 ' + st.last.level + '레벨</small></button>'
      : '';
    return '<div class="dc-head">' +
        '<span class="dc-title"><i>' + (isCur ? '1' : '2') + '</i>' + (isCur ? '현재 머리 (전)' : '원하는 머리 (후)') + '</span>' + badge +
      '</div>' +
      '<div class="dc-label">레벨 <small>3~13</small></div>' + lvButtonsHTML(side, sel.level, isCur ? sel.undertone : fam.undertone) +
      '<div class="dc-label">색감 <small>VENEL 카탈로그 계열</small></div>' + famButtonsHTML(side, fam.id) +
      '<div class="dc-sel">선택: ' + sel.level + '레벨 · ' + esc(fam.label) + '(' + esc(fam.code) + ')</div>' +
      revertBtn +
      '<div class="dc-label" style="margin-top:4px"><small>' + hint + '</small></div>';
  }
  function renderDesignerCols() {
    const c = $('#designer-current'), t = $('#designer-target');
    if (!c || !t) return;
    c.className = 'designer-col' + (state.diag.cur.source === 'designer' ? ' is-designer' : '');
    t.className = 'designer-col' + (state.diag.tgt.source === 'designer' ? ' is-designer' : '');
    c.innerHTML = designerColHTML('current');
    t.innerHTML = designerColHTML('target');
    const meta = $('#hairMeta');
    if (meta) {
      const d = state.diag;
      if (d.area === 'full') {
        meta.innerHTML = '<div class="hair-meta-row"><div class="dc-label">모발 이력 <small>리프트·탈색 필요 계산 기준</small></div><div class="chip-row">' +
          Object.keys(HISTORY).map(function (k) { return '<button type="button" class="chip' + (d.cur.history === k ? ' is-active' : '') + '" data-act="diag-history" data-v="' + k + '">' + esc(HISTORY[k].sub) + '</button>'; }).join('') + '</div>' +
          '<div class="dc-label" style="margin-top:12px">새치 비율 <small>BASE 색상표는 새치 30% 기준</small></div><div class="chip-row">' +
          Object.keys(GREY).map(function (k) { return '<button type="button" class="chip' + (d.cur.grey === k ? ' is-active' : '') + '" data-act="diag-grey" data-v="' + k + '">' + esc(GREY[k].label) + ' <small>' + GREY[k].sub + '</small></button>'; }).join('') + '</div></div>';
      } else if (d.area === 'root') {
        meta.innerHTML = '<p class="fine-print" style="margin-top:12px">뿌리 염색은 <b>자란 뿌리(신생모) 밝기</b>를 위 「현재 머리(전)」 레벨에서 고르고, 기염색 기장은 아래 「뿌리 염색 세부 설정」에서 정해요.</p>';
      } else meta.innerHTML = '';
    }
  }
  function renderRootExtra() {
    const box = $('#rootExtra'); if (!box) return;
    const d = state.diag;
    if (d.area !== 'root') { box.innerHTML = ''; return; }
    let h = '<section class="card root-extra"><div class="card-title"><h3>뿌리 염색 세부 설정</h3><span class="hint">' +
      (d.sub === 'grey' ? '새치 커버 · 30% 기준' : d.sub === 'match' ? '원래 색 맞춤 · 신생모 기준' : '하위 선택을 골라 주세요') + '</span></div>';
    if (d.sub === 'match') {
      h += '<div class="dc-label">뿌리 모발 이력 <small>탈색모 뿌리는 신생모를 버진모 기준으로 계산</small></div><div class="chip-row">' +
        '<button type="button" class="chip' + (d.rootHistory === 'dyed' ? ' is-active' : '') + '" data-act="diag-root-hist" data-v="dyed">염색모 · 기염색 위 새 뿌리</button>' +
        '<button type="button" class="chip' + (d.rootHistory === 'bleach' ? ' is-active' : '') + '" data-act="diag-root-hist" data-v="bleach">탈색모 뿌리</button></div>';
      if (d.rootHistory === 'bleach') h += '<div class="callout callout-warn" style="margin-top:10px"><span class="c-ico">🙋</span><div><b class="callout-title">탈색모 뿌리 — 선배 디자이너 확인</b>자란 뿌리(신생모)는 탈색 이력이 없는 새 머리라 밝기·리프트·탈색 필요를 <b>버진모 기준</b>으로 계산해요. 기염색·탈색 기장의 손상과 색 맞추기 리스크 때문에 선배 디자이너 확인은 유지해요.</div></div>';
    } else if (d.sub === 'grey') {
      h += '<div class="dc-label">새치는 어느 정도 있나요? <small>30% 기준</small></div><div class="chip-row">' +
        '<button type="button" class="chip' + (d.greyAmt !== 'high' ? ' is-active' : '') + '" data-act="diag-greyamt" data-v="low">30% 미만</button>' +
        '<button type="button" class="chip' + (d.greyAmt === 'high' ? ' is-active' : '') + '" data-act="diag-greyamt" data-v="high">30% 이상</button></div>' +
        (d.greyAmt === 'high'
          ? '<div class="callout callout-warn" style="margin-top:10px"><span class="c-ico">🙋</span><div><b class="callout-title">새치 30% 이상 — 선배 디자이너 확인</b>새치가 30% 이상이면 색상표와 결과가 다를 수 있어요. BASE TONE 단독 커버를 우선 권해요.</div></div>'
          : '<div class="callout callout-info" style="margin-top:10px"><span class="c-ico">ℹ️</span><div><b class="callout-title">새치 30% 미만</b>BASE 색상표와 비슷하게 나와요.</div></div>');
    }
    h += '<div class="dc-label" style="margin-top:14px">기염색 기장 밝기 <small>색 맞추기 참고용 · 자란 뿌리 밝기는 위 「현재 머리(전)」 ' + d.cur.level + '레벨</small></div>' +
      lvChipsScrollerHTML('diag-length', d.lengthLevel, 5, 13) +
      '<div class="dc-label" style="margin-top:14px">신생모 길이</div><div class="opt-list opt-list-2">' +
      '<button type="button" class="opt-card' + (d.rootLen === 'short' ? ' is-active' : '') + '" data-act="diag-rootlen" data-v="short"><span><b>1~2cm</b><small>' + (d.sub === 'grey' ? '뿌리부터 밀착 도포 · 일반 20~30분' : '한 번에 뿌리만 도포') + '</small></span><span class="opt-radio"></span></button>' +
      '<button type="button" class="opt-card' + (d.rootLen === 'long' ? ' is-active' : '') + '" data-act="diag-rootlen" data-v="long"><span><b>2cm 초과</b><small>' + (d.sub === 'grey' ? '뿌리부터 밀착 도포 · 일반 20~30분' : '2단계 도포 타이머 사용') + '</small></span><span class="opt-radio"></span></button>' +
      '</div>';
    if (d.sub === 'grey') h += '<div class="callout callout-info" style="margin-top:12px"><span class="c-ico">🖌️</span><div><b class="callout-title">새치 커버 도포 순서</b>두피 1cm 띄우기 없이 <b>뿌리부터 밀착 도포</b>해요. 2cm를 넘어도 「중간 먼저 → 뿌리 나중」 2단계 대신 일반 20~30분 타이머로 진행해요. <span class="badge badge-check">도포 순서: 현장 참고 / 제조사·원장님 확인 필요</span></div></div>';
    else if (d.sub === 'match') h += '<div class="callout callout-info" style="margin-top:12px"><span class="c-ico">⏱️</span><div><b class="callout-title">2단계 도포</b>2cm 초과면 ① 두피 1cm 띄우고 <b>중간 띠 먼저</b> → ② 이후 <b>뿌리 도포</b>. 타이머가 순서대로 알려드려요. <span class="badge badge-check">도포 순서: 현장 참고 / 제조사·원장님 확인 필요</span></div></div>';
    h += '</section>';
    box.innerHTML = h;
  }

  /* ---------------------------------------------------------
     10. 목표 SKU 후보 계산 (1순위 · 2순위)
  --------------------------------------------------------- */
  function famSkuPool(famIds, baseOnly) {
    const seen = {}; const out = [];
    famIds.forEach(function (fid, fi) {
      const fam = FAM_BY[fid]; if (!fam) return;
      fam.tones.forEach(function (tid, ti) {
        (SKUS_BY_TONE[tid] || []).forEach(function (s) {
          if (s.code === 'CL13' || s.level == null) return;
          if (baseOnly && s.line !== 'base') return;
          if (seen[s.code]) return;
          seen[s.code] = 1;
          out.push({ sku: s, famId: fid, famIdx: fi, toneIdx: ti });
        });
      });
    });
    return out;
  }
  function dirOk(lv, curLevel, dir) {
    if (dir === 'up') return lv > curLevel;
    if (dir === 'down') return lv <= curLevel;
    return true;
  }
  // 결과 화면용 간단 미리보기 (방향 필터 없이 계열 내 근접 호수)
  function previewSkuFor(famId, level) {
    const fam = FAM_BY[famId]; if (!fam) return null;
    const pool = famSkuPool([famId], false);
    if (!pool.length) return null;
    let best = null, bd = Infinity;
    pool.forEach(function (x) {
      const d = Math.abs(x.sku.level - level) * 100 + x.toneIdx * 1.5;
      if (d < bd) { bd = d; best = x.sku; }
    });
    return best;
  }
  function resolveTargetContext() {
    const d = state.diag;
    if (!d.area || !d.sub) return null;
    const isRoot = d.area === 'root';
    const rootType = isRoot ? (d.sub === 'grey' ? 'grey' : (d.rootHistory === 'bleach' ? 'bleach' : 'black')) : null;
    const dir = !isRoot ? (d.sub === 'up' ? 'up' : 'down') : null;
    const baseOnly = isRoot && rootType === 'grey';
    const curLevel = d.cur.level;
    const desired = d.tgt.level;
    const famId = FAM_BY[d.tgt.family] ? d.tgt.family : 'NB';
    const fam = FAM_BY[famId];
    const noLighter = dir === 'up' && curLevel >= 13; // v3.1: 13레벨 + 톤업 → 더 밝은 제품 없음
    let adjUsed = false, dirExpanded = false;
    let rank1 = null, rank2 = null;

    const forced = d.tgt.forcedCode && SKU_BY[d.tgt.forcedCode] ? SKU_BY[d.tgt.forcedCode] : null;
    if (forced) {
      const flv = forced.level != null ? forced.level : 99;
      if (!dir || dirOk(flv, curLevel, dir)) {
        rank1 = { sku: forced, famId: familyFromTone(forced.toneId) || famId, famIdx: 0, toneIdx: 0, forced: true };
      }
    }
    if (!rank1 && noLighter) {
      // 13레벨보다 밝은 VENEL 제품이 없다 → 어두운 레벨을 강제 추천하지 않고 13레벨 유지 톤 보정만 제시
      const pool13 = famSkuPool(FAMILIES.map(function (f) { return f.id; }), baseOnly)
        .filter(function (x) { return x.sku.level === 13 && x.sku.code !== 'CL13'; });
      function famPref(x) {
        if (x.famId === famId) return 0;
        const ai = fam.adj.indexOf(x.famId);
        if (ai >= 0) return 1 + ai;
        return x.sku.code === '13-13' ? 5 : x.sku.code === '13-10' ? 6 : 7;
      }
      pool13.sort(function (a, b) { return famPref(a) - famPref(b); });
      if (pool13[0]) rank1 = Object.assign({ keep13: true }, pool13[0]);
      if (pool13[1]) rank2 = Object.assign({ keep13: true }, pool13[1]);
    }
    function score1(x) {
      const lv = x.sku.level;
      let s = Math.abs(lv - desired) * 100;
      if (dir === 'up' && lv < desired) s += 25;
      if (dir === 'down' && lv > desired) s += 25;
      s += x.famIdx * 12;
      s += x.toneIdx * 1.5;
      return s;
    }
    if (!rank1) {
      let pool = famSkuPool([famId], baseOnly);
      if (baseOnly && !pool.length) pool = famSkuPool(['NB'], baseOnly);
      let list = pool.filter(function (x) { return dirOk(x.sku.level, curLevel, dir); });
      if (dir && !list.length) {
        adjUsed = true;
        list = famSkuPool([famId].concat(fam.adj), baseOnly).filter(function (x) { return dirOk(x.sku.level, curLevel, dir); });
      }
      if (dir && !list.length) {
        dirExpanded = true;
        list = famSkuPool(FAMILIES.map(function (f) { return f.id; }), baseOnly).filter(function (x) { return dirOk(x.sku.level, curLevel, dir); });
      }
      if (!list.length) list = famSkuPool(FAMILIES.map(function (f) { return f.id; }), baseOnly);
      list.sort(function (a, b) { return score1(a) - score1(b); });
      if (list.length) rank1 = list[0];
    }
    if (rank1 && !noLighter) {
      const pool2 = famSkuPool([famId].concat(fam.adj), baseOnly);
      let list2 = pool2.filter(function (x) { return x.sku.code !== rank1.sku.code && dirOk(x.sku.level, curLevel, dir); });
      if (!list2.length) list2 = famSkuPool(FAMILIES.map(function (f) { return f.id; }), baseOnly).filter(function (x) { return x.sku.code !== rank1.sku.code && dirOk(x.sku.level, curLevel, dir); });
      if (!list2.length) list2 = famSkuPool(FAMILIES.map(function (f) { return f.id; }), baseOnly).filter(function (x) { return x.sku.code !== rank1.sku.code; });
      function score2(x) {
        const lv = x.sku.level;
        let s = Math.abs(lv - desired) * 100;
        if (dir === 'up' && lv < desired) s += 15;
        if (dir === 'down' && lv > desired) s += 15;
        if (x.famId === famId) s += 30;
        else {
          const ai = fam.adj.indexOf(x.famId);
          s += 45 + (ai >= 0 ? ai * 6 : 30);
        }
        return s;
      }
      list2.sort(function (a, b) { return score2(a) - score2(b); });
      if (list2.length) rank2 = list2[0];
    }
    return { isRoot: isRoot, rootType: rootType, dir: dir, baseOnly: baseOnly, famId: famId, fam: fam, desired: desired, curLevel: curLevel, rank1: rank1, rank2: rank2, adjUsed: adjUsed, dirExpanded: dirExpanded, noLighter: noLighter };
  }
  function planForSku(sku, ctx) {
    const d = state.diag;
    if (ctx.isRoot) {
      return buildPlan({
        mode: 'root', area: 'root', rootType: ctx.rootType, rootLen: d.rootLen,
        level: d.cur.level, rootLevel: d.cur.level, lengthLevel: d.lengthLevel,
        history: ctx.rootType === 'bleach' ? 'bleach' : 'virgin',
        grey: ctx.rootType === 'grey' ? (d.greyAmt === 'high' ? 'high' : 'low') : 'none',
        undertone: 'neutral', skuCode: sku.code, oxidant: d.oxidant, totalG: d.totalG
      });
    }
    return buildPlan({
      mode: 'diag', area: 'full', level: d.cur.level, history: d.cur.history, grey: d.cur.grey,
      undertone: d.cur.undertone, skuCode: sku.code, oxidant: d.oxidant, totalG: d.totalG
    });
  }
  function rankReason(rank, ctx, cand) {
    const d = state.diag, sku = cand.sku, tone = TONE_BY_ID[sku.toneId], lv = sku.level;
    if (ctx.noLighter) {
      if (rank === 1) return '13레벨보다 더 밝은 VENEL 제품은 없어요 · 13레벨 유지 톤 보정 ' + sku.code + ' (' + tone.toneCode + ' ' + tone.name + ') — 어두운 레벨로 내리지 않고 톤만 보정해요';
      return '13레벨 유지 톤 보정 대안 · ' + sku.code + ' (' + tone.toneCode + ' ' + tone.name + ') — 1순위 톤이 안 맞을 때 바꿔볼 수 있어요';
    }
    if (rank === 1) {
      const srcTxt = d.tgt.source === 'designer' ? '디자이너 선택값 최우선' : d.tgt.source === 'photo' ? '사진 분석값 기준' : '기본값';
      const famTxt = ctx.fam.label + '(' + ctx.fam.code + ')';
      // v3.2: 방향(톤업/톤다운)과 목표 레벨이 반대면 '출시 N호로 가장 근접'이라 안내하지 않음
      const dirReversed = (ctx.dir === 'up' && ctx.desired <= ctx.curLevel) || (ctx.dir === 'down' && ctx.desired > ctx.curLevel);
      let s;
      if (cand.forced) s = srcTxt + ' · 도감에서 직접 고른 ' + sku.code;
      else {
        s = srcTxt + ' · ' + ctx.desired + '레벨 × ' + famTxt;
        if (lv !== ctx.desired) {
          if (dirReversed) s += ' → ' + (ctx.dir === 'up' ? '톤업' : '톤다운') + ' 방향이라 ' + lv + '호로 추천';
          else s += ' → ' + famTxt + ' 출시 ' + lv + '호로 가장 근접';
        }
        else s += ' → ' + sku.code + ' 정확 매칭';
      }
      if (ctx.dir === 'up') s += ' · 현재 ' + ctx.curLevel + '레벨에서 +' + Math.max(0, lv - ctx.curLevel) + '레벨 톤업';
      else if (ctx.dir === 'down') s += ' · 현재 ' + ctx.curLevel + '레벨에서 ' + (lv === ctx.curLevel ? '같은 레벨 유지' : '-' + (ctx.curLevel - lv) + '레벨 톤다운');
      else if (ctx.isRoot) s += ' · 자란 뿌리 ' + ctx.curLevel + '레벨 → 목표 ' + lv + '호';
      if (ctx.adjUsed) s += ' · 선택 계열에 맞는 호수가 없어 인접 톤에서 골랐어요';
      return s;
    }
    let s;
    if (cand.famId !== ctx.famId) s = '인접 톤 대안 · ' + lv + '레벨 ' + tone.toneCode + ' ' + tone.name;
    else if (lv !== ctx.desired) s = '인접 밝기 대안 · 같은 계열 ' + lv + '호 ' + tone.name;
    else s = '같은 계열 다른 톤 · ' + lv + '호 ' + tone.name;
    if (ctx.baseOnly) s += ' (BASE TONE)';
    s += ' — 1순위가 톤·발색이 안 맞을 때 바꿔볼 수 있어요.';
    return s;
  }
  function renderResult() {
    const box = $('#diagResult'); if (!box) return;
    const d = state.diag;
    if (!d.area || !d.sub) {
      state.rankPlans = null;
      box.innerHTML = '<div class="result-empty"><b>STEP 1</b>에서 <b>전체 염색 / 뿌리 염색</b>과 <b>톤업·톤다운 / 원래 색 맞춤·새치 커버</b>를 고르면 1순위·2순위 처방이 여기에 바로 나와요.</div>';
      return;
    }
    const ctx = resolveTargetContext();
    if (!ctx || !ctx.rank1) { box.innerHTML = ''; return; }
    const plan1 = planForSku(ctx.rank1.sku, ctx);
    const plan2 = ctx.rank2 ? planForSku(ctx.rank2.sku, ctx) : null;
    timer.twoStage = !!plan1.twoStage;
    state.lastPlan = plan1; state.lastPlanSource = 'diag';
    state.lastPlans = [plan1, plan2];
    state.rankPlans = { 1: plan1, 2: plan2 };

    // v3.2: 방향(톤업/톤다운)과 목표 레벨이 반대일 때의 안내 문구
    const dirReversed = (ctx.dir === 'up' && d.tgt.level <= d.cur.level) || (ctx.dir === 'down' && d.tgt.level > d.cur.level);
    const dirCallout = ctx.noLighter
      ? '<div class="callout callout-warn" style="margin:0 0 10px"><span class="c-ico">⚠️</span><div><b class="callout-title">13레벨보다 더 밝은 VENEL 제품은 없어요</b>이미 최고 레벨(13)이라 톤업은 불가능해요. 어두운 레벨로 내리지 않고 13레벨을 유지한 채 톤만 보정하는 <b>13레벨 유지 톤 보정</b>(13-10 인디고 · 13-13 포기 그레이지 · 13-20 모스 그린)을 추천해요. 더 투명하게 밝히고 싶다면 명도 조절제 <b>CL13 클리어</b>를 다른 컬러에 섞는 방법을 참고하세요 (단독 사용 불가 · 권장 혼합 비율 제조사 확인 필요).</div></div>'
      : dirReversed
        ? '<div class="callout callout-info" style="margin:0 0 10px"><span class="c-ico">ℹ️</span><div>' + (ctx.dir === 'up'
            ? '톤업을 골라서 현재보다 밝은 제품만 보여드려요. ' + d.tgt.level + '레벨로 가려면 톤다운을 고르세요.'
            : '톤다운을 골라서 현재보다 어두운 제품만 보여드려요. ' + d.tgt.level + '레벨로 가려면 톤업을 고르세요.') + '</div></div>'
        : '';
    const subLabel = d.sub === 'up' ? '톤업' : d.sub === 'down' ? '톤다운' : d.sub === 'grey' ? '새치 커버' : '원래 색 맞춤';
    const summary = '<div class="result-summary">' +
      '<span class="badge badge-plum">' + (ctx.isRoot ? '뿌리 염색' : '전체 염색') + ' · ' + subLabel + '</span>' +
      '<span class="badge ' + (d.cur.source === 'designer' ? 'badge-ok' : 'badge-info') + '">전(前) ' + d.cur.level + '레벨 · ' + esc((UNDERTONE[d.cur.undertone] || UNDERTONE.neutral).short) + '</span>' +
      (ctx.noLighter
        ? '<span class="badge ' + (d.tgt.source === 'designer' ? 'badge-ok' : 'badge-info') + '">후(後) 13레벨 유지 · 톤 보정</span>'
        : '<span class="badge ' + (d.tgt.source === 'designer' ? 'badge-ok' : 'badge-info') + '">후(後) ' + d.tgt.level + '레벨 · ' + esc(ctx.fam.label) + '</span>') +
      (d.tgt.source === 'designer'
        ? '<span class="badge badge-ok">디자이너 선택값 적용 중</span>'
        : d.tgt.source === 'photo'
          ? '<span class="badge badge-info">사진 분석값 제안</span>'
          : '<span class="badge badge-plum">기본값 제안</span>') +
      '</div>';
    let h = '<div class="diag-result">' +
      '<div class="detail-head" style="margin-top:0"><h2>추천 처방</h2><span>1순위 · 2순위 실시간 갱신</span></div>' +
      summary + dirCallout +
      '<div class="rank-grid">' +
        rankCardHTML(plan1, 1, rankReason(1, ctx, ctx.rank1)) +
        (plan2 ? rankCardHTML(plan2, 2, rankReason(2, ctx, ctx.rank2)) : '') +
      '</div>' +
      '<div class="detail-head"><h2>1순위 상세 처방</h2><span>' + esc(plan1.sku.code) + ' · ' + esc(plan1.tone.name) + '</span></div>';
    h += warningsHTML(plan1);
    h += planDetailCardHTML(plan1, ctx);
    h += timerCardHTML(plan1.twoStage, plan1.isGreyCover && d.rootLen === 'long');
    if (ctx.isRoot) {
      h += '<section class="card">' +
        '<div class="card-title"><h3>뿌리 리터치 체크리스트</h3><span class="hint">' + esc(ctx.rootType === 'grey' ? '새치 커버' : ctx.rootType === 'black' ? '검은 뿌리 맞추기' : '탈색모 뿌리') + ' · 신생모 ' + (d.rootLen === 'long' ? '2cm 초과' : '1~2cm') + '</span></div>' +
        '<div class="checklist">' + plan1.rootChecklist.map(function (t, i) { return '<div class="check-item"><span class="n">' + (i + 1) + '</span><span>' + t + '</span></div>'; }).join('') + '</div>' +
        '<div style="margin-top:10px"><span class="badge badge-check">도포 순서: 현장 참고 / 제조사·원장님 확인 필요</span></div>' +
        '<p class="fine-print">색상표 기준 : 자란 뿌리(신생모) ' + plan1.currentLevel + '레벨 기준으로 계산 · 기염색 기장 ' + d.lengthLevel + '레벨은 색 맞추기 참고용이에요.</p>' +
        '</section>';
    }
    const pig = plan1.tone.pigments || {};
    const pigHTML = Object.keys(pig).length
      ? '<section class="card"><div class="card-title"><h3>색소 분포</h3><span class="hint">참고 그래프 기준' + (plan1.tone.approx ? ' · 일부 근사치' : '') + '</span></div>' + stackbarHTML(pig, true) + legendHTML(pig) + '</section>'
      : '';
    const turb = Object.keys(pig).length ? turbidity(pig) : null;
    const turbHTML = turb
      ? '<div class="callout callout-' + (turb.level === 'high' ? 'danger' : 'warn') + '" style="margin-top:12px"><span class="c-ico">🌀</span><div><b class="callout-title">탁색 경고' + (turb.level === 'high' ? '' : ' · 주의') + '</b>' + esc(turb.text) + '</div></div>'
      : '';
    h += zonesHTML(plan1);
    h += pigHTML;
    if (pigHTML) h += '<div style="margin-top:0">' + turbHTML + '</div>';
    h += '<p class="fine-print">※ 실제 발색은 모발 손상도·기염색·산화제 농도·방치 시간에 따라 달라질 수 있어요. 카탈로그에 없는 값은 「제조사 확인 필요」로 표시했어요. · 과거 염색 알레르기 이력자는 사용하지 마세요. · (주)브넬 소비자 상담실 1577-9111</p>';
    h += '<div class="btn-row" style="margin-top:12px">' +
      '<button type="button" class="btn btn-primary" data-act="rank-weigh" data-rank="1">🧤 1순위 계량 모드</button>' +
      '<button type="button" class="btn btn-secondary" data-act="rank-copy" data-rank="1">레시피 복사</button></div>' +
      '<div class="btn-row" style="margin-top:10px">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="diag-reset">처음부터 다시</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-tab="mix">믹스 계산기로 →</button></div>';
    h += '</div>';
    box.innerHTML = h;
    updateTimerUI();
  }
  function renderDiagDynamic() {
    renderSub();
    renderRootExtra();
    renderDesignerCols();
    renderResult();
  }
  function refreshAll() {
    renderDiagDynamic();
    updatePhotoUI('current');
    updatePhotoUI('target');
    renderDiagBanners();
  }
  function setArea(v) {
    const d = state.diag;
    d.area = v; d.sub = null;
    if (v === 'root') {
      if (!d.cur.source) { d.cur.level = 4; d.cur.undertone = 'neutral'; d.cur.family = 'NB'; }
      if (!d.tgt.source) { d.tgt.level = d.lengthLevel; d.tgt.family = 'NB'; }
      d.tgt.forcedCode = null;
    } else {
      if (!d.cur.source) { d.cur.level = 6; d.cur.undertone = d.cur.undertone || 'neutral'; d.cur.family = d.cur.family || 'NB'; }
      if (!d.tgt.source) { d.tgt.level = 8; d.tgt.family = d.tgt.family || 'NB'; }
    }
    refreshAll();
  }
  function setSub(v) {
    const d = state.diag;
    d.sub = v;
    // v3.1: source === 'photo' · 'designer' 값은 보존 — 자동 기본값(또는 designer)만 채움 · 방향(톤업/톤다운) 필터는 추천 계산에서만 적용
    if (d.area === 'full') {
      if (!d.tgt.source) {
        d.tgt.level = v === 'up' ? Math.min(13, d.cur.level + 2) : Math.max(3, d.cur.level - 2);
        d.tgt.family = d.tgt.family || 'NB';
      }
    } else {
      if (!d.tgt.source) d.tgt.level = d.lengthLevel;
      if (!d.cur.source) d.cur.level = 4;
    }
    refreshAll();
  }
  function resetPhotos(hard) {
    ['current', 'target'].forEach(function (side) {
      const st = photos[side];
      st.has = false; st.points = []; st.gains = null; st.calibrating = false; st.last = null;
      st.cands = null; st.activeCand = null; st.undoStack = []; st.pid = 1; st.draggingId = null;
      if (st.ctx) st.ctx.clearRect(0, 0, st.canvas.width, st.canvas.height);
      if (st.canvas) st.canvas.hidden = true;
      const drop = $('#drop-' + side); if (drop) drop.classList.remove('has-photo');
      const reset = $('#reset-' + side); if (reset) reset.hidden = true;
      const wb = $('[data-act="photo-white"][data-side="' + side + '"]'); if (wb) wb.classList.remove('is-on');
    });
  }

  /* ---------------------------------------------------------
     11. 믹스 계산기
  --------------------------------------------------------- */
  function allSkuOptionsHTML(selected) {
    let h = '<option value="">제품을 선택하세요</option>';
    ['base', 'fashion', 'vivid'].forEach(function (ln) {
      h += '<optgroup label="' + esc(LINES[ln].name) + '">';
      (ln === 'base' ? ['B-NB', 'B-GB', 'B-OB', 'B-ID', 'B-FG', 'B-MG', 'B-RS', 'B-VR'] :
        ln === 'fashion' ? ['CB', 'MB', '10', '11', '12', '13', '20', '55', '60', 'CL13'] :
          ['Smoke', 'BLUE', 'Violet', 'Red', 'Blue Black', 'BLACK']).forEach(function (tid) {
            (SKUS_BY_TONE[tid] || []).forEach(function (s) {
              if (s.code === 'CL13') return;
              h += '<option value="' + esc(s.code) + '"' + (selected === s.code ? ' selected' : '') + '>' + esc(s.code) + ' · ' + esc(s.name) + (s.level != null ? ' ' + s.level + '호' : '') + '</option>';
            });
          });
      h += '</optgroup>';
    });
    return h;
  }
  function initMixUI() {
    const box = $('#proMix'); if (!box) return;
    box.innerHTML = '<section class="card" id="mixCard">' +
      '<div class="card-title"><h3>믹스 계산기</h3><span class="hint">최대 4종 + CL13 전용 슬롯</span></div>' +
      '<div id="mixSlots"></div>' +
      '<button type="button" class="btn btn-secondary btn-sm btn-block" id="mixAdd" data-act="mix-add" style="margin-top:10px">＋ 제품 추가</button>' +
      '<div id="cl13Slot"></div>' +
      '<div class="cl13-card" id="inverseCard" style="border-style:solid;background:var(--surface-2)">' +
        '<div class="card-title" style="margin-bottom:8px"><h3 style="font-size:14px">총량 고정 역산</h3><span class="hint">11·13레벨 과다계량 · 흐름 방지</span></div>' +
        '<div class="inverse-row">' +
          '<div class="seg" role="group" aria-label="단위">' +
            '<button type="button" data-act="mix-mode" data-v="g" class="' + (state.mix.mode === 'g' ? 'is-active' : '') + '">g</button>' +
            '<button type="button" data-act="mix-mode" data-v="%" class="' + (state.mix.mode === '%' ? 'is-active' : '') + '">%</button>' +
          '</div>' +
          '<span style="font-size:12px;color:var(--ink-3)">목표 총량</span>' +
          [30, 60, 90].map(function (g) { return '<button type="button" class="chip' + (state.mix.totalG === g ? ' is-active' : '') + '" style="height:34px;font-size:12px" data-act="mix-total-set" data-v="' + g + '">' + g + 'g</button>'; }).join('') +
          '<input type="number" id="mixTotalInput" class="num mix-amount-num" style="width:74px;height:34px;border-radius:10px;border:1px solid var(--line-2);text-align:center;font-weight:800" min="10" max="300" step="5" value="' + state.mix.totalG + '" aria-label="목표 총량(g)">' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="mix-inverse">역산 →</button>' +
        '</div>' +
        '<p class="fine-print">예: 13레벨 · 60g → 1제 15g + 2제 45g / 11레벨 · 60g → 1제 20g + 2제 40g</p>' +
      '</div>' +
      '<div id="mixResult" aria-live="polite"></div>' +
      '</section>';
    renderMixSlots();
    renderMix();
  }
  function renderMixSlots() {
    const box = $('#mixSlots'); if (!box) return;
    const m = state.mix;
    const active = m.slots.filter(function (s) { return s.code; }).length;
    box.innerHTML = m.slots.map(function (slot, i) {
      if (i > 0 && i > active && i >= 2) return '';
      const sku = slot.code ? SKU_BY[slot.code] : null;
      const ri = sku ? skuRatioInfo(sku) : null;
      const ox = sku && ri.known ? round1(slot.val * ri.b / ri.a) : null;
      return '<div class="mix-slot' + (slot.code ? '' : ' is-empty') + '" data-slot="' + i + '">' +
        '<div class="mix-top">' +
          '<span class="idx">' + (i + 1) + '</span>' +
          (sku ? swatchHTML(sku.code, { label: '' }) : '<span class="swatch" style="--sw:#EEE7DE"></span>') +
          '<select class="select" data-mix-sku="' + i + '" aria-label="제품 ' + (i + 1) + ' 선택">' + allSkuOptionsHTML(slot.code) + '</select>' +
          '<button type="button" class="mix-remove" data-act="mix-remove" data-i="' + i + '" aria-label="제품 ' + (i + 1) + ' 빼기">✕</button>' +
        '</div>' +
        '<div class="mix-amount">' +
          '<input type="range" min="0" max="' + Math.max(m.mode === '%' ? 100 : 120, Math.ceil((slot.val || 0) / 10) * 10) + '" step="' + (m.mode === '%' ? 5 : 1) + '" value="' + slot.val + '" data-mix-range="' + i + '" aria-label="제품 ' + (i + 1) + ' 양">' +
          '<input type="number" class="num" min="0" max="999" step="' + (m.mode === '%' ? 5 : 1) + '" value="' + slot.val + '" data-mix-num="' + i + '" aria-label="제품 ' + (i + 1) + ' 양 입력">' +
          '<span class="unit">' + (m.mode === '%' ? '%' : 'g') + '</span>' +
        '</div>' +
        '<div class="mix-meta" data-mix-meta="' + i + '">' + mixSlotMeta(sku, ri, ox, m.mode) + '</div>' +
        '</div>';
    }).join('');
    const addBtn = $('#mixAdd');
    if (addBtn) {
      const canMore = active < 4;
      addBtn.disabled = !canMore;
      addBtn.textContent = canMore ? '＋ 제품 추가 (' + active + '/4)' : '4종 모두 담았어요';
    }
    const c13 = $('#cl13Slot'); if (c13) {
      const on = m.cl13.on; const ox13 = round1(m.cl13.val * 3);
      c13.innerHTML = '<div class="cl13-card' + (on ? ' is-on' : '') + '">' +
        '<div class="cl13-head"><div><strong>CL13 클리어13</strong> <span class="badge badge-info">명도 조절제 전용 슬롯</span><div class="mix-meta" style="margin-top:3px">단독 발색 X · 다른 컬러에 섞어 밝기 조절 (13레벨 1:3) · 권장 비율 제조사 확인 필요</div></div>' +
        '<button type="button" class="switch' + (on ? ' is-on' : '') + '" data-act="cl13-toggle" aria-label="CL13 넣기" aria-pressed="' + on + '"></button></div>' +
        (on ? '<div class="mix-amount">' +
          '<input type="range" min="0" max="60" step="1" value="' + m.cl13.val + '" data-cl13-range aria-label="CL13 양">' +
          '<input type="number" class="num" min="0" max="200" step="1" value="' + m.cl13.val + '" data-cl13-num aria-label="CL13 양 입력">' +
          '<span class="unit">g</span></div>' +
          '<div class="mix-meta">2제(산화제) ' + fmtNum(ox13) + 'g (1:3 가중) · 색소 성분 미표기</div>' : '') +
        '</div>';
    }
  }
  function mixSlotMeta(sku, ri, ox, mode) {
    if (!sku) return '제품을 고르면 색소 성분과 튜브별 산화제가 표시돼요.';
    const tone = TONE_BY_ID[sku.toneId];
    let pigTxt = tone.pigments && Object.keys(tone.pigments).length
      ? Object.keys(tone.pigments).sort(function (a, b) { return tone.pigments[b] - tone.pigments[a]; }).map(function (k) { return PIG[k].name + ' ' + fmtNum(tone.pigments[k]) + '%'; }).join(' · ')
      : '색소 성분 미표기';
    let oxTxt;
    if (!ri.known) oxTxt = '<span style="color:var(--warn)">배합 비율 제조사 확인 필요</span>';
    else if (mode === '%') oxTxt = '비율 ' + ri.text + ' (' + ri.label + ')';
    else oxTxt = '2제 ' + fmtNum(ox) + 'g (' + ri.text + ')';
    return esc(tone.name) + ' · ' + pigTxt + ' · <b>' + oxTxt + '</b>';
  }
  function computeMix() {
    const m = state.mix;
    const items = [];
    let totalVal = 0;
    m.slots.forEach(function (s) {
      if (!s.code || !(s.val > 0)) return;
      const sku = SKU_BY[s.code]; if (!sku) return;
      const ri = skuRatioInfo(sku);
      items.push({ code: s.code, sku: sku, val: s.val, ri: ri });
      totalVal += s.val;
    });
    if (m.cl13.on && m.cl13.val > 0) {
      const sku = SKU_BY['CL13'];
      items.push({ code: 'CL13', sku: sku, val: m.cl13.val, ri: skuRatioInfo(sku), cl13: true });
      totalVal += m.cl13.val;
    }
    if (!items.length) return null;
    const isPct = m.mode === '%';
    let oneTotal, oxTotal = 0, anyUnknown = false, weightR = 0, wSum = 0;
    items.forEach(function (it) {
      it.pct = isPct ? (it.val / totalVal * 100) : null;
      if (it.ri.known) {
        it.ox = isPct ? null : round1(it.val * it.ri.b / it.ri.a);
        weightR += it.val * (it.ri.b / it.ri.a); wSum += it.val;
        if (!isPct) oxTotal = round1(oxTotal + it.ox);
      } else { it.ox = null; anyUnknown = true; }
    });
    if (isPct) {
      oneTotal = 100;
      oxTotal = wSum ? round1(100 * weightR / wSum) * 100 / 100 : 0;
    } else {
      oneTotal = round1(totalVal);
    }
    const rWeighted = wSum ? weightR / wSum : null;
    const pig = blendPigmentsFromCodes(items.filter(function (it) { return !it.cl13; }).map(function (it) {
      return { code: it.code, pct: isPct ? it.val : it.val };
    }));
    const hex = Object.keys(pig).length ? mixColor(pig) : null;
    const turb = Object.keys(pig).length ? turbidity(pig) : null;
    return { items: items, totalVal: totalVal, isPct: isPct, oneTotal: oneTotal, oxTotal: oxTotal, anyUnknown: anyUnknown, rWeighted: rWeighted, pig: pig, hex: hex, turb: turb };
  }
  function renderMix() {
    const box = $('#mixResult'); if (!box) return;
    const m = computeMix();
    if (!m) {
      box.innerHTML = '<p class="mix-empty fine-print" style="margin-top:12px">제품과 양을 정하면 합산 색소 · 탁색 경고 · 튜브별 산화제가 여기에 표시돼요.</p>';
      return;
    }
    const unit = m.isPct ? '%' : 'g';
    let h = '<div class="divider"></div><div class="card-title"><h3 style="font-size:14px">예상 결과</h3><span class="hint">' + (m.isPct ? '비율(%) 모드' : 'g 모드') + '</span></div>';
    if (m.hex) h += '<div class="mix-swatch" style="background:' + swatchGradient(m.hex) + '"><span class="hex-chip">' + m.hex.toUpperCase() + '</span></div>';
    h += '<div class="mix-total" style="margin-top:12px"><span class="big">' + (m.isPct ? '100' : fmtNum(m.oneTotal)) + '<small>' + unit + '</small></span>' +
      '<span class="ratio">1제 합계' + (m.rWeighted ? ' · 가중 비율 1 : ' + fmtNum(m.rWeighted) : '') + '</span></div>';
    h += '<div class="tube-table">' + m.items.map(function (it, i) {
      const lbl = it.cl13 ? 'CL13' : String.fromCharCode(65 + i);
      const pctTxt = m.isPct ? Math.round(it.pct) + '%' : '';
      let oxTxt;
      if (!it.ri.known) oxTxt = '<span class="badge badge-check">비율 제조사 확인 필요</span>';
      else if (m.isPct) oxTxt = '1 : ' + it.ri.b + ' (' + it.ri.label + ')';
      else oxTxt = '2제 ' + fmtNum(it.ox) + 'g (' + it.ri.text + ')';
      return '<div class="tube-row"><span><b>1제 ' + lbl + '</b> ' + esc(it.code) + ' ' + (it.val ? fmtNum(it.val) + unit : '') + ' ' + pctTxt + '</span><span class="ox">' + oxTxt + '</span></div>';
    }).join('') + '</div>';
    if (!m.isPct) {
      h += '<p class="rec-total">총 1제 <b>' + fmtNum(m.oneTotal) + 'g</b> + 2제 <b>' + (m.anyUnknown ? '일부 확인 필요' : fmtNum(m.oxTotal) + 'g') + '</b> = 총량 <b>' + fmtNum(m.oneTotal + (m.anyUnknown ? 0 : m.oxTotal)) + 'g</b> (튜브별 비율 가중 합산)</p>';
    }
    if (Object.keys(m.pig).length) {
      h += '<div class="card-title" style="margin:12px 0 6px"><h3 style="font-size:13.5px">합산 색소 분포</h3></div>' + stackbarHTML(m.pig) + legendHTML(m.pig);
    } else {
      h += '<p class="fine-print">CL13은 색소 성분이 표기되지 않은 명도 조절제예요. 다른 컬러를 함께 담으면 색소 분포가 계산돼요.</p>';
    }
    if (m.turb) {
      h += '<div class="callout callout-' + (m.turb.level === 'high' ? 'danger' : 'warn') + '" style="margin-top:10px"><span class="c-ico">🌀</span><div><b class="callout-title">탁색 경고' + (m.turb.level === 'high' ? '' : ' · 주의') + '</b>' + esc(m.turb.text) + '</div></div>';
    }
    h += '<div class="btn-row" style="margin-top:12px"><button type="button" class="btn btn-primary btn-sm" data-act="mix-copy">믹스 처방 복사</button></div>';
    box.innerHTML = h;
  }
  function inverseMix() {
    const m = state.mix;
    const totalInput = $('#mixTotalInput');
    const totalG = clamp(parseFloat(totalInput && totalInput.value) || m.totalG || 60, 10, 500);
    m.totalG = totalG;
    const active = [];
    m.slots.forEach(function (s, i) { if (s.code && s.val > 0) active.push({ s: s, i: i }); });
    if (m.cl13.on && m.cl13.val > 0) active.push({ cl13: true });
    if (!active.length) { toast('먼저 제품을 담아 주세요'); return; }
    let wSum = 0, wrSum = 0, anyUnknown = false;
    const ws = active.map(function (a) {
      const val = a.cl13 ? m.cl13.val : a.s.val;
      const sku = a.cl13 ? SKU_BY['CL13'] : SKU_BY[a.s.code];
      const ri = skuRatioInfo(sku);
      const r = ri.known ? ri.b / ri.a : 1;
      if (!ri.known) anyUnknown = true;
      wSum += val; wrSum += val * r;
      return { a: a, val: val, r: r };
    });
    const rw = wrSum / wSum;
    const oneTotal = totalG / (1 + rw);
    m.mode = 'g';
    ws.forEach(function (w) {
      const g = round1(oneTotal * w.val / wSum);
      if (w.a.cl13) m.cl13.val = g; else w.a.s.val = g;
    });
    renderMixSlots(); renderMix();
    $$('[data-act="mix-mode"]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.v === 'g'); });
    $$('[data-act="mix-total-set"]').forEach(function (c) { c.classList.toggle('is-active', Number(c.dataset.v) === totalG); });
    toast('총량 ' + fmtNum(totalG) + 'g으로 역산했어요 · 1제 ' + fmtNum(oneTotal) + 'g' + (anyUnknown ? ' (VIVID 비율은 1:1 임시 적용)' : ''));
  }
  function mixAddSlot() {
    const m = state.mix;
    const active = m.slots.filter(function (s) { return s.code; }).length;
    if (active >= 4) { toast('최대 4종까지 담을 수 있어요'); return; }
    renderMixSlots();
    const idx = Math.min(active, m.slots.length - 1);
    toast('제품을 골라 주세요 (제품 ' + (idx + 1) + ')');
  }
  function mixToWeigh() {
    const m = computeMix();
    if (!m) return null;
    const items = [];
    m.items.forEach(function (it, i) {
      const lbl = it.cl13 ? 'CL13' : String.fromCharCode(65 + i);
      items.push({ k: '1제 ' + lbl, name: it.code + (m.isPct ? ' · ' + Math.round(it.pct) + '%' : ''), g: m.isPct ? null : it.val, raw: it.val });
    });
    const oxTotal = m.anyUnknown ? null : m.oxTotal;
    items.push({ k: '2제 · 산화제', name: m.anyUnknown ? '일부 비율 제조사 확인 필요' : '튜브별 비율 가중 합산', g: m.isPct ? null : oxTotal });
    if (!m.isPct) items.push({ k: '총량', name: '1제 + 2제 합계', g: m.anyUnknown ? null : round1(m.oneTotal + m.oxTotal), total: true });
    return { items: items, totalG: m.isPct ? null : round1(m.oneTotal + (m.anyUnknown ? 0 : m.oxTotal)) };
  }
  function updateMixSlotMeta(i) {
    const slot = state.mix.slots[i];
    const meta = $('[data-mix-meta="' + i + '"]'); if (!meta) return;
    if (!slot.code) { meta.textContent = '제품을 고르면 색소 성분과 튜브별 산화제가 표시돼요.'; return; }
    const sku = SKU_BY[slot.code];
    const ri = skuRatioInfo(sku);
    const ox = ri.known ? round1(slot.val * ri.b / ri.a) : null;
    meta.innerHTML = mixSlotMeta(sku, ri, ox, state.mix.mode);
  }

  /* ---------------------------------------------------------
     11b. 실전 계산기 2종 — 산화제 농도 · 염색약 레벨 (v3.1 · 믹스 탭 하단)
     · 낮은 쪽 L, 높은 쪽 H, 목표 T → 낮은 쪽 : 높은 쪽 = (H - T) : (T - L)
     · 두 입력을 거꾸로 넣어도 자동 판별 · 범위 밖이거나 두 값이 같으면 안내
  --------------------------------------------------------- */
  const calcState = {
    ox: { a: 3, b: 6, t: 4.5, total: 100 },
    lvl: { a: 5, b: 9, t: 7, total: 60 }
  };
  const OX_PRESETS = [
    { label: '3%·6% → 4.5% (100g → 50 + 50)', a: 3, b: 6, t: 4.5, total: 100 },
    { label: '3%·6% → 5.4% (100g → 20 + 80)', a: 3, b: 6, t: 5.4, total: 100 }
  ];
  const LVL_PRESETS = [
    { label: '5·9레벨 → 7레벨 (60g → 30.0g + 30.0g)', a: 5, b: 9, t: 7, total: 60 },
    { label: '9·12LV → 11LV (60g → 20.0g + 40.0g)', a: 9, b: 12, t: 11, total: 60 }
  ];
  function gcdInt(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function ratioPairStr(lowPart, highPart) {
    const p = Math.round(lowPart * 1000), q = Math.round(highPart * 1000);
    const g = gcdInt(p, q);
    return (p / g) + ' : ' + (q / g);
  }
  function calcBlend(aRaw, bRaw, tRaw, totalRaw) {
    const vals = [aRaw, bRaw, tRaw, totalRaw];
    if (vals.some(function (v) { return v === '' || v == null || !isFinite(Number(v)); })) return { error: ' 네 값을 모두 입력해 주세요.' };
    const a = Number(aRaw), b = Number(bRaw), t = Number(tRaw), total = Number(totalRaw);
    if (!(total > 0)) return { error: '총량은 0보다 커야 해요.' };
    if (a === b) return { error: '이 두 개로는 만들 수 없어요' };
    const low = Math.min(a, b), high = Math.max(a, b);
    if (!(t > low && t < high)) return { error: '이 두 개로는 만들 수 없어요' };
    const lowShare = (high - t) / (high - low);
    const highShare = 1 - lowShare;
    const lowG = round1(total * lowShare);
    const highG = round1(total - lowG); // 두 g 합이 정확히 총량과 일치하도록 보정
    return { ok: true, low: low, high: high, t: t, total: total, lowG: lowG, highG: highG, ratio: ratioPairStr(high - t, t - low) };
  }
  function calcErrHTML(r) {
    return '<div class="calc-err"><span class="badge badge-warn">계산 불가</span><div><b>' + esc(r.error) + '</b>' +
      (r.error.indexOf('만들 수 없어요') >= 0 ? '<span>목표 값은 두 값 사이에 있어야 해요.</span>' : '') + '</div></div>';
  }
  function calcOxResultHTML() {
    const s = calcState.ox;
    const r = calcBlend(s.a, s.b, s.t, s.total);
    if (!r.ok) return calcErrHTML(r);
    return '<div class="calc-label"><span class="badge badge-ok">질량 보존 기준</span> <b>계산 결과</b></div>' +
      '<div class="calc-ratio" data-calc-ratio>' + esc(r.ratio) + '</div>' +
      '<div class="calc-pills"><span class="calc-pill"><b>' + fmtNum(r.low) + '%</b> ' + r.lowG.toFixed(1) + 'g</span><span class="calc-plus">+</span>' +
        '<span class="calc-pill"><b>' + fmtNum(r.high) + '%</b> ' + r.highG.toFixed(1) + 'g</span></div>' +
      '<div class="calc-amounts">' + r.lowG.toFixed(1) + 'g + ' + r.highG.toFixed(1) + 'g <small>= ' + fmtNum(r.total) + 'g</small></div>' +
      '<p class="calc-note">낮은 쪽 <b>' + fmtNum(r.low) + '%</b> · 높은 쪽 <b>' + fmtNum(r.high) + '%</b> · 목표 <b>' + fmtNum(r.t) + '%</b> — (높은 쪽 − 목표) : (목표 − 낮은 쪽) = ' + esc(r.ratio) + '</p>';
  }
  function calcLvlResultHTML() {
    const s = calcState.lvl;
    const r = calcBlend(s.a, s.b, s.t, s.total);
    if (!r.ok) return calcErrHTML(r);
    const rl = ratioFor(r.low), rh = ratioFor(r.high);
    let oxLine = '';
    if (rl.b !== rh.b) {
      const oxL = round1(r.lowG * rl.b / rl.a), oxH = round1(r.highG * rh.b / rh.a);
      oxLine = '<div class="calc-oxref"><span class="badge badge-info">참고</span><span>참고: 브넬 비율 기준 산화제 합계 — ' +
        fmtNum(r.low) + 'LV ' + fmtNum(r.lowG) + 'g(1:' + rl.b + ') + ' + fmtNum(r.high) + 'LV ' + fmtNum(r.highG) + 'g(1:' + rh.b + ') = ' + fmtNum(round1(oxL + oxH)) + 'g</span></div>';
    }
    return '<div class="calc-label"><span class="badge badge-info">참고</span> <b>시작 비율(참고)</b></div>' +
      '<div class="calc-ratio" data-calc-ratio>' + esc(r.ratio) + '</div>' +
      '<div class="calc-pills"><span class="calc-pill"><b>' + fmtNum(r.low) + 'LV</b> ' + r.lowG.toFixed(1) + 'g</span><span class="calc-plus">+</span>' +
        '<span class="calc-pill"><b>' + fmtNum(r.high) + 'LV</b> ' + r.highG.toFixed(1) + 'g</span></div>' +
      '<div class="calc-amounts">' + r.lowG.toFixed(1) + 'g + ' + r.highG.toFixed(1) + 'g <small>= ' + fmtNum(r.total) + 'g</small></div>' +
      oxLine +
      '<div class="calc-notices">' +
        '<p class="calc-warn"><b>주의</b> 실제로는 더 어둡게 나올 수 있어요. 같은 브랜드·같은 색감끼리 섞고, 머리 한 가닥에 먼저 테스트하세요. 제조사 비율이 있으면 그쪽이 우선이에요.</p>' +
        '<p class="calc-note">같은 색감끼리 섞어 주세요.</p>' +
        '<p class="calc-note">염모제 총량에 산화제는 포함되지 않아요. 산화제 비율은 제품마다 달라요 (브넬 9레벨 이하 1:1, 11레벨 1:2, 13레벨 1:3).</p>' +
        '<p class="calc-note">12레벨이 탈색력이 센 하이리프트 제품이면 식이 안 맞을 수 있어요.</p>' +
        '<p class="calc-small-badge">실무 참고용 · 실제 발색은 모질·기염색·제조사 농도에 따라 달라요</p>' +
      '</div>';
  }
  function renderCalcResults() {
    const ox = $('#calcOxResult'), lv = $('#calcLvlResult'), rt = $('#calcRatioResult');
    if (ox) ox.innerHTML = calcOxResultHTML();
    if (lv) lv.innerHTML = calcLvlResultHTML();
    if (rt) rt.innerHTML = calcRatioResultHTML();
    [['ox', OX_PRESETS], ['lvl', LVL_PRESETS]].forEach(function (pair) {
      const kind = pair[0], list = pair[1], st = calcState[kind];
      $$('[data-act="calc-preset"][data-kind="' + kind + '"]').forEach(function (b) {
        const p = list[Number(b.dataset.i)];
        const on = p && Number(st.a) === p.a && Number(st.b) === p.b && Number(st.t) === p.t && Number(st.total) === p.total;
        b.classList.toggle('is-active', !!on);
      });
    });
    const rv = calcRatio.items.map(function (it) { return Number(it.v); });
    $$('[data-act="calc-preset"][data-kind="ratio"]').forEach(function (b) {
      const p = RATIO_PRESETS[Number(b.dataset.i)];
      const on = p && Number(calcRatio.total) === p.total && p.items.length === rv.length && p.items.every(function (v, i) { return v === rv[i]; });
      b.classList.toggle('is-active', !!on);
    });
  }
  /* 비율 → 그램(g) 계산기 (v3.1 · 3번째 계산기) */
  const calcRatio = { items: [{ v: 6 }, { v: 4 }], total: 160 };
  const RATIO_PRESETS = [
    { label: '6 : 4 (160g → 96.0g + 64.0g)', items: [6, 4], total: 160 },
    { label: '5 : 3 : 2 (100g → 50.0g + 30.0g + 20.0g)', items: [5, 3, 2], total: 100 }
  ];
  function ratioLetter(i) { return String.fromCharCode(65 + i); }
  function calcRatioBlend() {
    const items = calcRatio.items;
    const totalRaw = calcRatio.total;
    const total = Number(totalRaw);
    if (totalRaw === '' || totalRaw == null || !isFinite(total)) return { error: '1제 총량을 입력해 주세요.' };
    if (!(total > 0)) return { error: '1제 총량은 0보다 커야 해요.' };
    let anyBlank = false, neg = false;
    const vals = items.map(function (it) {
      if (it.v === '' || it.v == null || !isFinite(Number(it.v))) anyBlank = true;
      const n = Number(it.v);
      if (n < 0) neg = true;
      return n;
    });
    if (anyBlank) return { error: '비율을 모두 입력해 주세요.' };
    if (neg) return { error: '비율은 0 이상의 숫자여야 해요.' };
    const sum = vals.reduce(function (a, b) { return a + b; }, 0);
    if (!(sum > 0)) return { error: '비율이 모두 0이에요. 최소 한 항목에 0보다 큰 비율을 넣어 주세요.' };
    let lastPos = -1;
    vals.forEach(function (v, i) { if (v > 0) lastPos = i; });
    const per = total / sum;
    const grams = [];
    let acc = 0;
    vals.forEach(function (v, i) {
      let g;
      if (i === lastPos) g = round1(total - acc);          // 마지막 양수 항목에서 합 보정
      else { g = round1(v * per); acc = round1(acc + g); }
      grams.push(g);
    });
    return { ok: true, sum: sum, per: per, grams: grams, total: total, vals: vals, lastPos: lastPos };
  }
  function calcRatioResultHTML() {
    const r = calcRatioBlend();
    if (!r.ok) return '<div class="calc-err"><span class="badge badge-warn">계산 불가</span><div><b>' + esc(r.error) + '</b></div></div>';
    const sumG = round1(r.grams.reduce(function (a, b) { return a + b; }, 0));
    return '<div class="calc-label"><span class="badge badge-ok">1제 총량 기준</span> <b>비율 → 그램(g)</b></div>' +
      '<div class="ratio-rows">' + r.grams.map(function (g, i) {
        return '<div class="ratio-row' + (r.vals[i] === 0 ? ' is-zero' : '') + '"><span class="rr-k">' + ratioLetter(i) + '</span><span class="rr-v">' + g.toFixed(1) + 'g</span>' +
          '<span class="rr-bar"><i style="width:' + (r.sum > 0 ? (r.vals[i] / r.sum * 100).toFixed(1) : 0) + '%"></i></span></div>';
      }).join('') + '</div>' +
      '<div class="calc-amounts">' + r.grams.map(function (g) { return g.toFixed(1) + 'g'; }).join(' + ') + ' <small>= ' + sumG.toFixed(1) + 'g</small></div>' +
      '<p class="calc-note">비율 합 <b>' + fmtNum(r.sum) + '</b> · 1몫 <b>' + r.per.toFixed(1) + 'g</b> · 반올림 오차는 마지막 양수 항목에서 보정</p>' +
      '<p class="calc-warn" style="margin-top:6px"><b>안내</b> 산화제 미포함(1제 총량 기준) — 염모제 1제의 총량만 비율대로 나눠요. 산화제는 제품 비율대로 따로 계량하세요.</p>';
  }
  function renderRatioFields() {
    const box = $('#calcRatioFields'); if (!box) return;
    box.innerHTML = calcRatio.items.map(function (it, i) {
      return '<div class="calc-field ratio-field"><span>' + ratioLetter(i) + ' 비율</span><div class="ratio-in">' +
        '<input type="number" inputmode="decimal" step="any" min="0" data-calc="ratio" data-ratio-idx="' + i + '" value="' + esc(String(it.v)) + '" aria-label="' + ratioLetter(i) + ' 비율">' +
        (calcRatio.items.length > 2 ? '<button type="button" class="ratio-del" data-act="calc-ratio-del" data-i="' + i + '" aria-label="' + ratioLetter(i) + ' 비율 삭제">✕</button>' : '') +
        '</div></div>';
    }).join('') +
      '<div class="calc-field ratio-field"><span>1제 총량 (g)</span><input type="number" inputmode="decimal" step="any" min="0" data-calc="ratio" data-ratio-total="1" value="' + esc(String(calcRatio.total)) + '" aria-label="1제 총량 (g)"></div>';
    const addBtn = $('#calcRatioAdd');
    if (addBtn) addBtn.disabled = calcRatio.items.length >= 8;
  }
  function initCalcTools() {
    const box = $('#mixCalcTools'); if (!box) return;
    function fields(kind, defs) {
      return '<div class="calc-grid">' + defs.map(function (d) {
        return '<label class="calc-field"><span>' + d[1] + '</span><input type="number" inputmode="decimal" step="any" min="0" data-calc="' + kind + '" data-key="' + d[0] + '" value="' + calcState[kind][d[0]] + '" aria-label="' + d[1] + '"></label>';
      }).join('') + '</div>';
    }
    function presets(kind, list) {
      return '<div class="chip-row calc-presets" role="group" aria-label="빠른 프리셋">' + list.map(function (p, i) {
        return '<button type="button" class="chip calc-preset" data-act="calc-preset" data-kind="' + kind + '" data-i="' + i + '">' + esc(p.label) + '</button>';
      }).join('') + '</div>';
    }
    box.innerHTML =
      '<div class="sec-head"><h2>실전 계산기</h2><span class="sub">산화제 농도 · 염색약 레벨 · 비율 → g</span></div>' +
      '<section class="card calc-card" id="calcOx">' +
        '<div class="card-title"><h3>산화제 농도 계산기</h3><span class="hint">질량 보존 기준 · 정확한 값</span></div>' +
        '<p class="calc-desc">가진 산화제 두 개를 섞어 원하는 농도(%)를 만들 때의 비율과 g을 계산해요. 두 값을 거꾸로 넣어도 자동으로 낮은 쪽·높은 쪽을 판별해요.</p>' +
        fields('ox', [['a', '산화제 A (%)'], ['b', '산화제 B (%)'], ['t', '목표 농도 (%)'], ['total', '총량 (g)']]) +
        presets('ox', OX_PRESETS) +
        '<div class="calc-result" id="calcOxResult" aria-live="polite"></div>' +
        '<details class="calc-src"><summary>출처·근거</summary><ul class="tip-list">' +
          '<li>섞어도 과산화수소 양은 그대로라 무게로 재면 식대로 농도가 나옵니다.</li>' +
          '<li><a href="https://www.hairfinder.com/hair4/mix-peroxide-formula.htm" target="_blank" rel="noopener">Hairfinder 산화제 혼합 공식</a> (미용 실무 자료, 논문 아님)</li>' +
        '</ul></details>' +
      '</section>' +
      '<section class="card calc-card" id="calcLvl">' +
        '<div class="card-title"><h3>염색약 레벨 계산기</h3><span class="hint">레벨만 계산 · 색감 선택 없음</span></div>' +
        '<p class="calc-desc">염모제 두 개의 레벨을 섞어 목표 레벨을 만들 때의 <b>시작 비율(참고)</b>과 g을 계산해요. 두 값을 거꾸로 넣어도 자동으로 낮은 쪽·높은 쪽을 판별해요.</p>' +
        fields('lvl', [['a', '염모제 A (레벨)'], ['b', '염모제 B (레벨)'], ['t', '목표 (레벨)'], ['total', '총량 (g)']]) +
        presets('lvl', LVL_PRESETS) +
        '<div class="calc-result" id="calcLvlResult" aria-live="polite"></div>' +
        '<details class="calc-src"><summary>출처·근거</summary><ul class="tip-list">' +
          '<li>두 레벨을 섞어 정확히 몇 레벨이 나오는지 증명한 논문은 확인되지 않았고 제조사마다 비율이 다릅니다.</li>' +
          '<li><a href="https://dm.henkel-dam.com/is/content/henkel/IGORA-ROYAL-Mixing-Brochure" target="_blank" rel="noopener">슈바츠코프 IGORA ROYAL 혼합 안내서</a> (p.3: 4-46+6-46 1:1=5-46)</li>' +
          '<li><a href="https://cdn.shopify.com/s/files/1/0594/1257/8478/files/Surface-Hair-Color-Chart-Level10-Updated-Web.pdf" target="_blank" rel="noopener">Surface 컬러차트</a> (8레벨 = 9LV 2 : 7LV 1)</li>' +
          '<li><a href="https://library.scconline.org/v036n01/36" target="_blank" rel="noopener">Brown 외, 화장품화학회지 36권</a> (염료 농도가 발색 진하기를 크게 좌우)</li>' +
          '<li><a href="https://www1.happycampus.com/paper-doc/31904010" target="_blank" rel="noopener">엄슬기 외, 2019 (초록 확인)</a> (색상표와 다르게 나온 사례·검은 모발 변별 제한)</li>' +
          '<li><a href="https://dm.henkel-dam.com/is/content/henkel/GB_IG_Royal_TechnicalManual_0326_053918_X" target="_blank" rel="noopener">슈바츠코프 12번대 기술 매뉴얼</a> (하이리프트는 6~8레벨 모발용)</li>' +
          '<li class="calc-src-demi"><b>데미 공식 자료 참고</b> — <a href="https://www.demi.nicca.co.jp/toiroction/recipe.html" target="_blank" rel="noopener">데미 트와록션 공식 레시피</a> (같은 색감 8+10LV 혼합 · 산화제 6%+3% 1:1=4.5%)</li>' +
          '<li><a href="https://www.demi.nicca.co.jp/toiroction/product.html" target="_blank" rel="noopener">데미 트와록션 제품 안내</a> (10LV↓ 1:1, 12LV 1:2, 14LV 1:3)</li>' +
          '<li><a href="https://www.beautygarage.jp/medias/sys_master/images/h79/h75/13591564517406.pdf" target="_blank" rel="noopener">무코타 배합표</a> (6%+1.5% 2:1=4.5%, 1:2=3%)</li>' +
          '<li><a href="https://www.b-exgroup.com/throw/wordpress/wp-content/themes/throw-theme/assets/pdf/basic.pdf" target="_blank" rel="noopener">b-ex 염색 교재 p.5</a> (저레벨일수록 염료가 많아 어두운 쪽으로 기울 수 있음)</li>' +
        '</ul></details>' +
      '</section>' +
      '<section class="card calc-card" id="calcRatio">' +
        '<div class="card-title"><h3>비율 → 그램(g) 계산기</h3><span class="hint">1제 총량을 비율대로 나누기</span></div>' +
        '<p class="calc-desc">비율(A : B …)과 1제 총량(g)을 넣으면 항목별 g을 바로 계산해요. <b>+ 항목 추가</b>로 3종 이상(예: 5 : 3 : 2)도 나눌 수 있어요.</p>' +
        '<div class="calc-grid calc-ratio-grid" id="calcRatioFields"></div>' +
        '<button type="button" class="btn btn-secondary btn-sm calc-add-btn" id="calcRatioAdd" data-act="calc-ratio-add">+ 항목 추가</button>' +
        presets('ratio', RATIO_PRESETS) +
        '<div class="calc-result" id="calcRatioResult" aria-live="polite"></div>' +
        '<details class="calc-src"><summary>출처·근거</summary><ul class="tip-list">' +
          '<li>비율의 합으로 1제 총량을 나누는 비례 배분이에요. 반올림 오차는 마지막 양수 항목에서 보정해 합계가 총량과 정확히 같아지게 해요.</li>' +
          '<li>산화제 미포함(1제 총량 기준) — 산화제는 제품 비율대로 따로 계량해요.</li>' +
        '</ul></details>' +
      '</section>';
    renderRatioFields();
    renderCalcResults();
  }

  /* ---------------------------------------------------------
     12. 도감
  --------------------------------------------------------- */
  function renderAtlas() {
    const a = state.atlas;
    const linesEl = $('#atlasLines'), lvlEl = $('#atlasLevels'), grid = $('#atlasGrid');
    if (!linesEl || !grid) return;
    const counts = { all: SKUS.length, base: 0, fashion: 0, vivid: 0 };
    SKUS.forEach(function (s) { counts[s.line]++; });
    linesEl.innerHTML = [['all', '전체'], ['base', 'BASE'], ['fashion', 'FASHION'], ['vivid', 'VIVID']].map(function (x) {
      return '<button type="button" class="chip' + (a.line === x[0] ? ' is-active' : '') + '" data-act="atlas-line" data-v="' + x[0] + '">' + x[1] + ' <small>' + counts[x[0]] + '</small></button>';
    }).join('');
    const levels = ['all', 3, 4, 5, 6, 7, 8, 9, 11, 13];
    lvlEl.innerHTML = levels.map(function (lv) {
      return '<button type="button" class="chip' + (String(a.level) === String(lv) ? ' is-active' : '') + '" data-act="atlas-level" data-v="' + lv + '">' + (lv === 'all' ? '레벨 전체' : 'Lv.' + lv) + '</button>';
    }).join('');
    const list = SKUS.filter(function (s) {
      if (a.line !== 'all' && s.line !== a.line) return false;
      if (a.level !== 'all' && String(s.level) !== String(a.level)) return false;
      return true;
    }).sort(function (x, y) {
      const lx = ['base', 'fashion', 'vivid'].indexOf(x.line), ly = ['base', 'fashion', 'vivid'].indexOf(y.line);
      if (lx !== ly) return lx - ly;
      const tx = TONES.findIndex(function (t) { return t.id === x.toneId; }), ty = TONES.findIndex(function (t) { return t.id === y.toneId; });
      if (tx !== ty) return tx - ty;
      return (x.level == null ? 99 : x.level) - (y.level == null ? 99 : y.level);
    });
    if (!list.length) { grid.innerHTML = '<div class="atlas-empty" style="grid-column:1/-1">조건에 맞는 스와치가 없어요.</div>'; return; }
    grid.innerHTML = list.map(function (s) {
      const t = TONE_BY_ID[s.toneId];
      return '<button type="button" class="atlas-card" data-act="atlas-open" data-code="' + esc(s.code) + '">' +
        swatchHTML(s.code, { label: s.level != null ? (s.level + '호') : s.code, top: LINES[s.line].name.replace(' TONE', '') }) +
        '<div class="ac-body"><div class="ac-code">' + esc(s.code) + ' <span style="font-weight:700;color:var(--ink-2);font-size:12.5px">' + esc(t.name) + '</span></div>' +
        '<div class="ac-name">' + (s.level != null ? '레벨 ' + s.level : '단일 · 레벨 미표기') + ' · ' + (s.ratio ? '비율 ' + esc(s.ratio) : '비율 확인 필요') + '</div></div></button>';
    }).join('');
  }
  function codeExplain(sku) {
    const tone = TONE_BY_ID[sku.toneId];
    if (sku.line === 'base') return '명도 ' + sku.level + ' · ' + tone.name + ' (' + tone.toneCode + ') — BASE TONE';
    if (sku.line === 'fashion') {
      if (sku.code === 'CL13') return '클리어13 — 모발을 밝혀주는 명도 조절제 (단독 타겟 불가)';
      return '명도 ' + sku.level + ' · ' + tone.name + ' (' + tone.toneCode + ')';
    }
    return '비비드 ' + (sku.toneCode || sku.code) + ' · ' + tone.name + ' — 레벨 표기 없음 (제조사 확인 필요)';
  }
  function openSkuModal(code) {
    hideToast();
    const s = SKU_BY[code]; if (!s) return;
    const t = TONE_BY_ID[s.toneId];
    state.modalCode = code;
    let h = '<div style="margin-top:2px">' + swatchHTML(s.code, { label: '', eager: true }) + '</div>' +
      '<h3 style="font-size:22px;font-weight:800;letter-spacing:-0.03em;margin-top:14px">' + esc(s.code) + ' <span style="font-size:15px;color:var(--ink-2)">' + esc(t.name) + '</span></h3>' +
      '<p style="font-size:13px;color:var(--ink-2);margin-top:4px">' + esc(codeExplain(s)) + '</p>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">' +
        '<span class="badge badge-plum">' + esc(LINES[s.line].name) + '</span>' +
        '<span class="badge badge-info">' + (s.line === 'base' ? '새치 30% 기준' : '틴트 헤어 기준') + '</span>' +
        (s.ratio ? '<span class="badge badge-ok">배합 ' + esc(s.ratio) + ' (' + ratioFor(s.level).label + ')</span>' : '<span class="badge badge-check">배합 비율 제조사 확인 필요</span>') +
        (t.needsCheck ? '<span class="badge badge-check">성분 수치 확인 필요</span>' : '') +
      '</div>' +
      '<p style="font-size:13px;color:var(--ink-2);margin-top:12px;line-height:1.6">' + esc(t.desc || t.hint) + '</p>';
    h += '<div class="card-title" style="margin-top:16px"><h3 style="font-size:13.5px">' + esc(t.toneCode) + ' 출시 호수</h3><span class="hint">' + t.codes.length + '개</span></div>' +
      '<div class="shade-row">' + t.codes.map(function (c) {
        const cs = SKU_BY[c];
        return '<button type="button" class="shade-pill' + (c === s.code ? ' is-active' : '') + '" data-act="modal-shade" data-code="' + esc(c) + '">' +
          swatchHTML(c, { label: '' }) + '<span>' + (cs.level != null ? (t.isClear ? 'CL13' : cs.level + '호') : c) + '</span></button>';
      }).join('') + '</div>';
    if (t.pigments && Object.keys(t.pigments).length) {
      h += '<div class="card-title" style="margin-top:16px"><h3 style="font-size:13.5px">색소 분포</h3><span class="hint">참고 그래프 기준' + (t.approx ? ' · 근사치' : '') + '</span></div>' +
        stackbarHTML(t.pigments) + legendHTML(t.pigments);
    }
    if (t.caution) h += '<div class="callout callout-warn" style="margin-top:14px"><span class="c-ico">💡</span><div>' + esc(t.caution) + '</div></div>';
    h += s.code === 'CL13'
      ? '<div class="callout callout-info" style="margin-top:16px"><span class="c-ico">ℹ️</span><div>CL13은 명도 조절제라 단독 타깃으로는 쓸 수 없어요. <b>믹스에 담기</b>로 다른 컬러에 섞어 주세요.</div></div>' +
        '<div class="btn-row" style="margin-top:12px"><button type="button" class="btn btn-primary btn-sm" data-act="modal-mix" data-code="CL13">CL13 전용 슬롯에 담기</button></div>'
      : '<div class="btn-row" style="margin-top:16px">' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="modal-diag" data-code="' + esc(s.code) + '">이 컬러로 진단</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-act="modal-mix" data-code="' + esc(s.code) + '">믹스에 담기</button></div>';
    $('#modalBody').innerHTML = h;
    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal() { state.pendingBlack = null; $('#modal').hidden = true; document.body.style.overflow = ''; }

  function openVividBlackModal() {
    hideToast();
    $('#modalBody').innerHTML =
      '<h3 style="font-size:20px;font-weight:800;letter-spacing:-0.03em;margin-top:6px">VIVID Black, 잠깐 확인할게요</h3>' +
      '<div class="callout callout-warn" style="margin-top:12px"><span class="c-ico">⚠️</span><div><b class="callout-title">톤업(밝히기) 용도로는 쓸 수 없어요</b>VIVID Black은 <b>틴트 헤어(아주 밝은 모발)</b> 기준 비비드 톤이에요. 밝히는 톤업이 아니라 <b>어두운 톤다운·포인트</b> 목적으로만 사용하세요.</div></div>' +
      '<div class="callout callout-info" style="margin-top:10px"><span class="c-ico">ℹ️</span><div>Black의 레벨·배합 비율은 카탈로그에 표기되어 있지 않아 <b>제조사 확인 필요</b>예요. 이대로 진행하면 비율을 1:1 임시 적용해 계산해 드려요.</div></div>' +
      '<div class="btn-row" style="margin-top:16px">' +
      '<button type="button" class="btn btn-secondary" data-act="close-modal">다른 색 고르기</button>' +
      '<button type="button" class="btn btn-primary" data-act="vivid-black-ok">확인했어요</button></div>';
    $('#modal').hidden = false; document.body.style.overflow = 'hidden';
  }
  function startDiagFromSku(code) {
    const s = SKU_BY[code]; if (!s) return;
    const d = state.diag;
    d.area = 'full';
    const lv = s.level != null ? s.level : 9;
    d.tgt.source = 'designer';
    d.tgt.forcedCode = code;
    d.tgt.level = lv;
    d.tgt.family = familyFromTone(s.toneId) || d.tgt.family || 'NB';
    d.sub = lv > d.cur.level ? 'up' : 'down';
    switchTab('diag');
    refreshAll();
    toast(code + ' 컬러를 원하는 머리로 담았어요');
  }
  function applyVividBlackOk() {
    const p = state.pendingBlack; state.pendingBlack = null; closeModal();
    if (!p) return;
    if (p.ctx === 'diag') { startDiagFromSku(p.code); return; }
    if (p.ctx === 'mix') {
      let idx = (p.slot != null && state.mix.slots[p.slot]) ? p.slot : state.mix.slots.findIndex(function (s) { return !s.code; });
      if (idx < 0) idx = state.mix.slots.length - 1;
      const slot = state.mix.slots[idx];
      slot.code = p.code;
      if (!(slot.val > 0)) slot.val = state.mix.mode === '%' ? 25 : 20;
      if (state.tab !== 'mix') switchTab('mix');
      renderMixSlots(); renderMix();
      toast(p.code + '을(를) 믹스에 담았어요');
      return;
    }
    toast('VIVID Black을 골랐어요');
  }

  /* ---------------------------------------------------------
     13. 공식 가이드 (하위 화면)
  --------------------------------------------------------- */
  function openGuide() {
    hideToast();
    renderGuide();
    $('#subscreen-guide').classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
  function closeGuide() { $('#subscreen-guide').classList.remove('is-open'); document.body.style.overflow = ''; }
  function renderGuide() {
    const body = $('#guideBody'); if (!body) return;
    let h = '';
    // 안전 고지 (차단하지 않는 참고 안내)
    h += '<section class="card" style="margin-top:6px"><div class="card-title"><h3>안전 고지</h3><span class="hint">참고용 · 흐름을 막지 않아요</span></div>' +
      '<div class="callout callout-info"><span class="c-ico">ℹ️</span><div>과거 염색으로 인한 알레르기 증상(붉어짐·가려움·부종)이 있으면 어떤 염색약도 사용하지 마세요. 시술 전 피부 테스트를 권장해요. · (주)브넬 소비자 상담실 1577-9111</div></div>' +
      '<p class="fine-print">공식 고지 문구는 카탈로그에 기재된 내용이며, 앱 흐름에서는 별도 알레르기 질문으로 진행을 막지 않습니다.</p></section>';

    h += '<section class="card"><div class="card-title"><h3>공식 배합 비율 · 사용법</h3><span class="hint">카탈로그 p.04</span></div>' +
      '<table class="official-table"><thead><tr><th>1제 레벨</th><th>9레벨 이하</th><th>11레벨</th><th>13레벨</th></tr></thead>' +
      '<tbody><tr><td>1제 : 2제</td><td><b>1 : 1</b></td><td><b>1 : 2</b></td><td><b>1 : 3</b></td></tr></tbody></table>' +
      '<div class="divider"></div>' +
      '<div class="card-title"><h3 style="font-size:14px">How to Use</h3><span class="hint">자연 방치 20~30분</span></div>' +
      '<ol class="tip-list">' +
      '<li><b>카운셀링 · 약제 선정</b></li><li><b>블로킹 &amp; 약제 선정</b></li><li><b>약제 도포</b></li>' +
      '<li><b>자연 방치 20~30분</b> — 20분 컬러 체크 → 30분 종료</li><li><b>컬러 체크</b></li><li><b>애프터 샴푸</b></li><li><b>마무리</b></li></ol>' +
      '<div class="divider"></div>' +
      '<div class="card-title"><h3 style="font-size:14px">산화제 라인업</h3><span class="hint">3% · 6% · 9%</span></div>' +
      '<div class="oxid-grid">' +
      '<div class="oxid-card"><strong>3%</strong><span>세부 용도<br>제조사 확인 필요</span></div>' +
      '<div class="oxid-card is-chart"><strong>6%</strong><span>색상표 기준<br>(OX6)</span></div>' +
      '<div class="oxid-card"><strong>9%</strong><span>세부 용도<br>제조사 확인 필요</span></div></div>' +
      '<p class="fine-print">카탈로그 색상표는 OX6(6%) 기준이에요. 3% · 9% 선택 시 결과가 다를 수 있어요. 산화제별 세부 용도·사용 기준은 카탈로그에 표기되어 있지 않아 「제조사 확인 필요」로 표시해요.</p>' +
      '</section>';

    h += '<section class="card"><div class="card-title"><h3>숫자 코드 읽는 법</h3><span class="hint">예: 11-13</span></div>' +
      '<div class="callout callout-plum"><span class="c-ico">🔢</span><div><b class="callout-title">11-13 → 명도 11 · 포기 그레이지(13)</b>앞의 숫자가 <b>완성 명도(레벨)</b>, 뒤가 <b>색상(톤)</b>이에요. BASE TONE은 앞에 B가 붙어요 (예: B9-NB → 레벨 9 · 브라운).</div></div>' +
      '<div class="divider"></div>' +
      '<div class="tip-list">' +
      '<li><b>BASE TONE 색상표</b> — 새치 30% 헤어 기준 · 8종 · 28호수 (B-NB 3~9, B-GB 4~8, B-OB 3~8, B-ID · B-FG · B-MG · B-RS · B-VR은 5·7호만)</li>' +
      '<li><b>FASHION TONE 색상표</b> — 아주 밝은 틴트 헤어 기준 · 홀수 레벨만 (5 · 7 · 9 · 11 · 13) · 10종 · 35호수 (CL13 포함)</li>' +
      '<li><b>VIVID TONE 색상표</b> — 아주 밝은 틴트 헤어 기준 · 6종 (9-31 스모크 · 9-32 블루 · 9-33 바이올렛 · 9-34 레드 · 9-35 블루블랙 · Black)</li>' +
      '</div></section>';

    h += '<section class="card"><div class="card-title"><h3>제조사 확인 필요 항목</h3><span class="hint">카탈로그에 없는 값</span></div>' +
      '<ul class="tip-list">' +
      '<li><b>산화제 3% · 9%의 세부 용도 · 사용 기준</b> — 카탈로그는 6% 색상표 기준만 안내</li>' +
      '<li><b>새치 30% 이상 배합 비율</b> — BASE 병행 비율 표기 없음</li>' +
      '<li><b>VIVID 전용 배합 비율 · 상한 비율</b> — 비비드 톤 비율 표기 없음</li>' +
      '<li><b>VIVID Black의 레벨 · 배합 비율</b> — 숫자 코드 없음</li>' +
      '<li><b>교차(타 톤) 혼합 허용 여부</b></li>' +
      '<li><b>CL13 권장 혼합 비율</b> — 「명도 조절제」 표기만 있음</li>' +
      '</ul></section>';

    h += '<section class="card"><div class="card-title"><h3>현장 보색 중화 가이드</h3><span class="hint">반대 색을 소량 넣어 잔존기 정리</span></div>' +
      '<div class="zone-grid">' +
      '<div class="zone-card"><div class="z-head"><strong>초록 ↔ 빨강</strong><span class="badge badge-plum">붉은기엔 그린·올리브</span></div><div class="z-body"><b>B-OB · B-MG · MB</b> 계열</div></div>' +
      '<div class="zone-card"><div class="z-head"><strong>파랑 ↔ 주황</strong><span class="badge badge-plum">주황기엔 블루</span></div><div class="z-body"><b>10 · 9-32 BLUE · B-ID</b> 계열</div></div>' +
      '<div class="zone-card"><div class="z-head"><strong>보라 ↔ 노랑</strong><span class="badge badge-plum">노란기엔 퍼플</span></div><div class="z-body"><b>12 · 60 · 9-33 Violet</b> 계열</div></div>' +
      '</div><p class="fine-print">보색 배합 비율은 참고 · 제조사 확인 필요.</p></section>';

    const graphs = { all: 'assets/graphs/graph-all.webp', base: 'assets/graphs/graph-base.webp', fashion: 'assets/graphs/graph-fashion.webp', vivid: 'assets/graphs/graph-vivid.webp' };
    h += '<section class="card"><div class="card-title"><h3>색소 분포 그래프</h3><span class="hint">참고 그래프 · 일부 근사치</span></div>' +
      '<div class="graph-tabs">' + [['all', '전체 23색'], ['base', 'BASE 8'], ['fashion', 'FASHION 9'], ['vivid', 'VIVID 6']].map(function (g) {
        return '<button type="button" class="chip' + (state.guideGraph === g[0] ? ' is-active' : '') + '" style="flex:none;height:34px;font-size:12.5px" data-act="guide-graph" data-g="' + g[0] + '">' + g[1] + '</button>';
      }).join('') + '</div>' +
      '<figure class="graph-view"><img id="guideGraphImg" src="' + graphs[state.guideGraph] + '" alt="VENEL 색소 분포 그래프"></figure></section>';

    h += '<section class="card"><div class="card-title"><h3>브랜드 특징 · 안전 고지</h3><span class="hint">카탈로그 p.02 · p.06</span></div>' +
      '<ul class="tip-list">' +
      '<li><b>동양인 붉은기 억제 블루 베이스 처방</b> — 붉고 탁한 언더톤을 억제</li>' +
      '<li><b>보습 컨디셔닝 포뮬러</b> — 꿀 · 솔비톨 · 들장미추출물</li>' +
      '<li><b>과거 염색 알레르기 이력자는 사용 금지</b> · 시술 전 피부 테스트 권장</li>' +
      '<li><b>(주)브넬 소비자 상담실 1577-9111</b></li>' +
      '</ul></section>';

    h += '<p class="fine-print" style="text-align:center;margin-top:18px">VENEL COLOR LAB v3.2 · 모든 계산과 사진 분석은 기기(브라우저) 안에서만 처리되며 외부 서버로 전송하지 않습니다.</p>';
    body.innerHTML = h;
  }

  /* ---------------------------------------------------------
     14. 계량 모드 (저울 앞)
  --------------------------------------------------------- */
  function planToWeigh(plan) {
    const items = [];
    const k = plan.area === 'root' ? '1제 A' : '1제';
    items.push({ k: k, name: plan.sku.code + (plan.sku.level != null ? ' ' + plan.sku.level + '호' : ''), g: plan.grams.one });
    items.push({ k: '2제', name: '산화제 ' + plan.oxidant + (plan.ratioInfo.known ? ' · ' + plan.ratioInfo.text : ' · 비율 확인 필요'), g: plan.grams.two });
    items.push({ k: '총량', name: '1제 + 2제 합계', g: plan.grams.total, total: true });
    return { items: items, totalG: plan.grams.total, source: plan.area === 'root' ? '뿌리 염색 처방' : '진단 처방' };
  }
  function getWeighRecipe() {
    const mixActive = state.mix.slots.some(function (s) { return s.code && s.val > 0; }) || (state.mix.cl13.on && state.mix.cl13.val > 0);
    if (mixActive) {
      const mixW = mixToWeigh();
      if (mixW) { mixW.source = '믹스 계산기'; return mixW; }
    }
    if (state.lastPlan) return planToWeigh(state.lastPlan);
    return null;
  }
  function openWeigh(planOpt) {
    const rec = planOpt ? planToWeigh(planOpt) : getWeighRecipe();
    if (!rec) { toast('먼저 진단 처방을 만들거나 믹스 계산기에 제품을 담아 주세요'); return; }
    const totalStep = rec.items.find(function (it) { return it.total; });
    rec.items = rec.items.filter(function (it) { return it.g != null && it.g > 0; });
    if (!rec.items.some(function (it) { return it.total; }) && totalStep && totalStep.g) rec.items.push(totalStep);
    weigh.items = rec.items; weigh.done = rec.items.map(function () { return false; });
    weigh.source = rec.source;
    weigh.open = true;
    renderWeigh();
    $('#weighOverlay').classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
  function closeWeigh() { weigh.open = false; $('#weighOverlay').classList.remove('is-open'); document.body.style.overflow = ''; }
  function renderWeigh() {
    const body = $('#weighBody'); if (!body) return;
    const items = weigh.items;
    const totalIdx = items.findIndex(function (it) { return it.total; });
    const allDone = weigh.done.every(function (d) { return d; });
    let cum = 0;
    for (let i = 0; i < items.length; i++) { if (weigh.done[i] && !items[i].total) cum += items[i].g || 0; }
    let h = '<div class="weigh-hint"><span>🧤</span><span>장갑 끼우고 시작 · 큰 숫자를 보고 저울에 올려요 · ' + esc(weigh.source || '') + '</span></div>' +
      '<div class="weigh-progress"><span>진행 ' + weigh.done.filter(Boolean).length + ' / ' + items.length + ' 단계</span><span>지금까지 ' + fmtNum(cum) + 'g</span></div>' +
      '<div class="weigh-steps">' +
      items.map(function (it, i) {
        const cls = 'weigh-step' + (weigh.done[i] ? ' is-done' : '') + (it.total ? ' is-total' : '');
        return '<button type="button" class="' + cls + '" data-act="weigh-check" data-i="' + i + '">' +
          '<span class="ws-l"><span class="ws-k">' + esc(it.k) + '</span><span class="ws-n">' + esc(it.name) + '</span></span>' +
          '<span style="display:flex;align-items:center;gap:12px"><span class="ws-g">' + fmtNum(it.g) + '<small>g</small></span><span class="ws-check">✓</span></span></button>';
      }).join('') + '</div>';
    if (allDone) h += '<div class="weigh-done"><div class="big">계량 완료! 🎉</div><p>총 ' + fmtNum(items[totalIdx] ? items[totalIdx].g : cum) + 'g · 바로 도포하세요</p></div>';
    h += '<div class="weigh-foot">※ 1제 → 2제 순서로 담고, 총량이 맞으면 바로 도포하세요.<br>※ 20분 컬러체크 · 30분 종료 · 과거 알레르기 이력자는 사용하지 마세요.</div>' +
      '<div class="weigh-btns"><button type="button" class="btn btn-secondary" data-act="weigh-reset">처음부터</button>' +
      '<button type="button" class="btn btn-primary" data-act="close-weigh">' + (allDone ? '완료 · 닫기' : '닫기') + '</button></div>';
    body.innerHTML = h;
  }

  /* ---------------------------------------------------------
     15. 복사용 텍스트
  --------------------------------------------------------- */
  function planCopyText(plan, ctx) {
    const sku = plan.sku, tone = plan.tone, r = plan.ratioInfo;
    const svc = plan.area === 'root'
      ? '뿌리 염색 (' + (plan.rootType === 'grey' ? '새치 커버' : plan.rootType === 'black' ? '검은 뿌리 맞추기' : plan.rootType === 'bleach' ? '탈색모 뿌리' : '뿌리 전용') + ' · 신생모 ' + (plan.rootLen === 'long' ? '2cm 초과' : '1~2cm') + ')'
      : '전체 염색 (' + (state.diag.sub === 'up' ? '톤업' : '톤다운') + ')';
    const L = [];
    L.push('[VENEL COLOR LAB v3.2 처방]');
    L.push('■ 시술 : ' + svc);
    L.push('■ 현재 모발 : ' + (plan.area === 'root'
      ? (plan.lengthLevel != null
        ? '자란 뿌리 ' + plan.currentLevel + '레벨 (신생모 기준) · 기염색 기장 ' + plan.lengthLevel + '레벨 (참고용)'
        : plan.currentLevel + '레벨 · 기염색 기장 기준')
      : plan.currentLevel + '레벨 · ' + HISTORY[plan.history].sub) + ' · 새치 ' + GREY[plan.grey].sub);
    L.push('■ 목표 컬러 : ' + sku.code + ' ' + tone.name + (sku.level != null ? ' (' + sku.level + '호)' : '') + ' · ' + LINES[sku.line].name);
    L.push('■ 제품 : 1제 ' + sku.code + ' ' + fmtNum(plan.grams.one) + 'g + 2제 산화제 ' + plan.oxidant + ' ' + fmtNum(plan.grams.two) + 'g = 총 ' + fmtNum(plan.grams.total) + 'g');
    L.push('■ 배합 비율 : ' + (r.known ? r.text + ' (' + r.label + ')' : '제조사 확인 필요 (1:1 임시 적용)'));
    L.push('■ 방치 : 자연 방치 20~30분 (20분 컬러 체크 → 30분 종료)');
    L.push('■ 색상표 기준 : ' + (plan.line === 'base' ? '새치 30% 헤어' : '아주 밝은 틴트 헤어') + ' · 기준 산화제 6% (OX6)');
    if (plan.seniorReasons.length) L.push('■ 확인 필요 : 선배 디자이너 확인 (' + plan.seniorReasons.join(' · ') + ')');
    if (plan.infeasible && plan.alternative) L.push('■ 1회 시술 대안 : ' + plan.alternative.title + ' — ' + plan.alternative.text);
    plan.warnings.forEach(function (w) { L.push('■ 주의 : ' + w.title + ' — ' + w.text); });
    if (plan.area === 'root') L.push('■ 뿌리 체크 : ' + (plan.rootType === 'grey'
      ? '섹션 4등분 · 뿌리부터 밀착 도포 · 경계선 겹침 금지(띠 방지) · 일반 20~30분 타이머'
      : '섹션 4등분 · 두피 1cm 띄우기 · 경계선 겹침 금지(띠 방지)') + ' · 도포 순서: 현장 참고 / 제조사·원장님 확인 필요');
    L.push('※ 과거 염색 알레르기 이력자 사용 금지 · (주)브넬 소비자 상담실 1577-9111');
    return L.join('\n');
  }
  function mixCopyText() {
    const m = computeMix(); if (!m) return '';
    const unit = m.isPct ? '%' : 'g';
    const L = [];
    L.push('[VENEL COLOR LAB 믹스 처방]');
    L.push('■ 1제 합계 : ' + (m.isPct ? '100%' : fmtNum(m.oneTotal) + 'g'));
    m.items.forEach(function (it, i) {
      const lbl = it.cl13 ? 'CL13' : String.fromCharCode(65 + i);
      L.push('   1제 ' + lbl + ' : ' + it.code + ' ' + fmtNum(it.val) + unit + (it.ri.known ? ' → 2제 ' + (m.isPct ? '1 : ' + it.ri.b : fmtNum(it.ox) + 'g') : ' (비율 제조사 확인 필요)'));
    });
    if (!m.isPct) L.push('■ 2제(산화제) 합계 : ' + (m.anyUnknown ? '일부 확인 필요' : fmtNum(m.oxTotal) + 'g') + ' · 총량 ' + fmtNum(m.oneTotal + (m.anyUnknown ? 0 : m.oxTotal)) + 'g');
    if (m.hex) L.push('■ 예상 색감 : ' + m.hex.toUpperCase());
    if (m.turb) L.push('■ 탁색 경고 : ' + m.turb.text);
    L.push('※ 튜브별 비율 가중 합산 · 카탈로그에 없는 비율은 제조사 확인 필요 · 과거 알레르기 이력자 사용 금지');
    return L.join('\n');
  }

  /* ---------------------------------------------------------
     16. 탭 · 액션 · 이벤트
  --------------------------------------------------------- */
  function switchTab(tab) {
    state.tab = tab;
    $$('.panel').forEach(function (p) { p.classList.toggle('is-active', p.id === 'view-' + tab); });
    $$('.nav-btn').forEach(function (b) {
      const on = b.dataset.tab === tab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (tab === 'diag') { renderDiagBanners(); refreshAll(); }
    if (tab === 'mix') { renderMixSlots(); renderMix(); }
    if (tab === 'atlas') { renderAtlas(); }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  }

  function handleAct(el) {
    const act = el.dataset.act;
    const d = state.diag;
    switch (act) {
      case 'open-guide': closeModal(); openGuide(); break;
      case 'close-guide': closeGuide(); break;
      case 'close-modal': closeModal(); break;
      case 'dismiss-night': state.nightDismissed = true; saveLS('venel_v2_night', true); renderDiagBanners(); break;
      case 'open-weigh': openWeigh(null); break;
      case 'close-weigh': closeWeigh(); break;
      case 'weigh-check': {
        const i = Number(el.dataset.i);
        weigh.done[i] = !weigh.done[i];
        if (weigh.done[i]) vibrate(20);
        renderWeigh();
        if (weigh.done.every(Boolean)) { toast('계량 완료! 바로 도포하세요'); beep(); }
        break;
      }
      case 'weigh-reset': weigh.done = weigh.items.map(function () { return false; }); renderWeigh(); break;

      /* 진단 */
      case 'diag-area': setArea(el.dataset.v); break;
      case 'diag-sub': setSub(el.dataset.v); break;
      case 'diag-revert': revertToPhoto(el.dataset.side); break;
      case 'diag-level': {
        const side = el.dataset.side; const lv = Number(el.dataset.v);
        if (side === 'current') { d.cur.source = 'designer'; d.cur.level = lv; }
        else { d.tgt.source = 'designer'; d.tgt.level = lv; d.tgt.forcedCode = null; }
        refreshAll();
        toast((side === 'current' ? '현재 머리' : '원하는 머리') + ' ' + lv + '레벨 · 디자이너 선택값 적용');
        break;
      }
      case 'diag-family': {
        const side = el.dataset.side; const fid = el.dataset.v;
        const fam = FAM_BY[fid]; if (!fam) break;
        if (side === 'current') {
          d.cur.source = 'designer'; d.cur.family = fid; d.cur.undertone = fam.undertone;
        } else {
          d.tgt.source = 'designer'; d.tgt.family = fid; d.tgt.forcedCode = null;
        }
        refreshAll();
        toast((side === 'current' ? '현재 머리' : '원하는 머리') + ' 색감 · ' + fam.label + '(' + fam.code + ') 적용');
        break;
      }
      case 'diag-history': d.cur.history = el.dataset.v; refreshAll(); break;
      case 'diag-grey': d.cur.grey = el.dataset.v; refreshAll(); break;
      case 'diag-root-hist': d.rootHistory = el.dataset.v; refreshAll(); break;
      case 'diag-rootlen': d.rootLen = el.dataset.v; refreshAll(); break;
      case 'diag-greyamt': d.greyAmt = el.dataset.v; refreshAll(); break;
      case 'diag-length': {
        d.lengthLevel = Number(el.dataset.v);
        if (!d.tgt.source) d.tgt.level = d.lengthLevel;
        refreshAll(); break;
      }
      case 'diag-oxid': d.oxidant = el.dataset.v; refreshAll(); break;
      case 'diag-total': d.totalG = Number(el.dataset.v); refreshAll(); break;
      case 'diag-reset': state.diag = freshDiag(); resetPhotos(); timerReset(); timer.twoStage = false; refreshAll(); toast('진단을 처음부터 다시 시작해요'); break;
      case 'rank-weigh': {
        const rank = Number(el.dataset.rank);
        const p = state.rankPlans && state.rankPlans[rank];
        if (p) openWeigh(p);
        break;
      }
      case 'rank-copy': {
        const rank = Number(el.dataset.rank);
        const p = state.rankPlans && state.rankPlans[rank];
        if (p) copyText(planCopyText(p, p.area === 'root' ? 'root' : 'diag'), (rank === 1 ? '1순위' : '2순위') + ' 처방을 복사했어요');
        break;
      }

      /* 사진 */
      case 'photo-auto': {
        const side = el.dataset.side; const st = photos[side];
        if (!st.has) { toast('먼저 사진을 올려 주세요'); break; }
        if (st.cands && st.cands.mid) { selectCand(side, 'mid'); toast('중간(기준) 후보를 선택했어요'); }
        else {
          pushUndo(st);
          st.points = [{ id: st.pid++, x: 0.5, y: 0.3, kind: 'manual' }];
          st.activeCand = null;
          applyPhotoPoints(side);
          toast('가운데를 샘플했어요');
        }
        break;
      }
      case 'photo-white': {
        const side = el.dataset.side; const st = photos[side];
        if (!st.has) { toast('먼저 사진을 올려 주세요'); break; }
        if (st.calibrating) { st.calibrating = false; el.classList.remove('is-on'); toast('보정을 취소했어요'); break; }
        st.calibrating = true; el.classList.add('is-on'); toast('사진 속 흰 종이 부분을 탭해 주세요');
        break;
      }
      case 'photo-clear': {
        const side = el.dataset.side; const st = photos[side];
        if (!st.has) break;
        pushUndo(st);
        st.points = []; st.activeCand = null;
        applyPhotoPoints(side);
        toast('샘플 점을 비웠어요 — 사진을 탭하거나 후보를 고르세요');
        break;
      }
      case 'photo-undo': undoPhoto(el.dataset.side); break;
      case 'cand-pick': selectCand(el.dataset.side, el.dataset.cand); break;
      case 'pt-del': deletePoint(el.dataset.side, Number(el.dataset.id)); break;

      /* 실전 계산기 2종 + 비율 → 그램(g) 계산기 */
      case 'calc-preset': {
        const kind = el.dataset.kind; const i = Number(el.dataset.i);
        if (kind === 'ratio') {
          const rp = RATIO_PRESETS[i]; if (!rp) break;
          calcRatio.items = rp.items.map(function (v) { return { v: v }; });
          calcRatio.total = rp.total;
          renderRatioFields(); renderCalcResults();
          toast('예시 값을 넣었어요 · ' + rp.label);
          break;
        }
        const p = (kind === 'ox' ? OX_PRESETS : LVL_PRESETS)[i];
        if (!p) break;
        calcState[kind] = { a: p.a, b: p.b, t: p.t, total: p.total };
        $$('[data-calc="' + kind + '"]').forEach(function (inp) { inp.value = calcState[kind][inp.dataset.key]; });
        renderCalcResults();
        toast('예시 값을 넣었어요 · ' + p.label);
        break;
      }
      case 'calc-ratio-add': {
        if (calcRatio.items.length >= 8) { toast('최대 8항목까지 나눌 수 있어요'); break; }
        calcRatio.items.push({ v: '' });
        renderRatioFields(); renderCalcResults();
        break;
      }
      case 'calc-ratio-del': {
        const i = Number(el.dataset.i);
        if (calcRatio.items.length <= 2) break;
        calcRatio.items.splice(i, 1);
        renderRatioFields(); renderCalcResults();
        break;
      }

      /* 믹스 */
      case 'mix-mode': state.mix.mode = el.dataset.v; renderMixSlots(); renderMix(); break;
      case 'mix-add': mixAddSlot(); break;
      case 'mix-remove': {
        const i = Number(el.dataset.i);
        state.mix.slots[i] = { code: '', val: 0 };
        state.mix.slots.sort(function (x, y) { return (y.code ? 1 : 0) - (x.code ? 1 : 0); });
        renderMixSlots(); renderMix(); break;
      }
      case 'cl13-toggle': state.mix.cl13.on = !state.mix.cl13.on; if (state.mix.cl13.on && !state.mix.cl13.val) state.mix.cl13.val = 10; renderMixSlots(); renderMix(); break;
      case 'mix-total-set': {
        state.mix.totalG = Number(el.dataset.v);
        $$('[data-act="mix-total-set"]').forEach(function (c) { c.classList.toggle('is-active', Number(c.dataset.v) === state.mix.totalG); });
        const inp = $('#mixTotalInput'); if (inp) inp.value = state.mix.totalG;
        break;
      }
      case 'mix-inverse': inverseMix(); break;
      case 'mix-copy': { const t = mixCopyText(); if (t) copyText(t, '믹스 처방을 복사했어요'); else toast('담긴 제품이 없어요'); break; }

      /* 도감 */
      case 'atlas-line': state.atlas.line = el.dataset.v; renderAtlas(); break;
      case 'atlas-level': state.atlas.level = el.dataset.v; renderAtlas(); break;
      case 'atlas-open': closeModal(); openSkuModal(el.dataset.code); break;
      case 'modal-shade': closeModal(); openSkuModal(el.dataset.code); break;
      case 'modal-diag': {
        const code = el.dataset.code; closeModal();
        if (code === 'Black') { state.pendingBlack = { ctx: 'diag', code: code }; openVividBlackModal(); break; }
        startDiagFromSku(code);
        break;
      }
      case 'modal-mix': {
        const code = el.dataset.code; closeModal();
        if (code === 'Black') {
          let idx = state.mix.slots.findIndex(function (s) { return !s.code; });
          if (idx < 0) idx = state.mix.slots.length - 1;
          state.pendingBlack = { ctx: 'mix', code: code, slot: idx };
          openVividBlackModal();
          break;
        }
        if (code === 'CL13') { state.mix.cl13.on = true; if (!state.mix.cl13.val) state.mix.cl13.val = 10; }
        else {
          let idx = state.mix.slots.findIndex(function (s) { return !s.code; });
          if (idx < 0) idx = state.mix.slots.length - 1;
          state.mix.slots[idx] = { code: code, val: 20 };
        }
        switchTab('mix'); renderMixSlots(); renderMix(); toast(code + '을(를) 믹스에 담았어요');
        break;
      }
      case 'vivid-black-ok': applyVividBlackOk(); break;

      /* 가이드 */
      case 'guide-graph': {
        state.guideGraph = el.dataset.g;
        const map = { all: 'assets/graphs/graph-all.webp', base: 'assets/graphs/graph-base.webp', fashion: 'assets/graphs/graph-fashion.webp', vivid: 'assets/graphs/graph-vivid.webp' };
        const img = $('#guideGraphImg'); if (img) img.src = map[state.guideGraph];
        $$('[data-act="guide-graph"]').forEach(function (c) { c.classList.toggle('is-active', c.dataset.g === state.guideGraph); });
        break;
      }

      /* 타이머 */
      case 'timer-toggle': timerToggle(); break;
      case 'timer-reset': timerReset(); break;
      case 'gap-set': timer.gapMin = Number(el.dataset.v); timer.fired = {}; renderTimerGapChips(); updateTimerUI(); break;
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      const tabEl = e.target.closest('[data-tab]');
      if (tabEl) { switchTab(tabEl.dataset.tab); return; }
      const actEl = e.target.closest('[data-act]');
      if (!actEl) return;
      if (actEl.disabled) return;
      handleAct(actEl);
    });

    // 파일 업로드
    ['current', 'target'].forEach(function (side) {
      const input = $('#file-' + side), drop = $('#drop-' + side);
      if (input) input.addEventListener('change', function (ev) { loadPhotoTo(side, ev.target.files[0]); ev.target.value = ''; });
      if (drop) {
        drop.addEventListener('click', function (ev) {
          if (ev.target.closest('.photo-reset')) return;
          if (ev.target.closest('canvas') || ev.target.closest('.dots')) return;
          if (!photos[side].has) input.click();
        });
        drop.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (!photos[side].has) input.click(); } });
      }
      const reset = $('#reset-' + side);
      if (reset) reset.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const st = photos[side];
        st.has = false; st.points = []; st.gains = null; st.calibrating = false; st.last = null;
        st.cands = null; st.activeCand = null; st.undoStack = []; st.draggingId = null;
        if (st.ctx) st.ctx.clearRect(0, 0, st.canvas.width, st.canvas.height);
        st.canvas.hidden = true;
        drop.classList.remove('has-photo');
        reset.hidden = true;
        const wb = $('[data-act="photo-white"][data-side="' + side + '"]'); if (wb) wb.classList.remove('is-on');
        updatePhotoUI(side);
        if (side === 'current' && state.diag.cur.source === 'photo') { state.diag.cur.source = null; renderDiagDynamic(); }
        if (side === 'target' && state.diag.tgt.source === 'photo') { state.diag.tgt.source = null; state.diag.tgt.forcedCode = null; renderDiagDynamic(); }
      });
    });

    // 믹스 입력 (위임)
    document.addEventListener('change', function (e) {
      const sel = e.target.closest('select[data-mix-sku]');
      if (sel) {
        const i = Number(sel.dataset.mixSku);
        const code = sel.value;
        if (code === 'Black') { sel.value = state.mix.slots[i].code || ''; state.pendingBlack = { ctx: 'mix', code: code, slot: i }; openVividBlackModal(); return; }
        state.mix.slots[i].code = code;
        if (code && !(state.mix.slots[i].val > 0)) state.mix.slots[i].val = state.mix.mode === '%' ? 25 : 20;
        if (!code) state.mix.slots[i].val = 0;
        renderMixSlots(); renderMix();
      }
    });
    document.addEventListener('input', function (e) {
      const calcIn = e.target.closest('input[data-calc]');
      if (calcIn) {
        const kind = calcIn.dataset.calc;
        if (kind === 'ratio') {
          if (calcIn.dataset.ratioTotal) calcRatio.total = calcIn.value;
          else calcRatio.items[Number(calcIn.dataset.ratioIdx)].v = calcIn.value;
        } else {
          calcState[kind][calcIn.dataset.key] = calcIn.value;
        }
        renderCalcResults();
        return;
      }
      const rng = e.target.closest('input[data-mix-range]');
      const num = e.target.closest('input[data-mix-num]');
      const c13r = e.target.closest('input[data-cl13-range]');
      const c13n = e.target.closest('input[data-cl13-num]');
      if (rng || num) {
        const i = Number((rng || num).dataset.mixRange || (rng || num).dataset.mixNum);
        const v = clamp(Number((rng || num).value) || 0, 0, 999);
        state.mix.slots[i].val = v;
        const other = rng ? $('input[data-mix-num="' + i + '"]') : $('input[data-mix-range="' + i + '"]');
        if (other) other.value = v;
        updateMixSlotMeta(i);
        renderMix();
      }
      if (c13r || c13n) {
        const v = clamp(Number((c13r || c13n).value) || 0, 0, 200);
        state.mix.cl13.val = v;
        const other = c13r ? $('input[data-cl13-num]') : $('input[data-cl13-range]');
        if (other) other.value = v;
        renderMixSlots(); renderMix();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('#modal').hidden) { closeModal(); return; }
      if ($('#weighOverlay').classList.contains('is-open')) { closeWeigh(); return; }
      if ($('#subscreen-guide').classList.contains('is-open')) closeGuide();
    });
    try {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq && mq.addEventListener) mq.addEventListener('change', function () { renderDiagBanners(); });
    } catch (e) {}
  }

  /* ---------------------------------------------------------
     17. 초기화
  --------------------------------------------------------- */
  function init() {
    if (loadLS('venel_v2_night', false)) state.nightDismissed = true;
    initPhoto('current');
    initPhoto('target');
    initMixUI();
    initCalcTools();
    bindEvents();
    renderDiagBanners();
    renderStrip($('#homeStrip'), HOME_STRIP);
    renderStrip($('#mixStrip'), ['11-13', '13-13', '11-CB', '9-CB', '9-10', '9-31', 'Black', 'CL13']);
    renderSub();
    renderRootExtra();
    renderDesignerCols();
    renderResult();
    updatePhotoUI('current');
    updatePhotoUI('target');
    renderAtlas();
    setInterval(function () { if (timer.running) { updateTimerUI(); checkTimerAlerts(); } }, 400);

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {}
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
