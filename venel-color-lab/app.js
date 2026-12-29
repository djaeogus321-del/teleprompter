/* =========================================================
   VENEL COLOR LAB v2.2 — app.js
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
    8: '밝은 갈색', 9: '밝은 브라운', 10: '아주 밝은 노랑', 11: '플래티넘 옐로', 12: '아주 연한 레몬'
  };
  const OXIDANTS = ['3%', '6%', '9%'];

  /* ---------------------------------------------------------
     1. 상태
  --------------------------------------------------------- */
  const state = {
    tab: 'home',
    safety: { allergy: null, patch: null },
    nightDismissed: false,
    beginner: freshBeginnerState(),
    root: freshRootState(),
    pro: {
      hair: { level: 6, history: 'virgin', undertone: 'neutral', grey: 'none' },
      target: { mode: 'venel', sku: null, match: null },
      oxidant: '6%', totalG: 60, pickLine: 'base', pickTone: 'B-NB'
    },
    mix: { mode: 'g', slots: [{ code: '', val: 0 }, { code: '', val: 0 }, { code: '', val: 0 }, { code: '', val: 0 }], cl13: { on: false, val: 0 }, totalG: 60 },
    atlas: { line: 'all', level: 'all' },
    guideGraph: 'all',
    modalCode: null,
    pendingBlack: null,
    lastPlan: null,
    lastPlanSource: null
  };

  const timer = { running: false, startAt: null, acc: 0, twoStage: false, gapMin: 10, fired: {} };
  const weigh = { open: false, items: [], done: [] };

  const photos = {
    current: { has: false, canvas: null, ctx: null, points: [], gains: null, calibrating: false },
    target: { has: false, canvas: null, ctx: null, points: [], gains: null, calibrating: false }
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
  // parts: [{code, pct}] → 정규화된 색소 % 객체
  function blendPigmentsFromCodes(parts) {
    const out = {}; let tot = 0;
    parts.forEach(function (pt) {
      const sku = SKU_BY[pt.code]; if (!sku) return;
      const tone = TONE_BY_ID[sku.toneId]; if (!tone) return;
      const pig = tone.pigments || {};
      let has = false;
      for (const k in pig) { if (pig[k]) has = true; }
      if (!has) return; // CL13 등 색소 미표기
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
  // 탁색(보색 충돌) 경고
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
  // SKU 배합 비율: 카탈로그 표기(레벨 기준). VIVID는 카탈로그에 비율 표기 없음 → 제조사 확인 필요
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
  function estimateLevel(l) { return clamp(Math.round(3 + (l - 12) / 78 * 9), 3, 12); }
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
  // 1회 시술 불가 시 현실 대안 1개
  function findAlternative(level, hist, sku) {
    const tone = TONE_BY_ID[sku.toneId];
    const maxDye = Math.min(12, level + (LIFT[hist] || LIFT.dyed)[0]);
    // 1) 같은 톤에서 1회에 도달 가능한 가장 높은 호수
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
    // 2) BASE 톤 대안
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

  /* buildPlan — 초보/뿌리/전문가 공통 단일 처방 엔진 */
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
    const level = o.level; // 뿌리 모드에서는 '자란 뿌리(신생모) 레벨'이 넘어옴 → 리프트·경고·LIFT 계산 기준
    const isRootArea = o.area === 'root';
    const isRootMode = o.mode === 'root' && isRootArea; // 뿌리 리터치 전용 모드(자란 뿌리 레벨 별도 입력)
    const isRootBleach = isRootMode && o.rootType === 'bleach'; // 탈색모 뿌리의 자란 뿌리 = 탈색 이력 없는 신생모
    // 탈색모 뿌리의 밝기·리프트·탈색 필요 계산만 버진모 기준. 손상·색 맞추기 리스크(선배 디자이너 확인)는 hist 그대로 유지
    const calcHist = isRootBleach ? 'virgin' : hist;
    const isGreyCover = isRootArea && o.rootType === 'grey';
    const lengthLevel = o.lengthLevel != null ? o.lengthLevel : null; // 기염색 기장 밝기 (색 맞추기 참고용)
    const plan = bleachPlan(level, calcHist, reqLevel);
    const warnings = [];
    const seniorReasons = [];

    // 색상표 기준 모발 안내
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

    // 선배 디자이너 확인 조건 (탈색모 뿌리는 계산 기준과 별개로 손상·색 맞추기 리스크 때문에 항상 유지)
    if (hist === 'bleach' && !isRootBleach) seniorReasons.push('탈색모');
    if (hist === 'black') seniorReasons.push('블랙 염색 이력');
    if (hist === 'damaged') seniorReasons.push('극손상 · 펌 잦음');
    if (o.grey === 'high') seniorReasons.push('새치 30% 이상');
    if (isRootBleach) seniorReasons.push('탈색모 뿌리');

    // 뿌리 모드 — 자란 뿌리(신생모) 레벨 기준 리프트 경고
    if (isRootMode) {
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

    // 1회 시술 불가 → 대안 1개
    let infeasible = false, alternative = null;
    if (plan.sessions >= 1 || !plan.feasible) {
      infeasible = true;
      alternative = findAlternative(level, calcHist, sku);
      seniorReasons.push('1회 시술로는 목표 밝기 도달이 어려움');
    }

    // 산화제 배지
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
      source: o.area === 'root' ? 'root' : (o.mode || 'beginner'),
      mode: o.mode || 'beginner',
      area: o.area || 'full',
      rootType: o.rootType || null,
      rootLen: o.rootLen || 'short',
      sku: sku, tone: tone, line: line,
      ratioInfo: ratioInfo,
      oxidant: o.oxidant,
      grams: grams,
      totalG: totalG,
      reqLevel: reqLevel,
      currentLevel: level,
      lengthLevel: lengthLevel,
      rootLevelMode: isRootMode,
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
     5. 스와치 HTML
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
  function levelScaleHTML(act, selected, attrs, maxLevel) {
    const maxLv = maxLevel || 12;
    let h = '<div class="level-scale" role="group" aria-label="모발 밝기 레벨">';
    for (let lv = 3; lv <= maxLv; lv++) {
      h += '<button type="button" class="level-btn' + (lv === selected ? ' is-active' : '') + '" data-act="' + act + '" data-v="' + lv + '"' + (attrs || '') + ' aria-label="' + lv + '레벨">' +
        '<i style="background:' + hairHex(lv, 'neutral') + '"></i><b>' + lv + '</b></button>';
    }
    return h + '</div>';
  }
  function oxidantChipsHTML(act, cur, lock9, extra) {
    return '<div class="chip-row">' + OXIDANTS.map(function (x) {
      const locked = lock9 && x === '9%';
      return '<button type="button" class="chip' + (cur === x ? ' is-active' : '') + '" data-act="' + act + '" data-v="' + x + '"' + (locked ? ' disabled aria-disabled="true"' : '') + (extra || '') + '>' +
        x + (x === '6%' ? '<small>색상표</small>' : '') + (locked ? ' 🔒' : '') + '</button>';
    }).join('') + '</div>';
  }
  function totalChipsHTML(act, cur, extra) {
    return '<div class="chip-row">' + [30, 60, 90].map(function (g) {
      return '<button type="button" class="chip' + (cur === g ? ' is-active' : '') + '" data-act="' + act + '" data-v="' + g + '"' + (extra || '') + '>' + g + 'g</button>';
    }).join('') + '</div>';
  }
  function pickerHTML(prefix, pickLine, pickTone, selectedCode) {
    const tones = TONES.filter(function (t) { return t.line === pickLine; });
    let h = '<div class="pick-line-row"><div class="seg" role="group" aria-label="라인 선택">' +
      ['base', 'fashion', 'vivid'].map(function (ln) {
        const cnt = SKUS.filter(function (s) { return s.line === ln; }).length;
        return '<button type="button" class="' + (pickLine === ln ? 'is-active' : '') + '" data-act="' + prefix + '-line" data-v="' + ln + '">' + LINES[ln].name.replace(' TONE', '') + ' <span style="opacity:.55">' + cnt + '</span></button>';
      }).join('') + '</div></div>';

    h += '<div class="tone-strip" role="group" aria-label="톤 선택">' + tones.map(function (t) {
      return '<button type="button" class="tone-pick' + (t.id === pickTone ? ' is-active' : '') + '" data-act="' + prefix + '-tone" data-v="' + esc(t.id) + '">' +
        swatchHTML(t.repCode, { label: '' }) +
        '<b>' + esc(t.toneCode) + '</b><span>' + esc(t.name) + '</span></button>';
    }).join('') + '</div>';

    const tone = TONE_BY_ID[pickTone] || tones[0];
    if (tone) {
      const inTone = selectedCode && SKU_BY[selectedCode] && SKU_BY[selectedCode].toneId === tone.id;
      const showCode = inTone ? selectedCode : tone.repCode;
      h += '<div class="tone-detail">' + swatchHTML(showCode, { label: showCode }) +
        '<h4>' + esc(tone.toneCode) + ' · ' + esc(tone.name) + '<span class="badge badge-plum">' + esc(LINES[tone.line].name) + '</span>' +
        (tone.needsCheck ? '<span class="badge badge-check">수치 확인 필요</span>' : '') +
        (tone.isClear ? '<span class="badge badge-info">명도 조절제</span>' : '') + '</h4>' +
        '<p>' + esc(tone.hint) + '</p>';
      if (tone.isClear) {
        h += '<div class="callout callout-info" style="margin-top:10px"><span class="c-ico">ℹ️</span><div><b class="callout-title">CL13은 명도 조절제예요</b>단독 타깃 컬러로는 쓸 수 없어요. 아래 믹스 계산기의 <b>CL13 전용 슬롯</b>에서 다른 컬러에 섞어 밝기를 조절해 주세요.</div></div>';
      } else {
        h += '<div class="shade-row">' + tone.codes.map(function (code) {
          const s = SKU_BY[code];
          const tag = s.level != null ? (tone.isClear ? 'CL13' : s.level + '호') : code;
          return '<button type="button" class="shade-pill' + (selectedCode === code ? ' is-active' : '') + '" data-act="' + prefix + '-shade" data-code="' + esc(code) + '" aria-label="' + esc(code) + '">' +
            swatchHTML(code, { label: '' }) + '<span>' + esc(tag) + '</span></button>';
        }).join('') + '</div>';
        h += '<p class="fine-print" style="margin-top:10px">출시 호수만 표시돼요 · ' + tone.codes.length + '개 호수 · 색상표 기준 : ' + (tone.line === 'base' ? '새치 30% 헤어' : '아주 밝은 틴트 헤어') + '</p>';
      }
      h += '</div>';
    }
    return h;
  }

  /* ---------------------------------------------------------
     6. 처방 결과 HTML (초보 · 뿌리 공통)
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
  function resultHeroHTML(sku, topBadge) {
    const tone = TONE_BY_ID[sku.toneId];
    return '<div class="result-hero">' + swatchHTML(sku.code, { label: '', eager: true, top: topBadge || '' }) +
      '<div class="rh-info"><div class="code">' + esc(sku.code) + '</div><div class="nm">' + esc(tone.name) +
      (sku.level != null ? ' · ' + sku.level + '호' : '') + ' · ' + esc(LINES[sku.line].name) + '</div></div></div>';
  }
  function planResultHTML(plan, ctx) {
    const sku = plan.sku, tone = plan.tone;
    const r = plan.ratioInfo;
    const oxidWarn = plan.oxidant !== '6%';
    const ratioText = r.known ? (r.text + ' (' + r.label + ')') : '제조사 확인 필요';
    const lock9 = ctx === 'root' || plan.area === 'root'; // 뿌리 리터치(초보 포함)에서는 9% 잠금
    let h = '<div class="result-wrap">';
    h += resultHeroHTML(sku, ctx === 'root' ? '뿌리 리터치' : '초보 처방');
    h += warningsHTML(plan);

    // 처방 카드
    h += '<section class="card rec-card">' +
      '<div class="card-title"><h3>한 통으로 끝내는 처방</h3><span class="hint">' + (plan.area === 'root' ? '뿌리 리터치' : '전체 염색') + ' · 총 ' + fmtNum(plan.totalG) + 'g</span></div>' +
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
      oxidantChipsHTML(ctx === 'root' ? 'r-oxid' : 'b-oxid', plan.oxidant, lock9) +
      (oxidWarn ? '<p class="fine-print">⚠️ 색상표는 6% 기준이에요. ' + esc(plan.oxidant) + ' 선택 시 결과가 다를 수 있고 세부 용도는 제조사 확인 필요예요.</p>' : '') +
      '<div class="divider"></div>' +
      '<div class="card-title" style="margin-bottom:8px"><h3 style="font-size:13.5px">총량 고정 역산</h3><span class="hint">과다계량 · 흐름 방지</span></div>' +
      totalChipsHTML(ctx === 'root' ? 'r-total' : 'b-total', plan.totalG) +
      '<p class="fine-print">목표 총량을 고르면 공식 비율로 1제·2제를 역산해요.' + (r.known ? ' (예: 13레벨 · 60g → 1제 15g + 2제 45g)' : '') + '</p>' +
      '</section>';

    // 타이머
    h += timerCardHTML(plan.twoStage, plan.isGreyCover && plan.rootLen === 'long');

    // 뿌리 체크리스트
    if (plan.area === 'root') {
      h += '<section class="card">' +
        '<div class="card-title"><h3>뿌리 리터치 체크리스트</h3><span class="hint">' + esc(plan.rootType === 'grey' ? '새치 커버' : plan.rootType === 'black' ? '검은 뿌리 맞추기' : plan.rootType === 'bleach' ? '탈색모 뿌리' : '뿌리 전용') + ' · 신생모 ' + (plan.rootLen === 'long' ? '2cm 초과' : '1~2cm') + '</span></div>' +
        '<div class="checklist">' + plan.rootChecklist.map(function (t, i) { return '<div class="check-item"><span class="n">' + (i + 1) + '</span><span>' + t + '</span></div>'; }).join('') + '</div>' +
        '<div style="margin-top:10px"><span class="badge badge-check">도포 순서: 현장 참고 / 제조사·원장님 확인 필요</span></div>' +
        (plan.lengthLevel != null
          ? '<p class="fine-print">색상표 기준 : 자란 뿌리(신생모) ' + plan.currentLevel + '레벨 기준으로 계산 · 기염색 기장 ' + plan.lengthLevel + '레벨은 색 맞추기 참고용이에요.</p>'
          : '<p class="fine-print">색상표 기준 : 기염색 기장 ' + plan.currentLevel + '레벨 · 뿌리 신생모는 버진모 기준으로 계산했어요.</p>') +
        '</section>';
    }

    // 안전 고지
    h += '<div class="callout callout-plum" style="margin-top:12px"><span class="c-ico">🩹</span><div><b class="callout-title">매번 48시간 전 패치테스트 필수</b>과거 염색 알레르기 이력이 있으면 사용하지 마세요. · (주)브넬 소비자 상담실 1577-9111</div></div>';

    // 버튼
    h += '<div class="btn-row" style="margin-top:14px">' +
      '<button type="button" class="btn btn-primary" data-act="copy-plan" data-ctx="' + ctx + '">레시피 복사</button>' +
      '<button type="button" class="btn btn-secondary" data-act="open-weigh">🧤 계량 모드</button>' +
      '</div>' +
      '<div class="btn-row" style="margin-top:10px">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="' + (ctx === 'root' ? 'r-reset' : 'b-reset') + '">처음부터 다시</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="' + (ctx === 'root' ? 'r-to-pro' : 'b-to-pro') + '">전문가 모드로 자세히 →</button>' +
      '</div>' +
      '<p class="fine-print">※ 실제 발색은 모발 손상도·기염색·산화제 농도·방치 시간에 따라 달라질 수 있어요. 카탈로그에 없는 값은 「제조사 확인 필요」로 표시했어요.</p>';
    h += '</div>';
    return h;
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

  /* ---------------------------------------------------------
     8. 홈
  --------------------------------------------------------- */
  function allergyBlocked() { return state.safety.allergy === 'yes'; }
  function nightModeOn() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; }
  }
  function bannersHTML() {
    let h = '';
    if (allergyBlocked()) {
      h += '<div class="banner banner-danger"><span>⛔</span><div><strong>절대로 사용하지 마세요</strong>과거 염색 알레르기 이력이 있어요. 어떤 염색약도 사용하면 안 돼요. · (주)브넬 상담실 1577-9111</div></div>';
    } else if (state.safety.patch !== 'done') {
      h += '<div class="banner banner-plum"><span>🩹</span><div><strong>매번 48시간 전 패치테스트 필수</strong>시술 전 알레르기 테스트를 먼저 하세요. <button type="button" class="link-btn" data-act="open-guide" data-focus="patch">가능 시각 계산 →</button></div></div>';
    }
    if (nightModeOn() && !state.nightDismissed) {
      h += '<div class="banner banner-warn"><span>🌙</span><div><strong>기기 야간 모드가 켜져 있어요</strong>색이 실제와 다르게 보여요. 스와치·사진 색을 정확히 보려면 야간 모드와 저조도를 꺼 주세요.</div><button type="button" class="b-x" data-act="dismiss-night" aria-label="닫기">✕</button></div>';
    }
    return h;
  }
  const HOME_STRIP = ['B9-NB', 'B8-GB', 'B7-OB', 'B7-ID', 'B7-FG', 'B7-MG', 'B7-RS', 'B7-VR', '11-CB', '9-MB', '11-10', '9-11', '13-13', '9-20', '9-55', '9-60', '9-31', '9-34', 'Black', 'CL13'];
  function renderHome() {
    const b = $('#homeBanners'); if (b) b.innerHTML = bannersHTML();
    const strip = $('#homeStrip');
    if (strip) {
      strip.innerHTML = HOME_STRIP.map(function (code) {
        const s = SKU_BY[code], t = TONE_BY_ID[s.toneId];
        return '<button type="button" class="strip-item" data-act="atlas-open" data-code="' + esc(code) + '">' +
          swatchHTML(code, { label: s.level != null ? (s.level + '호') : code }) +
          '<b>' + esc(code) + ' ' + esc(t.name) + '</b><span>' + esc(LINES[s.line].name.replace(' TONE', '')) + ' · ' + (s.level != null ? s.level + '레벨' : '단일') + '</span></button>';
      }).join('');
    }
    $$('#modeGrid .mode-card').forEach(function (c) { c.classList.toggle('is-locked', allergyBlocked()); });
    const pill = $('#patchPill');
    if (pill) pill.classList.toggle('pill-alert', allergyBlocked());
  }

  /* ---------------------------------------------------------
     9. 패치테스트 계산기 공용
  --------------------------------------------------------- */
  function patchCalcText(dt) {
    if (!(dt instanceof Date) || isNaN(dt.getTime())) return '';
    const d = new Date(dt.getTime() + 48 * 3600 * 1000);
    const H = d.getHours(), mm = d.getMinutes();
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + H + '시' + (mm ? ' ' + mm + '분' : '') + ' 이후 시술 가능';
  }
  function patchCalcBlockHTML(idPrefix) {
    return '<div class="card" id="' + idPrefix + 'Card" style="margin-top:10px">' +
      '<div class="card-title"><h3>48시간 패치테스트 가능 시각</h3><span class="hint">테스트 일시 + 48시간</span></div>' +
      '<div class="chip-row" style="align-items:center">' +
        '<input type="datetime-local" id="' + idPrefix + 'Input" class="select" style="height:44px;flex:1;min-width:190px" aria-label="패치테스트 일시">' +
      '</div>' +
      '<div class="btn-row" style="margin-top:10px">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-act="patch-quick" data-target="' + idPrefix + '">지금부터 48시간</button>' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="patch-calc" data-target="' + idPrefix + '">가능 시각 계산</button>' +
      '</div>' +
      '<div id="' + idPrefix + 'Out" class="callout callout-ok" style="margin-top:10px;display:none"></div>' +
      '<p class="fine-print">※ 공식 고지: 매번 48시간 전 피부 알레르기 테스트(패치테스트)를 실시하고 48시간 경과 후 이상이 없는지 확인한 뒤 염색하세요.</p>' +
      '</div>';
  }
  function runPatchCalc(prefix, quick) {
    const inp = $('#' + prefix + 'Input');
    const out = $('#' + prefix + 'Out');
    let dt;
    if (quick) { dt = new Date(); dt.setSeconds(0, 0); if (inp) inp.value = toLocalInput(new Date()); }
    else { dt = inp && inp.value ? new Date(inp.value) : null; }
    if (!dt || isNaN(dt.getTime())) { toast('패치테스트 일시를 먼저 골라 주세요'); return; }
    const txt = patchCalcText(dt);
    if (out) { out.style.display = 'flex'; out.innerHTML = '<span class="c-ico">📅</span><div><b class="callout-title">' + esc(txt) + '</b>테스트 일시: ' + dt.getFullYear() + '. ' + (dt.getMonth() + 1) + '. ' + dt.getDate() + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0') + '</div>'; }
    toast(txt);
  }
  function toLocalInput(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  /* ---------------------------------------------------------
     10. 초보 모드
  --------------------------------------------------------- */
  function setBeginnerTarget(code) {
    if (code === 'Black') { state.pendingBlack = { ctx: 'beginner', code: code }; openVividBlackModal(); return; }
    state.beginner.target = code;
    const s = SKU_BY[code];
    state.beginner.pickTone = s.toneId; state.beginner.pickLine = s.line;
    renderBeginner();
  }
  function renderBeginner() {
    const top = $('#beginnerTop'), body = $('#beginnerBody');
    if (!top || !body) return;
    const b = state.beginner;
    if (b.view === 'result' && b.plan) {
      top.innerHTML = '<div class="wizard-top"><div class="w-title"><strong>초보 모드</strong><span>질문 5개 완료 · 결과</span></div>' +
        '<button type="button" class="link-btn" data-act="b-reset">다시 하기</button></div>';
      body.innerHTML = (allergyBlocked() ? '<div class="banner banner-danger" style="margin-bottom:12px"><span>⛔</span><div><strong>절대로 사용하지 마세요</strong>알레르기 이력이 있어요.</div></div>' : '') + planResultHTML(b.plan, 'beginner');
      updateTimerUI();
      return;
    }
    const total = 5;
    const step = b.step;
    top.innerHTML = '<div class="wizard-top"><div class="w-title"><strong>초보 모드</strong><span>1화면 1질문 · ' + total + '단계</span></div><span class="w-step">' + (step + 1) + ' / ' + total + '</span></div>' +
      '<div class="progress">' + Array.from({ length: total }).map(function (_, i) { return '<i class="' + (i <= step ? 'is-on' : '') + '"></i>'; }).join('') + '</div>';
    body.innerHTML = '<div class="step">' + beginnerStepHTML() + beginnerActionsHTML() + '</div>';
  }
  function beginnerStepHTML() {
    const b = state.beginner;
    if (b.step === 0) {
      const blocked = b.allergy === 'yes' || allergyBlocked();
      let h = '<div class="step-eyebrow">STEP 1 · 안전 확인</div>' +
        '<h2 class="step-q">먼저 안전부터 확인할게요</h2>' +
        '<p class="step-sub">매번 48시간 전 패치테스트가 필요해요. 아래 두 가지만 체크해 주세요.</p>';
      h += '<div class="card"><div class="card-title"><h3>염색약 알레르기 이력</h3></div>' +
        '<div class="chip-row">' +
        '<button type="button" class="chip' + (b.allergy === 'no' ? ' is-active' : '') + '" data-act="b-allergy" data-v="no">없어요</button>' +
        '<button type="button" class="chip' + (b.allergy === 'yes' ? ' is-active' : '') + '" data-act="b-allergy" data-v="yes">있어요</button>' +
        '</div>';
      if (blocked) {
        h += '<div class="callout callout-danger" style="margin-top:12px"><span class="c-ico">⛔</span><div><b class="callout-title">절대로 사용하지 마세요</b>과거 염색으로 인한 알레르기 증상(붉어짐·가려움·부종)이 있었던 분은 어떤 염색약도 사용하면 안 돼요. 다음 단계로 넘어갈 수 없어요.<br>· (주)브넬 소비자 상담실 1577-9111</div></div>';
      }
      h += '</div>';
      if (!blocked) {
        h += '<div class="card"><div class="card-title"><h3>48시간 전 패치테스트</h3></div>' +
          '<div class="chip-row">' +
          '<button type="button" class="chip' + (b.patch === 'done' ? ' is-active' : '') + '" data-act="b-patch" data-v="done">네, 마쳤어요</button>' +
          '<button type="button" class="chip' + (b.patch === 'not' ? ' is-active' : '') + '" data-act="b-patch" data-v="not">아직이에요</button>' +
          '</div>';
        if (b.patch === 'not') {
          h += '<div class="callout callout-warn" style="margin-top:12px"><span class="c-ico">🩹</span><div><b class="callout-title">시술 전 꼭 패치테스트를 해 주세요</b>계획은 미리 볼 수 있어요. 테스트 일시를 넣으면 <b>시술 가능 시각</b>을 계산해 드려요.</div></div>';
          h += patchCalcBlockHTML('bpatch');
        }
        h += '</div>';
      }
      return h;
    }
    if (b.step === 1) {
      const h = '<div class="step-eyebrow">STEP 2 · 시술 범위</div>' +
        '<h2 class="step-q">어디를 염색할 건가요?</h2>' +
        '<p class="step-sub">전체면 머리 전체, 뿌리만이면 뿌리 리터치 모드에서 자란 신생모만 또박또박해요.</p>' +
        '<div class="opt-list">' +
        '<button type="button" class="opt-card is-active" data-act="b-area" data-v="full"><span><b>전체 염색</b><small>머리 전체를 새 컬러로</small></span><span class="opt-radio"></span></button>' +
        '<button type="button" class="opt-card" data-act="b-area" data-v="root"><span><b>뿌리만 (리터치)</b><small>뿌리 리터치 모드로 이동 · 새치 커버 · 검은 뿌리 · 탈색모 뿌리</small></span><span class="opt-radio"></span></button>' +
        '</div>' +
        '<div class="callout callout-info" style="margin-top:12px"><span class="c-ico">ℹ️</span><div><b class="callout-title">뿌리만 고르면 뿌리 리터치 모드로 넘어가요</b>뿌리 유형(새치 커버 · 검은 뿌리 맞추기 · 탈색모 뿌리)을 먼저 고르고, 9% 산화제 잠금 · 뿌리 체크리스트 · 새치 커버 도포 순서까지 한 곳에서 계산해요.</div></div>';
      return h;
    }
    if (b.step === 2) {
      let h = '<div class="step-eyebrow">STEP 3 · 현재 모발</div>' +
        '<h2 class="step-q">지금 머리 밝기는 몇 레벨쯤인가요?</h2>' +
        '<p class="step-sub">사진으로 찾기 어려우면 대략 골라도 괜찮아요.</p>' +
        levelScaleHTML('b-level', b.level) +
        '<div class="level-readout"><b>' + b.level + '레벨</b><span>' + esc(LEVEL_DESC[b.level] || '') + '</span></div>' +
        '<div style="margin-top:16px"><div class="card-title"><h3 style="font-size:14px">모발 이력</h3></div><div class="chip-row">' +
        Object.keys(HISTORY).map(function (k) {
          return '<button type="button" class="chip' + (b.history === k ? ' is-active' : '') + '" data-act="b-history" data-v="' + k + '">' + esc(HISTORY[k].sub) + '</button>';
        }).join('') + '</div></div>';
      if (['bleach', 'black', 'damaged'].indexOf(b.history) >= 0) {
        h += '<div class="callout callout-warn" style="margin-top:10px"><span class="c-ico">🙋</span><div><b class="callout-title">선배 디자이너 확인 조건</b>' + esc(HISTORY[b.history].sub) + ' — 결과를 그대로 쓰기 전에 선배 디자이너와 확인해 주세요.</div></div>';
      }
      return h;
    }
    if (b.step === 3) {
      let h = '<div class="step-eyebrow">STEP 4 · 새치</div>' +
        '<h2 class="step-q">새치는 어느 정도 있나요?</h2>' +
        '<p class="step-sub">공식 BASE 색상표는 새치 30% 헤어 기준이에요.</p>' +
        '<div class="opt-list">' +
        ['none', 'low', 'high'].map(function (k) {
          return '<button type="button" class="opt-card' + (b.grey === k ? ' is-active' : '') + '" data-act="b-grey" data-v="' + k + '"><span><b>' + esc(GREY[k].label) + '</b><small>' + esc(GREY[k].sub) + '</small></span><span class="opt-radio"></span></button>';
        }).join('') + '</div>';
      if (b.grey === 'high') h += '<div class="callout callout-warn" style="margin-top:12px"><span class="c-ico">🙋</span><div><b class="callout-title">새치 30% 이상 — 선배 디자이너 확인</b>색상표와 결과가 다를 수 있어요. BASE TONE 단독 커버를 우선 권해요.</div></div>';
      return h;
    }
    // step 4 : 색 선택
    let h = '<div class="step-eyebrow">STEP 5 · 원하는 색</div>' +
      '<h2 class="step-q">어떤 색으로 바꾸고 싶어요?</h2>' +
      '<p class="step-sub">실제 출시된 69개 호수 중에서만 고를 수 있어요.</p>' +
      pickerHTML('b', b.pickLine, b.pickTone, b.target);
    return h;
  }
  function beginnerActionsHTML() {
    const b = state.beginner;
    const step = b.step;
    let canNext = true;
    if (step === 0) canNext = !(b.allergy === 'yes' || allergyBlocked()) && (b.allergy === 'no');
    if (step === 4) canNext = !!b.target;
    let h = '<div class="step-actions">';
    if (step > 0) h += '<button type="button" class="btn btn-secondary btn-prev" data-act="b-prev">이전</button>';
    if (step < 4) h += '<button type="button" class="btn btn-primary btn-next" data-act="b-next"' + (canNext ? '' : ' disabled') + '>다음</button>';
    else h += '<button type="button" class="btn btn-primary btn-next" data-act="b-next"' + (canNext ? '' : ' disabled') + '>' + (b.target ? '처방 보기' : '색을 골라 주세요') + '</button>';
    h += '</div>';
    return h;
  }
  function buildBeginnerResult() {
    const b = state.beginner;
    state.beginner.plan = buildPlan({
      mode: 'beginner', area: 'full',
      level: b.level, history: b.history,
      grey: b.grey, undertone: 'neutral', skuCode: b.target,
      oxidant: b.oxidant, totalG: b.totalG
    });
    state.beginner.view = 'result';
    timer.twoStage = state.beginner.plan.twoStage;
    timerReset();
    state.lastPlan = state.beginner.plan; state.lastPlanSource = 'beginner';
    renderBeginner();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------------------------------------------------
     11. 뿌리 리터치 모드 (하위 화면)
  --------------------------------------------------------- */
  function freshBeginnerState() {
    return { view: 'wizard', step: 0, level: 6, history: 'virgin', grey: 'none', target: null, oxidant: '6%', totalG: 60, pickLine: 'base', pickTone: 'B-NB', plan: null };
  }
  function freshRootState() {
    return { view: 'wizard', step: 0, type: null, lengthLevel: 6, rootLevel: 4, rootLen: 'short', greyAmt: 'low', target: null, oxidant: '6%', totalG: 60, pickLine: 'base', pickTone: 'B-NB', plan: null };
  }
  function openRoot() { $('#subscreen-root').classList.add('is-open'); document.body.style.overflow = 'hidden'; renderRoot(); }
  function closeRoot() { $('#subscreen-root').classList.remove('is-open'); document.body.style.overflow = ''; }
  // 초보 모드에서 「뿌리만(리터치)」를 고르면 뿌리 리터치 모드로 통합 이동 (뿌리 계산 경로를 한 곳으로 모음)
  function openRootFromBeginner() {
    if (allergyBlocked()) { openMode('root'); return; }
    state.root = freshRootState();
    timerReset(); timer.twoStage = false;
    openMode('root');
    const rb = $('#subscreen-root'); if (rb) rb.scrollTop = 0;
    toast('뿌리만(리터치)은 뿌리 리터치 모드에서 진행해요 · 유형부터 골라 주세요');
  }
  function setRootTarget(code) {
    if (code === 'Black') { state.pendingBlack = { ctx: 'root', code: code }; openVividBlackModal(); return; }
    state.root.target = code;
    const s = SKU_BY[code]; state.root.pickTone = s.toneId; state.root.pickLine = s.line;
    renderRoot();
  }
  function rootTypeMeta(type) {
    return {
      grey: { label: '새치 커버', sub: '새싹 새치가 보여요 · BASE 톤' },
      black: { label: '검은 뿌리 맞추기', sub: '염색한 끝과 뿌리 색을 맞춰요' },
      bleach: { label: '탈색모 뿌리', sub: '탈색한 머리의 새 뿌리 · 선배 디자이너 확인', danger: true }
    }[type] || null;
  }
  function renderRoot() {
    const body = $('#rootBody'); if (!body) return;
    const r = state.root;
    if (r.view === 'result' && r.plan) {
      body.innerHTML = '<div class="wizard-top"><div class="w-title"><strong>뿌리 리터치 결과</strong><span>' + esc((rootTypeMeta(r.type) || {}).label || '') + '</span></div><button type="button" class="link-btn" data-act="r-reset">다시 하기</button></div>' +
        planResultHTML(r.plan, 'root');
      updateTimerUI();
      return;
    }
    const total = 5;
    const step = r.step;
    const isGrey = r.type === 'grey';
    let head = '<div class="wizard-top"><div class="w-title"><strong>뿌리 리터치</strong><span>신생모만 또박또박 · ' + total + '단계</span></div><span class="w-step">' + (step + 1) + ' / ' + total + '</span></div>' +
      '<div class="progress">' + Array.from({ length: total }).map(function (_, i) { return '<i class="' + (i <= step ? 'is-on' : '') + '"></i>'; }).join('') + '</div>';
    let inner = '';
    if (step === 0) {
      inner += '<div class="step-eyebrow">STEP 1 · 유형</div><h2 class="step-q">어떤 뿌리인가요?</h2><p class="step-sub">3가지 유형 중 하나를 골라 주세요.</p><div class="opt-list">';
      ['grey', 'black', 'bleach'].forEach(function (k) {
        const t = rootTypeMeta(k);
        inner += '<button type="button" class="opt-card' + (t.danger ? ' is-danger' : '') + (r.type === k ? ' is-active' : '') + '" data-act="r-type" data-v="' + k + '"><span><b>' + t.label + (t.danger ? ' <span class="badge badge-warn">선배 확인</span>' : '') + '</b><small>' + t.sub + '</small></span><span class="opt-radio"></span></button>';
      });
      inner += '</div>';
      if (r.type === 'bleach') inner += '<div class="callout callout-warn" style="margin-top:12px"><span class="c-ico">🙋</span><div><b class="callout-title">탈색모 뿌리 — 선배 디자이너 확인</b>탈색모는 손상도가 높아 약제 선택과 방치 시간을 선배 디자이너와 꼭 확인해 주세요.</div></div>';
    } else if (step === 1) {
      inner += '<div class="step-eyebrow">STEP 2 · 기염색 기장</div><h2 class="step-q">기염색 기장은 몇 레벨인가요?</h2><p class="step-sub">이미 염색된 머리 끝의 밝기예요. <b>색 맞추기 참고용</b>으로만 쓰고, 리프트·경고·탈색 필요 계산은 다음 단계의 <b>자란 뿌리 밝기</b>로 해요.</p>' +
        levelScaleHTML('r-level', r.lengthLevel) +
        '<div class="level-readout"><b>' + r.lengthLevel + '레벨</b><span>' + esc(LEVEL_DESC[r.lengthLevel] || '') + '</span></div>';
    } else if (step === 2) {
      inner += '<div class="step-eyebrow">STEP 3 · 자란 뿌리 밝기</div><h2 class="step-q">자란 뿌리는 몇 레벨인가요?</h2><p class="step-sub">염색할 <b>신생모(자란 뿌리)</b>의 밝기예요. 기본 4레벨은 자연 흑발이고, 리프트·경고 계산은 이 밝기 기준으로 해요.</p>' +
        levelScaleHTML('r-rootlevel', r.rootLevel, '', 7) +
        '<div class="level-readout"><b>' + r.rootLevel + '레벨</b><span>' + esc(LEVEL_DESC[r.rootLevel] || '') + ' · 신생모 기준</span></div>' +
        '<div class="callout callout-info" style="margin-top:10px"><span class="c-ico">ℹ️</span><div>기염색 기장 ' + r.lengthLevel + '레벨은 <b>색 맞추기 참고용</b>으로만 표시하고, 계산에는 자란 뿌리 ' + r.rootLevel + '레벨을 써요.</div></div>';
    } else if (step === 3) {
      const shortSub = isGrey ? '뿌리부터 밀착 도포 · 일반 20~30분 타이머' : '한 번에 뿌리만 도포';
      const longSub = isGrey ? '뿌리부터 밀착 도포 · 일반 20~30분 타이머' : '2단계 도포 타이머 사용';
      inner += '<div class="step-eyebrow">STEP 4 · 신생모 길이' + (isGrey ? ' · 새치 양' : '') + '</div><h2 class="step-q">자란 신생모는 얼마나 되나요?</h2><p class="step-sub">' + (isGrey ? '새치 커버는 뿌리부터 밀착 도포한 뒤 일반 20~30분 타이머로 진행해요.' : '<b>손가락 첫 마디(2cm) 초과</b>면 2단계 도포 타이머로 안내해요.') + '</p><div class="opt-list">' +
        '<button type="button" class="opt-card' + (r.rootLen === 'short' ? ' is-active' : '') + '" data-act="r-rootlen" data-v="short"><span><b>1~2cm</b><small>' + shortSub + '</small></span><span class="opt-radio"></span></button>' +
        '<button type="button" class="opt-card' + (r.rootLen === 'long' ? ' is-active' : '') + '" data-act="r-rootlen" data-v="long"><span><b>2cm 초과 (손가락 첫 마디)</b><small>' + longSub + '</small></span><span class="opt-radio"></span></button>' +
        '</div>';
      if (isGrey) {
        inner += '<div style="margin-top:16px"><div class="card-title"><h3 style="font-size:14px">새치는 어느 정도 있나요?</h3><span class="hint">30% 기준</span></div><div class="chip-row">' +
          '<button type="button" class="chip' + (r.greyAmt !== 'high' ? ' is-active' : '') + '" data-act="r-greyamt" data-v="low">30% 미만</button>' +
          '<button type="button" class="chip' + (r.greyAmt === 'high' ? ' is-active' : '') + '" data-act="r-greyamt" data-v="high">30% 이상</button>' +
          '</div>' +
          (r.greyAmt === 'high'
            ? '<div class="callout callout-warn" style="margin-top:10px"><span class="c-ico">🙋</span><div><b class="callout-title">새치 30% 이상 — 선배 디자이너 확인</b>새치가 30% 이상이면 색상표와 결과가 다를 수 있어요. 결과 화면에 선배 디자이너 확인 안내가 함께 나와요.</div></div>'
            : '<div class="callout callout-info" style="margin-top:10px"><span class="c-ico">ℹ️</span><div><b class="callout-title">새치 30% 미만</b>BASE 색상표와 비슷하게 나와요.</div></div>') +
          '</div>';
      }
      if (isGrey) {
        inner += '<div class="callout callout-info" style="margin-top:12px"><span class="c-ico">🖌️</span><div><b class="callout-title">새치 커버 도포 순서</b>두피 1cm 띄우기 없이 <b>뿌리부터 밀착 도포</b>해요. 2cm를 넘어도 「중간 먼저 → 뿌리 나중」 2단계 대신 일반 20~30분 타이머로 진행해요. <span class="badge badge-check">도포 순서: 현장 참고 / 제조사·원장님 확인 필요</span></div></div>';
      } else {
        inner += '<div class="callout callout-info" style="margin-top:12px"><span class="c-ico">⏱️</span><div><b class="callout-title">2단계 도포</b>① 두피 1cm 띄우고 <b>중간 띠 먼저</b> → ② 이후 <b>뿌리 도포</b>. 타이머가 순서대로 알려드려요. <span class="badge badge-check">도포 순서: 현장 참고 / 제조사·원장님 확인 필요</span></div></div>';
      }
    } else {
      inner += '<div class="step-eyebrow">STEP 5 · 목표 색</div><h2 class="step-q">어떤 색으로 맞출까요?</h2><p class="step-sub">' + (r.type === 'grey' ? '새치 커버는 BASE TONE부터 골라 보세요.' : r.type === 'black' ? '어두운 BASE TONE으로 뿌리를 맞춰요.' : '탈색한 톤과 어울리는 FASHION 컬러를 골라 보세요.') + '</p>' +
        pickerHTML('r', r.pickLine, r.pickTone, r.target);
    }
    // actions
    let canNext = true;
    if (step === 0) canNext = !!r.type;
    if (step === 4) canNext = !!r.target;
    inner += '<div class="step-actions">';
    if (step > 0) inner += '<button type="button" class="btn btn-secondary btn-prev" data-act="r-prev">이전</button>';
    if (step < 4) inner += '<button type="button" class="btn btn-primary btn-next" data-act="r-next"' + (canNext ? '' : ' disabled') + '>다음</button>';
    else inner += '<button type="button" class="btn btn-primary btn-next" data-act="r-next"' + (canNext ? '' : ' disabled') + '>' + (r.target ? '처방 보기' : '색을 골라 주세요') + '</button>';
    inner += '</div>';
    body.innerHTML = head + '<div class="step">' + inner + '</div>';
  }
  function buildRootResult() {
    const r = state.root;
    const isBleach = r.type === 'bleach';
    state.root.plan = buildPlan({
      mode: 'root', area: 'root', rootType: r.type, rootLen: r.rootLen,
      level: r.rootLevel, rootLevel: r.rootLevel, lengthLevel: r.lengthLevel,
      history: isBleach ? 'bleach' : 'virgin',
      grey: r.type === 'grey' ? (r.greyAmt === 'high' ? 'high' : 'low') : 'none', undertone: 'neutral',
      skuCode: r.target, oxidant: r.oxidant, totalG: r.totalG
    });
    state.root.view = 'result';
    timer.twoStage = state.root.plan.twoStage;
    timerReset();
    state.lastPlan = state.root.plan; state.lastPlanSource = 'root';
    renderRoot();
    $('#rootBody').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------------------------------------------------
     12. 전문가 모드
  --------------------------------------------------------- */
  function renderPro() {
    const b = $('#proBanners'); if (b) b.innerHTML = bannersHTML();
    renderProHair();
    renderProTarget();
    renderProResult();
    renderMix();
    updatePhotoUI('current');
    updatePhotoUI('target');
  }
  function renderProHair() {
    const box = $('#proHair'); if (!box) return;
    const h = state.pro.hair;
    box.innerHTML = '<section class="card" style="margin-top:14px">' +
      '<div class="card-title"><h3>모발 상태</h3><span class="hint">사진 분석값 자동 반영 · 직접 수정 가능</span></div>' +
      levelScaleHTML('pro-level', h.level) +
      '<div class="level-readout"><b>' + h.level + '레벨</b><span>' + esc(LEVEL_DESC[h.level] || '') + ' · ' + esc(UNDERTONE[h.undertone].label) + '</span></div>' +
      '<div style="margin-top:14px"><div class="card-title"><h3 style="font-size:14px">모발 이력</h3></div><div class="chip-row">' +
      Object.keys(HISTORY).map(function (k) { return '<button type="button" class="chip' + (h.history === k ? ' is-active' : '') + '" data-act="pro-history" data-v="' + k + '">' + esc(HISTORY[k].sub) + '</button>'; }).join('') + '</div></div>' +
      '<div style="margin-top:14px"><div class="card-title"><h3 style="font-size:14px">언더톤</h3></div><div class="chip-row">' +
      Object.keys(UNDERTONE).map(function (k) { return '<button type="button" class="chip' + (h.undertone === k ? ' is-active' : '') + '" data-act="pro-undertone" data-v="' + k + '">' + esc(UNDERTONE[k].label) + '</button>'; }).join('') + '</div></div>' +
      '<div style="margin-top:14px"><div class="card-title"><h3 style="font-size:14px">새치 비율</h3></div><div class="chip-row">' +
      Object.keys(GREY).map(function (k) { return '<button type="button" class="chip' + (h.grey === k ? ' is-active' : '') + '" data-act="pro-grey" data-v="' + k + '">' + esc(GREY[k].label) + ' <small>' + GREY[k].sub + '</small></button>'; }).join('') + '</div></div>' +
      '</section>';
  }
  function renderProTarget() {
    const box = $('#proTarget'); if (!box) return;
    const t = state.pro.target;
    let h = '<section class="card" style="margin-top:14px"><div class="card-title"><h3>목표 컬러</h3>' +
      (t.mode === 'photo' ? '<span class="badge badge-info">사진 매칭</span>' : '<span class="hint">프리셋 또는 69호수에서 선택</span>') + '</div>';
    if (t.mode === 'photo' && t.sku) {
      const s = SKU_BY[t.sku], tone = TONE_BY_ID[s.toneId];
      h += '<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">' +
        '<div style="flex:0 0 132px">' + swatchHTML(s.code, { label: '' }) + '</div>' +
        '<div><b style="font-size:16px">' + esc(s.code) + ' · ' + esc(tone.name) + '</b>' +
        '<div style="font-size:12px;color:var(--ink-3);margin-top:2px">사진과 가장 가까운 VENEL 스와치' + (t.match != null ? ' · 일치도 ' + Math.round(t.match) + '%' : '') + '</div>' +
        '<button type="button" class="link-btn" data-act="pro-manual-target">직접 고르기로 전환</button></div></div>';
      h += '<p class="fine-print" style="margin-top:0">사진 매칭은 스와치 대표 색과의 색차(ΔE) 기준이에요. 조명·모니터에 따라 달라질 수 있어요.</p></section>';
      box.innerHTML = h;
      return;
    }
    h += pickerHTML('pro', state.pro.pickLine, state.pro.pickTone, t.sku) + '</section>';
    box.innerHTML = h;
  }
  function buildProPlan() {
    const p = state.pro;
    const skuCode = p.target.sku;
    if (!skuCode) return null;
    const sku = SKU_BY[skuCode], tone = TONE_BY_ID[sku.toneId];
    const basePlan = buildPlan({
      mode: 'pro', area: 'full', level: p.hair.level, history: p.hair.history, grey: p.hair.grey,
      undertone: p.hair.undertone, skuCode: skuCode, oxidant: p.oxidant, totalG: p.totalG
    });
    // 참고 배합 (v1 휴리스틱 — 제조사 확인 필요 배지)
    const parts = [{ code: skuCode, pct: 100 }];
    let refMix = false;
    let basePct = 0, adjPct = 0, baseCode = null, adjCode = null;
    const reqLevel = sku.level != null ? sku.level : 9;
    if (sku.line !== 'base') {
      if (p.hair.grey === 'high') basePct = 50; else if (p.hair.grey === 'low') basePct = 20;
      if (basePct) {
        const partner = TONE_BY_ID[tone.partnerBase || 'B-NB'];
        baseCode = pickShadeCode(partner.id, Math.min(reqLevel, 9));
        if (baseCode === skuCode) { basePct = 0; baseCode = null; }
      }
      const ut = UNDERTONE[p.hair.undertone];
      if (tone.neutralize && ut && ut.adj) {
        adjPct = ut.pct;
        if (basePct && adjPct > 10) adjPct = 10;
        adjCode = pickShadeCode(ut.adj, Math.min(reqLevel, 9));
        if (adjCode === skuCode || adjCode === baseCode) { adjPct = 0; adjCode = null; }
      }
    } else if (tone.neutralize && p.hair.undertone !== 'neutral' && p.hair.grey !== 'high') {
      const ut = UNDERTONE[p.hair.undertone];
      if (ut && ut.adj) {
        adjPct = ut.pct;
        adjCode = pickShadeCode(ut.adj, Math.min(reqLevel, 9));
        if (adjCode === skuCode) { adjPct = 0; adjCode = null; }
      }
    }
    if (basePct || adjPct) {
      refMix = true;
      const mainPct = 100 - basePct - adjPct;
      parts[0].pct = mainPct;
      if (basePct) parts.push({ code: baseCode, pct: basePct, role: '새치 베이스 보강' });
      if (adjPct) parts.push({ code: adjCode, pct: adjPct, role: '보색 중화' });
    }
    const pig = refMix ? blendPigmentsFromCodes(parts) : (tone.pigments || {});
    const turb = turbidity(pig);

    // 부위별(뿌리/중간/끝) 분리
    const zones = [];
    zones.push({
      name: '뿌리 · 신생모', badge: '1순위', main: skuCode,
      tip: '두피에서 1cm 띄워 도포 · 체온으로 먼저 발색돼요.'
    });
    zones.push({
      name: '중간 · 기염색', badge: '2순위', main: skuCode,
      tip: '뿌리 도포 후 남은 시간에 맞춰 · 경계선 겹침 금지(띠 방지).'
    });
    let endCode = skuCode, endNote = '';
    if (p.hair.level > reqLevel) {
      endCode = pickShadeCode(tone.id, Math.min(p.hair.level, reqLevel + 1));
      endNote = '끝은 이미 목표보다 밝아요 — 같은 톤 ' + endCode + '로 톤다운.';
    } else if (p.hair.level < reqLevel) {
      endNote = '끝은 목표보다 어두워요 — 같은 처방으로 마지막에 도포. 도포 시간 차이는 제조사 확인 필요.';
    } else {
      endNote = '끝도 같은 처방으로 마지막에 도포.';
    }
    zones.push({ name: '끝 · 기염색 기장', badge: '3순위', main: endCode, tip: endNote });

    return { basePlan: basePlan, parts: parts, refMix: refMix, pig: pig, turb: turb, zones: zones };
  }
  function renderProResult() {
    const box = $('#proResult'); if (!box) return;
    const pro = buildProPlan();
    if (!pro) {
      box.innerHTML = '<section class="card" style="margin-top:14px"><div class="card-title"><h3>전문가 처방</h3></div><p class="card-sub">목표 컬러를 고르거나 「원하는 머리」 사진을 올리면 처방을 계산해 드려요.</p></section>';
      return;
    }
    const plan = pro.basePlan;
    const sku = plan.sku, tone = plan.tone, r = plan.ratioInfo;
    let h = '<section class="card" style="margin-top:14px">' +
      '<div class="card-title"><h3>전문가 처방</h3><span class="hint">' + esc(LINES[sku.line].name) + ' · ' + (sku.level != null ? sku.level + '호' : '단일') + '</span></div>' +
      '<div style="display:flex;gap:12px;align-items:flex-start">' +
      '<div style="flex:0 0 150px">' + swatchHTML(sku.code, { label: '' }) + '</div>' +
      '<div style="min-width:0"><b style="font-size:17px">' + esc(sku.code) + ' · ' + esc(tone.name) + '</b>' +
      '<p style="font-size:12.5px;color:var(--ink-2);margin-top:4px;line-height:1.5">' + esc(tone.hint) + '</p>' +
      '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">' +
      '<span class="badge badge-plum">비율 ' + (r.known ? esc(r.text) : '제조사 확인 필요') + '</span>' +
      '<span class="badge ' + (plan.oxidant === '6%' ? 'badge-ok' : 'badge-warn') + '">산화제 ' + esc(plan.oxidant) + '</span>' +
      '</div></div></div>';

    // 추천 배합
    const grams = plan.grams;
    h += '<div class="divider"></div><div class="card-title"><h3 style="font-size:14px">추천 배합</h3>' +
      (pro.refMix ? '<span class="badge badge-check">참고 배합 · 제조사 확인 필요</span>' : '<span class="hint">단독 처방</span>') + '</div>';
      if (pro.refMix) {
      const totalOne = grams.one;
      let oxTotal = 0, unknown = false;
      const tubes = pro.parts.map(function (pt) {
        const s = SKU_BY[pt.code];
        const ri = skuRatioInfo(s);
        const g = round1(totalOne * pt.pct / 100);
        let ox = null;
        if (ri.known) { ox = round1(g * ri.b / ri.a); oxTotal = round1(oxTotal + ox); } else unknown = true;
        return { pt: pt, sku: s, ri: ri, g: g, ox: ox };
      });
      h += '<div class="tube-table">' + tubes.map(function (t) {
        return '<div class="tube-row"><span><b>' + esc(t.pt.code) + '</b> ' + esc(t.pt.role || '메인') + ' · ' + t.pt.pct + '%</span>' +
          '<span><b>' + fmtNum(t.g) + 'g</b> → <span class="ox">2제 ' + (t.ox != null ? fmtNum(t.ox) + 'g' : '확인 필요') + '</span></span></div>';
      }).join('') + '</div>' +
        '<p class="rec-total">총 1제 <b>' + fmtNum(totalOne) + 'g</b> + 2제 <b>' + (unknown ? '일부 확인 필요' : fmtNum(oxTotal) + 'g') + '</b> (튜브별 비율 가중 합산)</p>';
    } else {
      h += '<div class="rec-formula"><span class="rec-pill"><span class="k">1제</span><span class="v">' + esc(sku.code) + '</span><span class="g">' + fmtNum(grams.one) + 'g</span></span><span class="rec-plus">+</span>' +
        '<span class="rec-pill"><span class="k">2제</span><span class="v">산화제 ' + esc(plan.oxidant) + '</span><span class="g">' + fmtNum(grams.two) + 'g</span></span><span class="rec-plus">=</span>' +
        '<span class="rec-pill"><span class="k">총량</span><span class="v">' + fmtNum(grams.total) + 'g</span></span></div>';
    }
    if (grams.assumed) h += '<p class="fine-print">※ 이 컬러는 카탈로그에 배합 비율 표기가 없어 <b>1:1 임시 적용</b>했어요 (제조사 확인 필요).</p>';

    // 색소 분포 + 탁색 경고
    const hasPig = Object.keys(pro.pig || {}).length > 0;
    if (hasPig) {
      h += '<div class="divider"></div><div class="card-title"><h3 style="font-size:14px">색소 분포</h3><span class="hint">참고 그래프 기준</span></div>' +
        stackbarHTML(pro.pig, true) + legendHTML(pro.pig);
    }
    if (pro.turb) {
      h += '<div class="callout callout-' + (pro.turb.level === 'high' ? 'danger' : 'warn') + '" style="margin-top:10px"><span class="c-ico">🌀</span><div><b class="callout-title">탁색 경고' + (pro.turb.level === 'high' ? '' : ' · 주의') + '</b>' + esc(pro.turb.text) + '</div></div>';
    }

    // 부위별 분리
    h += '<div class="divider"></div><div class="card-title"><h3 style="font-size:14px">뿌리 · 중간 · 끝 분리</h3><span class="hint">도포 순서</span></div><div class="zone-grid">' +
      pro.zones.map(function (z) {
        const zs = SKU_BY[z.main];
        return '<div class="zone-card"><div class="z-head"><strong>' + esc(z.name) + '</strong><span class="badge badge-plum">' + esc(z.badge) + '</span></div>' +
          '<div class="z-body"><b>' + esc(z.main) + '</b>' + (zs && zs.level != null ? ' · ' + zs.level + '호' : '') + ' — ' + esc(z.tip) + '</div></div>';
      }).join('') + '</div>';

    h += '</section>';
    h += warningsHTML(plan);
    h += '<div class="btn-row" style="margin-top:12px">' +
      '<button type="button" class="btn btn-primary" data-act="copy-pro">레시피 복사</button>' +
      '<button type="button" class="btn btn-secondary" data-act="open-weigh">🧤 계량 모드</button></div>';
    box.innerHTML = h;
    state.lastPlan = plan; state.lastPlanSource = 'pro';
  }

  /* ---------------------------------------------------------
     13. 믹스 계산기
  --------------------------------------------------------- */
  function allSkuOptionsHTML(selected) {
    let h = '<option value="">제품을 선택하세요</option>';
    ['base', 'fashion', 'vivid'].forEach(function (ln) {
      h += '<optgroup label="' + esc(LINES[ln].name) + '">';
      (ln === 'base' ? ['B-NB', 'B-GB', 'B-OB', 'B-ID', 'B-FG', 'B-MG', 'B-RS', 'B-VR'] :
        ln === 'fashion' ? ['CB', 'MB', '10', '11', '12', '13', '20', '55', '60', 'CL13'] :
          ['Smoke', 'BLUE', 'Violet', 'Red', 'Blue Black', 'BLACK']).forEach(function (tid) {
            (SKUS_BY_TONE[tid] || []).forEach(function (s) {
              if (s.code === 'CL13') return; // CL13은 전용 슬롯
              h += '<option value="' + esc(s.code) + '"' + (selected === s.code ? ' selected' : '') + '>' + esc(s.code) + ' · ' + esc(s.name) + (s.level != null ? ' ' + s.level + '호' : '') + '</option>';
            });
          });
      h += '</optgroup>';
    });
    return h;
  }
  function initMixUI() {
    const box = $('#proMix'); if (!box) return;
    box.innerHTML = '<section class="card" style="margin-top:14px" id="mixCard">' +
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
    // 빈 슬롯은 최소 2개까지 보여주되, 추가 버튼으로 늘림
    let visible = m.slots;
    box.innerHTML = visible.map(function (slot, i) {
      if (i > 0 && i > active && i >= 2) return ''; // 처음엔 2칸만 보이게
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
    // CL13 전용 슬롯
    const c13 = $('#cl13Slot'); if (c13) {
      const on = m.cl13.on; const cl = SKU_BY['CL13'];
      const ox13 = round1(m.cl13.val * 3);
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
    // 튜브별 산화제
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
    // 각 튜브의 비율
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
    const segBtns = $$('[data-act="mix-mode"]');
    segBtns.forEach(function (b) { b.classList.toggle('is-active', b.dataset.v === 'g'); });
    const chips = $$('[data-act="mix-total-set"]');
    chips.forEach(function (c) { c.classList.toggle('is-active', Number(c.dataset.v) === totalG); });
    toast('총량 ' + fmtNum(totalG) + 'g으로 역산했어요 · 1제 ' + fmtNum(oneTotal) + 'g' + (anyUnknown ? ' (VIVID 비율은 1:1 임시 적용)' : ''));
  }
  function mixAddSlot() {
    const m = state.mix;
    const active = m.slots.filter(function (s) { return s.code; }).length;
    if (active >= 4) { toast('최대 4종까지 담을 수 있어요'); return; }
    // 다음 빈 슬롯 보장
    renderMixSlots();
    const sel = $$('#mixSlots select[data-mix-sku]');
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

  /* ---------------------------------------------------------
     14. 사진 스포이드 (전문가 모드)
  --------------------------------------------------------- */
  function initPhoto(side) {
    const st = photos[side];
    st.canvas = $('#cv-' + side);
    if (!st.canvas) return;
    st.canvas.width = PHOTO_W; st.canvas.height = PHOTO_H;
    st.ctx = st.canvas.getContext('2d', { willReadFrequently: true });
    st.canvas.addEventListener('click', function (e) {
      const rect = st.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      addPhotoPoint(side, nx, ny);
    });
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
  function loadPhotoTo(side, file) {
    if (!file) return;
    if (file.type && file.type.indexOf('image/') !== 0) { toast('이미지 파일(JPG·PNG 등)만 올릴 수 있어요'); return; }
    const st = photos[side];
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      drawCover(st.ctx, img, PHOTO_W, PHOTO_H);
      URL.revokeObjectURL(url);
      st.has = true; st.points = []; st.gains = null; st.calibrating = false;
      st.canvas.hidden = false;
      $('#drop-' + side).classList.add('has-photo');
      $('#reset-' + side).hidden = false;
      addPhotoPoint(side, 0.5, 0.3);
      toast(side === 'current' ? '현재 머리 사진을 읽었어요 · 다른 부위를 탭해 평균 내세요' : '원하는 머리 사진을 읽었어요');
    };
    img.onerror = function () { URL.revokeObjectURL(url); toast('사진을 불러오지 못했어요. 다른 사진을 선택해 주세요.'); };
    img.src = url;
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
  function addPhotoPoint(side, nx, ny) {
    const st = photos[side];
    if (!st.has) return;
    if (st.calibrating) {
      const ref = sampleRGBAt(st, nx, ny);
      const gains = [245 / Math.max(1, ref[0]), 245 / Math.max(1, ref[1]), 245 / Math.max(1, ref[2])].map(function (v) { return clamp(v, 0.5, 2.2); });
      st.gains = gains; st.calibrating = false;
      const btn = $('[data-act="photo-white"][data-side="' + side + '"]');
      if (btn) btn.classList.remove('is-on');
      toast('흰 종이 기준으로 화이트밸런스를 맞췄어요');
      applyPhotoSamples(side);
      return;
    }
    st.points.push({ x: nx, y: ny });
    if (st.points.length > 5) st.points.shift();
    applyPhotoSamples(side);
  }
  function applyPhotoSamples(side) {
    const st = photos[side];
    if (!st.has || !st.points.length) return;
    let R = 0, G = 0, B = 0;
    st.points.forEach(function (p) { const c = correctedRGB(st, p.x, p.y); R += c[0]; G += c[1]; B += c[2]; });
    const n = st.points.length;
    const rgb = [Math.round(R / n), Math.round(G / n), Math.round(B / n)];
    const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
    const hsl = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    st.last = { rgb: rgb, hex: hex, hsl: hsl };
    if (side === 'current') {
      state.pro.hair.level = estimateLevel(hsl.l);
      state.pro.hair.undertone = estimateUndertone(hsl);
      renderProHair(); renderProResult();
    } else {
      // 가장 가까운 VENEL 스와치(ΔE)
      let best = null, bestD = Infinity;
      SKUS.forEach(function (s) {
        const d = deltaE(rgb, hexToRgb(s.hex));
        if (d < bestD) { bestD = d; best = s; }
      });
      if (best) {
        state.pro.target.mode = 'photo';
        state.pro.target.sku = best.code;
        state.pro.target.match = clamp(Math.round(100 - bestD * 1.15), 1, 99);
      }
      renderProTarget(); renderProResult();
    }
    updatePhotoUI(side);
  }
  function updatePhotoUI(side) {
    const st = photos[side];
    const dots = $('#dots-' + side);
    if (dots) {
      dots.innerHTML = st.points.map(function (p, i) {
        return '<span class="photo-dot" style="left:' + (p.x * 100) + '%;top:' + (p.y * 100) + '%;background:' + (st.last ? st.last.hex : '#fff') + '"></span>';
      }).join('');
    }
    const chip = $('#chip-' + side), rt = $('#rt-' + side);
    if (!chip || !rt) return;
    if (!st.has) {
      chip.style.background = 'var(--bg-2)';
      rt.innerHTML = side === 'current' ? '사진을 올리면 <b>밝기 레벨</b>과 <b>언더톤</b>을 읽어요.' : '사진을 올리거나 아래에서 <b>VENEL 컬러</b>를 고르세요.';
      return;
    }
    if (!st.last) return;
    chip.style.background = st.last.hex;
    const hsl = st.last.hsl;
    const nPts = st.points.length;
    if (side === 'current') {
      rt.innerHTML = '<b>' + nPts + '곳 평균</b> · 밝기 <b>' + state.pro.hair.level + '레벨</b> · ' + esc(UNDERTONE[state.pro.hair.undertone].label) +
        ' <span style="color:var(--ink-3)">(' + esc(toneWarmthLabel(hsl)) + ')</span>' + (st.gains ? ' · 흰 종이 보정' : '');
    } else {
      const s = SKU_BY[state.pro.target.sku];
      rt.innerHTML = '<b>' + nPts + '곳 평균</b> · 추정 ' + estimateLevel(hsl.l) + '레벨 → <b>' + esc(state.pro.target.sku) + '</b>' + (s ? ' ' + esc(s.name) : '') + (st.gains ? ' · 보정' : '');
    }
  }

  /* ---------------------------------------------------------
     15. 도감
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
    if (sku.line === 'base') {
      return '명도 ' + sku.level + ' · ' + tone.name + ' (' + tone.toneCode + ') — BASE TONE';
    }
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
    // 같은 톤 호수
    h += '<div class="card-title" style="margin-top:16px"><h3 style="font-size:13.5px">' + esc(t.toneCode) + ' 출시 호수</h3><span class="hint">' + t.codes.length + '개</span></div>' +
      '<div class="shade-row">' + t.codes.map(function (c) {
        const cs = SKU_BY[c];
        return '<button type="button" class="shade-pill' + (c === s.code ? ' is-active' : '') + '" data-act="modal-shade" data-code="' + esc(c) + '">' +
          swatchHTML(c, { label: '' }) + '<span>' + (cs.level != null ? (t.isClear ? 'CL13' : cs.level + '호') : c) + '</span></button>';
      }).join('') + '</div>';
    // 색소
    if (t.pigments && Object.keys(t.pigments).length) {
      h += '<div class="card-title" style="margin-top:16px"><h3 style="font-size:13.5px">색소 분포</h3><span class="hint">참고 그래프 기준' + (t.approx ? ' · 근사치' : '') + '</span></div>' +
        stackbarHTML(t.pigments) + legendHTML(t.pigments);
    }
    if (t.caution) h += '<div class="callout callout-warn" style="margin-top:14px"><span class="c-ico">💡</span><div>' + esc(t.caution) + '</div></div>';
    h += s.code === 'CL13'
      ? '<div class="callout callout-info" style="margin-top:16px"><span class="c-ico">ℹ️</span><div>CL13은 명도 조절제라 단독 타깃으로는 쓸 수 없어요. <b>믹스에 담기</b>로 다른 컬러에 섞어 주세요.</div></div>' +
        '<div class="btn-row" style="margin-top:12px"><button type="button" class="btn btn-primary btn-sm" data-act="modal-mix" data-code="CL13">CL13 전용 슬롯에 담기</button></div>'
      : '<div class="btn-row" style="margin-top:16px">' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="modal-beginner" data-code="' + esc(s.code) + '">이 컬러로 초보 모드</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-act="modal-mix" data-code="' + esc(s.code) + '">믹스에 담기</button></div>';
    $('#modalBody').innerHTML = h;
    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal() { state.pendingBlack = null; $('#modal').hidden = true; document.body.style.overflow = ''; }

  /* VIVID Black 톤업 제한 재확인 팝업 */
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
  function applyVividBlackOk() {
    const p = state.pendingBlack; state.pendingBlack = null; closeModal();
    if (!p) return;
    if (p.ctx === 'beginner') { state.beginner.target = p.code; state.beginner.pickTone = 'BLACK'; state.beginner.pickLine = 'vivid'; renderBeginner(); }
    else if (p.ctx === 'root') { state.root.target = p.code; state.root.pickTone = 'BLACK'; state.root.pickLine = 'vivid'; renderRoot(); }
    else if (p.ctx === 'pro') { state.pro.target = { mode: 'venel', sku: p.code, match: null }; state.pro.pickTone = 'BLACK'; state.pro.pickLine = 'vivid'; renderProTarget(); renderProResult(); }
    else if (p.ctx === 'mix') {
      // 믹스 계산기(제품 슬롯 선택 · 도감 「믹스에 담기」) 공통 — 확인 후에만 슬롯에 반영
      let idx = (p.slot != null && state.mix.slots[p.slot]) ? p.slot : state.mix.slots.findIndex(function (s) { return !s.code; });
      if (idx < 0) idx = state.mix.slots.length - 1;
      const slot = state.mix.slots[idx];
      slot.code = p.code;
      if (!(slot.val > 0)) slot.val = state.mix.mode === '%' ? 25 : 20;
      if (state.tab !== 'pro') switchTab('pro');
      renderMixSlots(); renderMix();
      toast(p.code + '을(를) 믹스에 담았어요');
      return;
    }
    toast('VIVID Black을 골랐어요');
  }

  /* ---------------------------------------------------------
     16. 공식 가이드 (하위 화면)
  --------------------------------------------------------- */
  function openGuide(focus) {
    hideToast();
    renderGuide();
    $('#subscreen-guide').classList.add('is-open');
    document.body.style.overflow = 'hidden';
    if (focus === 'patch') {
      setTimeout(function () { const el = $('#patchCard'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
    }
  }
  function closeGuide() { $('#subscreen-guide').classList.remove('is-open'); document.body.style.overflow = ''; }
  function renderGuide() {
    const body = $('#guideBody'); if (!body) return;
    let h = '';
    if (allergyBlocked()) h += '<div class="banner banner-danger" style="margin-top:4px"><span>⛔</span><div><strong>절대로 사용하지 마세요</strong>알레르기 이력이 설정돼 있어요. 아래에서 이력을 바꿀 수 있어요.</div></div>';

    // 알레르기 이력
    h += '<section class="card" style="margin-top:6px"><div class="card-title"><h3>알레르기 이력</h3><span class="hint">진행 차단 게이트</span></div>' +
      '<div class="chip-row">' +
      '<button type="button" class="chip' + (state.safety.allergy === 'no' ? ' is-active' : '') + '" data-act="guide-safety" data-v="no">이력 없음</button>' +
      '<button type="button" class="chip' + (state.safety.allergy === 'yes' ? ' is-active' : '') + '" data-act="guide-safety" data-v="yes">이력 있음 · 절대 사용 금지</button>' +
      '</div>' +
      '<p class="fine-print">과거 염색으로 인한 알레르기 증상(붉어짐·가려움·부종)이 있으면 어떤 염색약도 사용하면 안 돼요. · (주)브넬 소비자 상담실 1577-9111</p></section>';

    // 패치테스트 계산기
    h += '<div id="patchCard">' + patchCalcBlockHTML('gpatch') + '</div>';

    // 공식 스펙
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

    // 색상표 기준 · 코드 풀이
    h += '<section class="card"><div class="card-title"><h3>숫자 코드 읽는 법</h3><span class="hint">예: 11-13</span></div>' +
      '<div class="callout callout-plum"><span class="c-ico">🔢</span><div><b class="callout-title">11-13 → 명도 11 · 포기 그레이지(13)</b>앞의 숫자가 <b>완성 명도(레벨)</b>, 뒤가 <b>색상(톤)</b>이에요. BASE TONE은 앞에 B가 붙어요 (예: B9-NB → 레벨 9 · 브라운).</div></div>' +
      '<div class="divider"></div>' +
      '<div class="tip-list">' +
      '<li><b>BASE TONE 색상표</b> — 새치 30% 헤어 기준 · 8종 · 28호수 (B-NB 3~9, B-GB 4~8, B-OB 3~8, B-ID · B-FG · B-MG · B-RS · B-VR은 5·7호만)</li>' +
      '<li><b>FASHION TONE 색상표</b> — 아주 밝은 틴트 헤어 기준 · 홀수 레벨만 (5 · 7 · 9 · 11 · 13) · 10종 · 35호수 (CL13 포함)</li>' +
      '<li><b>VIVID TONE 색상표</b> — 아주 밝은 틴트 헤어 기준 · 6종 (9-31 스모크 · 9-32 블루 · 9-33 바이올렛 · 9-34 레드 · 9-35 블루블랙 · Black)</li>' +
      '</div></section>';

    // 제조사 확인 필요 목록
    h += '<section class="card"><div class="card-title"><h3>제조사 확인 필요 항목</h3><span class="hint">카탈로그에 없는 값</span></div>' +
      '<ul class="tip-list">' +
      '<li><b>산화제 3% · 9%의 세부 용도 · 사용 기준</b> — 카탈로그는 6% 색상표 기준만 안내</li>' +
      '<li><b>새치 30% 이상 배합 비율</b> — BASE 병행 비율 표기 없음</li>' +
      '<li><b>VIVID 전용 배합 비율 · 상한 비율</b> — 비비드 톤 비율 표기 없음</li>' +
      '<li><b>VIVID Black의 레벨 · 배합 비율</b> — 숫자 코드 없음</li>' +
      '<li><b>교차(타 톤) 혼합 허용 여부</b></li>' +
      '<li><b>CL13 권장 혼합 비율</b> — 「명도 조절제」 표기만 있음</li>' +
      '</ul></section>';

    // 보색 중화 가이드
    h += '<section class="card"><div class="card-title"><h3>현장 보색 중화 가이드</h3><span class="hint">반대 색을 소량 넣어 잔존기 정리</span></div>' +
      '<div class="zone-grid">' +
      '<div class="zone-card"><div class="z-head"><strong>초록 ↔ 빨강</strong><span class="badge badge-plum">붉은기엔 그린·올리브</span></div><div class="z-body"><b>B-OB · B-MG · MB</b> 계열</div></div>' +
      '<div class="zone-card"><div class="z-head"><strong>파랑 ↔ 주황</strong><span class="badge badge-plum">주황기엔 블루</span></div><div class="z-body"><b>10 · 9-32 BLUE · B-ID</b> 계열</div></div>' +
      '<div class="zone-card"><div class="z-head"><strong>보라 ↔ 노랑</strong><span class="badge badge-plum">노란기엔 퍼플</span></div><div class="z-body"><b>12 · 60 · 9-33 Violet</b> 계열</div></div>' +
      '</div><p class="fine-print">보색 배합 비율은 참고 · 제조사 확인 필요.</p></section>';

    // 분포 그래프
    const graphs = { all: 'assets/graphs/graph-all.webp', base: 'assets/graphs/graph-base.webp', fashion: 'assets/graphs/graph-fashion.webp', vivid: 'assets/graphs/graph-vivid.webp' };
    h += '<section class="card"><div class="card-title"><h3>색소 분포 그래프</h3><span class="hint">참고 그래프 · 일부 근사치</span></div>' +
      '<div class="graph-tabs">' + [['all', '전체 23색'], ['base', 'BASE 8'], ['fashion', 'FASHION 9'], ['vivid', 'VIVID 6']].map(function (g) {
        return '<button type="button" class="chip' + (state.guideGraph === g[0] ? ' is-active' : '') + '" style="flex:none;height:34px;font-size:12.5px" data-act="guide-graph" data-g="' + g[0] + '">' + g[1] + '</button>';
      }).join('') + '</div>' +
      '<figure class="graph-view"><img id="guideGraphImg" src="' + graphs[state.guideGraph] + '" alt="VENEL 색소 분포 그래프"></figure></section>';

    // 브랜드 고지
    h += '<section class="card"><div class="card-title"><h3>브랜드 특징 · 안전 고지</h3><span class="hint">카탈로그 p.02 · p.06</span></div>' +
      '<ul class="tip-list">' +
      '<li><b>동양인 붉은기 억제 블루 베이스 처방</b> — 붉고 탁한 언더톤을 억제</li>' +
      '<li><b>보습 컨디셔닝 포뮬러</b> — 꿀 · 솔비톨 · 들장미추출물</li>' +
      '<li><b>매번 48시간 전 피부 알레르기 테스트(패치테스트) 필수</b> — 과거 염색 알레르기 이력자는 사용 금지</li>' +
      '<li><b>(주)브넬 소비자 상담실 1577-9111</b></li>' +
      '</ul></section>';

    h += '<p class="fine-print" style="text-align:center;margin-top:18px">VENEL COLOR LAB v2.2 · 모든 계산과 사진 분석은 기기(브라우저) 안에서만 처리되며 외부 서버로 전송하지 않습니다.</p>';
    body.innerHTML = h;
  }

  /* ---------------------------------------------------------
     17. 계량 모드 (저울 앞)
  --------------------------------------------------------- */
  function planToWeigh(plan) {
    const items = [];
    const k = plan.area === 'root' ? '1제 A' : '1제';
    items.push({ k: k, name: plan.sku.code + (plan.sku.level != null ? ' ' + plan.sku.level + '호' : ''), g: plan.grams.one });
    items.push({ k: '2제', name: '산화제 ' + plan.oxidant + (plan.ratioInfo.known ? ' · ' + plan.ratioInfo.text : ' · 비율 확인 필요'), g: plan.grams.two });
    items.push({ k: '총량', name: '1제 + 2제 합계', g: plan.grams.total, total: true });
    return { items: items, totalG: plan.grams.total, source: plan.area === 'root' ? '뿌리 리터치 처방' : '방금 처방' };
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
  function openWeigh() {
    if (allergyBlocked()) { toast('알레르기 이력이 있어 사용할 수 없어요'); return; }
    const rec = getWeighRecipe();
    if (!rec) { toast('먼저 초보 모드나 믹스 계산기로 처방을 만들어 주세요'); return; }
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
    h += '<div class="weigh-foot">※ 1제 → 2제 순서로 담고, 총량이 맞으면 바로 도포하세요.<br>※ 20분 컬러체크 · 30분 종료 · 매번 48시간 전 패치테스트 필수</div>' +
      '<div class="weigh-btns"><button type="button" class="btn btn-secondary" data-act="weigh-reset">처음부터</button>' +
      '<button type="button" class="btn btn-primary" data-act="close-weigh">' + (allDone ? '완료 · 닫기' : '닫기') + '</button></div>';
    body.innerHTML = h;
  }

  /* ---------------------------------------------------------
     18. 복사용 텍스트
  --------------------------------------------------------- */
  function planCopyText(plan, ctx) {
    const sku = plan.sku, tone = plan.tone, r = plan.ratioInfo;
    const svc = ctx === 'root' ? '뿌리 리터치 (' + (plan.rootType === 'grey' ? '새치 커버' : plan.rootType === 'black' ? '검은 뿌리 맞추기' : plan.rootType === 'bleach' ? '탈색모 뿌리' : '뿌리 전용') + ' · 신생모 ' + (plan.rootLen === 'long' ? '2cm 초과' : '1~2cm') + ')'
      : (plan.area === 'root' ? '뿌리만 (리터치)' : '전체 염색');
    const L = [];
    L.push('[VENEL COLOR LAB 초보 처방]');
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
    L.push('※ 매번 48시간 전 패치테스트 필수 · 과거 염색 알레르기 이력자 사용 금지');
    L.push('※ (주)브넬 소비자 상담실 1577-9111');
    return L.join('\n');
  }
  function proCopyText() {
    const pro = buildProPlan(); if (!pro) return '';
    const plan = pro.basePlan; const sku = plan.sku, tone = plan.tone, r = plan.ratioInfo;
    const L = [];
    L.push('[VENEL COLOR LAB 전문가 처방]');
    L.push('■ 현재 모발 : ' + plan.currentLevel + '레벨 · ' + HISTORY[plan.history].sub + ' · ' + UNDERTONE[plan.undertone].label + ' · 새치 ' + GREY[plan.grey].sub);
    L.push('■ 목표 컬러 : ' + sku.code + ' ' + tone.name + (sku.level != null ? ' (' + sku.level + '호)' : '') + ' · ' + LINES[sku.line].name);
    if (pro.refMix) {
      L.push('■ 참고 배합 (제조사 확인 필요) : ' + pro.parts.map(function (p) { return SKU_BY[p.code].code + ' ' + p.pct + '%'; }).join(' + '));
    } else {
      L.push('■ 추천 배합 : ' + sku.code + ' 단독 (1제 ' + fmtNum(plan.grams.one) + 'g + 2제 산화제 ' + plan.oxidant + ' ' + fmtNum(plan.grams.two) + 'g = 총 ' + fmtNum(plan.grams.total) + 'g)');
    }
    if (pro.turb) L.push('■ 탁색 경고 : ' + pro.turb.text);
    L.push('■ 부위별 : ' + pro.zones.map(function (z) { return z.name + ' — ' + z.main; }).join(' / '));
    L.push('■ 배합 비율 : ' + (r.known ? r.text + ' (' + r.label + ')' : '제조사 확인 필요'));
    L.push('■ 방치 : 자연 방치 20~30분 (20분 컬러 체크 → 30분 종료)');
    if (plan.seniorReasons.length) L.push('■ 확인 필요 : 선배 디자이너 확인 (' + plan.seniorReasons.join(' · ') + ')');
    if (plan.infeasible && plan.alternative) L.push('■ 1회 시술 대안 : ' + plan.alternative.title + ' — ' + plan.alternative.text);
    plan.warnings.forEach(function (w) { L.push('■ 주의 : ' + w.title + ' — ' + w.text); });
    L.push('※ 매번 48시간 전 패치테스트 필수 · (주)브넬 1577-9111');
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
    L.push('※ 튜브별 비율 가중 합산 · 카탈로그에 없는 비율은 제조사 확인 필요 · 매번 48시간 전 패치테스트 필수');
    return L.join('\n');
  }

  /* ---------------------------------------------------------
     19. 하위 화면 / 모달 / 토스트 제어 + 이벤트
  --------------------------------------------------------- */
  function switchTab(tab) {
    state.tab = tab;
    $$('.panel').forEach(function (p) { p.classList.toggle('is-active', p.id === 'view-' + tab); });
    $$('.nav-btn').forEach(function (b) {
      const on = b.dataset.tab === tab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (tab === 'home') renderHome();
    if (tab === 'beginner') renderBeginner();
    if (tab === 'pro') renderPro();
    if (tab === 'atlas') renderAtlas();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  }
  function openMode(mode) {
    if (allergyBlocked()) {
      hideToast();
      $('#modalBody').innerHTML = '<h3 style="font-size:20px;font-weight:800;margin-top:6px">절대로 사용하지 마세요</h3>' +
        '<div class="callout callout-danger" style="margin-top:12px"><span class="c-ico">⛔</span><div>과거 염색으로 인한 알레르기 이력이 설정돼 있어 처방 계산을 진행할 수 없어요. 이력이 잘못 입력됐다면 <b>공식 가이드</b>에서 바꿀 수 있어요. · 상담실 1577-9111</div></div>' +
        '<div class="btn-row" style="margin-top:16px"><button type="button" class="btn btn-secondary" data-act="close-modal">닫기</button><button type="button" class="btn btn-primary" data-act="open-guide">가이드에서 바꾸기</button></div>';
      $('#modal').hidden = false; document.body.style.overflow = 'hidden';
      return;
    }
    if (mode === 'beginner') switchTab('beginner');
    else if (mode === 'pro') switchTab('pro');
    else if (mode === 'root') openRoot();
  }

  function handleAct(el) {
    const act = el.dataset.act;
    const b = state.beginner, r = state.root, p = state.pro, m = state.mix;
    switch (act) {
      case 'open-mode': openMode(el.dataset.mode); break;
      case 'open-guide': closeModal(); openGuide(el.dataset.focus); break;
      case 'close-guide': closeGuide(); break;
      case 'close-root': closeRoot(); break;
      case 'close-modal': closeModal(); break;
      case 'dismiss-night': state.nightDismissed = true; saveLS('venel_v2_night', true); renderHome(); if (state.tab === 'pro') renderPro(); break;
      case 'open-weigh': openWeigh(); break;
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

      /* 초보 */
      case 'b-allergy':
        b.allergy = el.dataset.v;
        state.safety.allergy = el.dataset.v === 'yes' ? 'yes' : 'no';
        saveLS('venel_v2_safety', state.safety);
        renderBeginner(); renderHome();
        break;
      case 'b-patch':
        b.patch = el.dataset.v;
        if (el.dataset.v === 'done') { state.safety.patch = 'done'; saveLS('venel_v2_safety', state.safety); }
        renderBeginner(); renderHome();
        break;
      case 'b-area':
        if (el.dataset.v === 'root') openRootFromBeginner();
        else renderBeginner();
        break;
      case 'b-level': b.level = Number(el.dataset.v); renderBeginner(); break;
      case 'b-history': b.history = el.dataset.v; renderBeginner(); break;
      case 'b-grey': b.grey = el.dataset.v; renderBeginner(); break;
      case 'b-line': b.pickLine = el.dataset.v; b.pickTone = (TONES.filter(function (t) { return t.line === b.pickLine; })[0] || {}).id || b.pickTone; renderBeginner(); break;
      case 'b-tone': b.pickTone = el.dataset.v; renderBeginner(); break;
      case 'b-shade': setBeginnerTarget(el.dataset.code); break;
      case 'b-next':
        if (b.step < 4) { b.step++; renderBeginner(); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} }
        else if (b.target) buildBeginnerResult();
        break;
      case 'b-prev': if (b.step > 0) { b.step--; renderBeginner(); } break;
      case 'b-reset': state.beginner = freshBeginnerState(); timerReset(); timer.twoStage = false; renderBeginner(); break;
      case 'b-oxid': b.oxidant = el.dataset.v; b.plan = rebuildPlanFromState('beginner'); state.lastPlan = b.plan; state.lastPlanSource = 'beginner'; renderBeginner(); break;
      case 'b-total': b.totalG = Number(el.dataset.v); b.plan = rebuildPlanFromState('beginner'); state.lastPlan = b.plan; state.lastPlanSource = 'beginner'; renderBeginner(); break;
      case 'b-to-pro': if (b.target) { p.hair.level = b.level; p.hair.history = b.history; p.hair.grey = b.grey; p.target = { mode: 'venel', sku: b.target, match: null }; const s = SKU_BY[b.target]; p.pickTone = s.toneId; p.pickLine = s.line; switchTab('pro'); } break;

      /* 뿌리 */
      case 'r-type': r.type = el.dataset.v; if (r.type === 'grey') { r.pickLine = 'base'; r.pickTone = 'B-NB'; } else if (r.type === 'bleach') { r.pickLine = 'fashion'; r.pickTone = '13'; } else { r.pickLine = 'base'; r.pickTone = 'B-NB'; } renderRoot(); break;
      case 'r-level': r.lengthLevel = Number(el.dataset.v); renderRoot(); break;
      case 'r-rootlevel': r.rootLevel = Number(el.dataset.v); renderRoot(); break;
      case 'r-rootlen': r.rootLen = el.dataset.v; renderRoot(); break;
      case 'r-greyamt': r.greyAmt = el.dataset.v; renderRoot(); break;
      case 'r-line': r.pickLine = el.dataset.v; r.pickTone = (TONES.filter(function (t) { return t.line === r.pickLine; })[0] || {}).id || r.pickTone; renderRoot(); break;
      case 'r-tone': r.pickTone = el.dataset.v; renderRoot(); break;
      case 'r-shade': setRootTarget(el.dataset.code); break;
      case 'r-next':
        if (r.step < 4) { r.step++; renderRoot(); const rb = $('#subscreen-root'); if (rb) rb.scrollTop = 0; }
        else if (r.target) buildRootResult();
        break;
      case 'r-prev': if (r.step > 0) { r.step--; renderRoot(); const rb2 = $('#subscreen-root'); if (rb2) rb2.scrollTop = 0; } break;
      case 'r-reset': state.root = freshRootState(); timerReset(); timer.twoStage = false; renderRoot(); break;
      case 'r-oxid': r.oxidant = el.dataset.v; r.plan = rebuildPlanFromState('root'); state.lastPlan = r.plan; state.lastPlanSource = 'root'; renderRoot(); break;
      case 'r-total': r.totalG = Number(el.dataset.v); r.plan = rebuildPlanFromState('root'); state.lastPlan = r.plan; state.lastPlanSource = 'root'; renderRoot(); break;
      case 'r-to-pro': if (r.target) { p.hair.level = r.rootLevel; p.hair.history = r.type === 'bleach' ? 'bleach' : 'virgin'; p.hair.grey = r.type === 'grey' ? (r.greyAmt === 'high' ? 'high' : 'low') : 'none'; p.target = { mode: 'venel', sku: r.target, match: null }; const rs = SKU_BY[r.target]; p.pickTone = rs.toneId; p.pickLine = rs.line; closeRoot(); switchTab('pro'); } break;

      /* 전문가 */
      case 'pro-level': p.hair.level = Number(el.dataset.v); renderProHair(); renderProResult(); break;
      case 'pro-history': p.hair.history = el.dataset.v; renderProHair(); renderProResult(); break;
      case 'pro-undertone': p.hair.undertone = el.dataset.v; renderProHair(); renderProResult(); break;
      case 'pro-grey': p.hair.grey = el.dataset.v; renderProHair(); renderProResult(); break;
      case 'pro-line': p.pickLine = el.dataset.v; p.pickTone = (TONES.filter(function (t) { return t.line === p.pickLine; })[0] || {}).id || p.pickTone; renderProTarget(); break;
      case 'pro-tone': p.pickTone = el.dataset.v; renderProTarget(); break;
      case 'pro-shade': {
        const code = el.dataset.code;
        if (code === 'Black') { state.pendingBlack = { ctx: 'pro', code: code }; openVividBlackModal(); }
        else { p.target = { mode: 'venel', sku: code, match: null }; const ps = SKU_BY[code]; p.pickTone = ps.toneId; p.pickLine = ps.line; renderProTarget(); renderProResult(); }
        break;
      }
      case 'pro-manual-target': p.target = { mode: 'venel', sku: p.target.sku, match: null }; renderProTarget(); break;
      case 'photo-auto': {
        const side = el.dataset.side; const st = photos[side];
        if (!st.has) { toast('먼저 사진을 올려 주세요'); break; }
        st.points = [{ x: 0.5, y: 0.3 }]; applyPhotoSamples(side); toast('정수리 부근을 샘플했어요');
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
        st.points = []; updatePhotoUI(side); toast('샘플 점을 비웠어요'); break;
      }

      /* 믹스 */
      case 'mix-mode': m.mode = el.dataset.v; renderMixSlots(); renderMix(); break;
      case 'mix-add': mixAddSlot(); break;
      case 'mix-remove': {
        const i = Number(el.dataset.i);
        m.slots[i] = { code: '', val: 0 };
        // 빈 슬롯을 뒤로 정리
        m.slots.sort(function (x, y) { return (y.code ? 1 : 0) - (x.code ? 1 : 0); });
        renderMixSlots(); renderMix(); break;
      }
      case 'cl13-toggle': m.cl13.on = !m.cl13.on; if (m.cl13.on && !m.cl13.val) m.cl13.val = 10; renderMixSlots(); renderMix(); break;
      case 'mix-total-set': {
        m.totalG = Number(el.dataset.v);
        $$('[data-act="mix-total-set"]').forEach(function (c) { c.classList.toggle('is-active', Number(c.dataset.v) === m.totalG); });
        const inp = $('#mixTotalInput'); if (inp) inp.value = m.totalG;
        break;
      }
      case 'mix-inverse': inverseMix(); break;
      case 'mix-copy': { const t = mixCopyText(); if (t) copyText(t, '믹스 처방을 복사했어요'); else toast('담긴 제품이 없어요'); break; }

      /* 도감 */
      case 'atlas-line': state.atlas.line = el.dataset.v; renderAtlas(); break;
      case 'atlas-level': state.atlas.level = el.dataset.v; renderAtlas(); break;
      case 'atlas-open': closeModal(); openSkuModal(el.dataset.code); break;
      case 'modal-shade': closeModal(); openSkuModal(el.dataset.code); break;
      case 'modal-beginner': {
        const code = el.dataset.code; closeModal();
        if (code === 'Black') { state.pendingBlack = { ctx: 'beginner', code: code }; switchTab('beginner'); state.beginner.view = 'wizard'; state.beginner.step = 4; renderBeginner(); openVividBlackModal(); break; }
        state.beginner.view = 'wizard'; state.beginner.step = 4; state.beginner.target = code;
        const s = SKU_BY[code]; state.beginner.pickTone = s.toneId; state.beginner.pickLine = s.line;
        switchTab('beginner'); toast(code + ' 색을 골랐어요 — 초보 모드에서 이어가요');
        break;
      }
      case 'modal-mix': {
        const code = el.dataset.code; closeModal();
        if (code === 'Black') {
          // 도감 경로도 VIVID Black 톤업 제한 경고를 반드시 거치게 — 확인 전에는 슬롯에 추가하지 않음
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
        switchTab('pro'); renderMixSlots(); renderMix(); toast(code + '을(를) 믹스에 담았어요');
        break;
      }
      case 'vivid-black-ok': applyVividBlackOk(); break;

      /* 가이드 */
      case 'guide-safety':
        state.safety.allergy = el.dataset.v; saveLS('venel_v2_safety', state.safety);
        state.beginner.allergy = el.dataset.v;
        renderGuide(); renderHome();
        break;
      case 'patch-calc': runPatchCalc(el.dataset.target, false); break;
      case 'patch-quick': runPatchCalc(el.dataset.target, true); break;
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

      /* 복사 */
      case 'copy-plan': {
        if (!state.lastPlan) break;
        copyText(planCopyText(state.lastPlan, el.dataset.ctx === 'root' ? 'root' : 'beginner'), '레시피를 복사했어요');
        break;
      }
      case 'copy-pro': { const t = proCopyText(); if (t) copyText(t, '전문가 처방을 복사했어요'); break; }
    }
  }
  function renderTimerGapChips() {
    $$('[data-act="gap-set"]').forEach(function (c) { c.classList.toggle('is-active', Number(c.dataset.v) === timer.gapMin); });
  }
  function rebuildPlanFromState(which) {
    if (which === 'beginner') {
      const b = state.beginner;
      return buildPlan({ mode: 'beginner', area: 'full', level: b.level, history: b.history, grey: b.grey, undertone: 'neutral', skuCode: b.target, oxidant: b.oxidant, totalG: b.totalG });
    }
    const r = state.root;
    return buildPlan({ mode: 'root', area: 'root', rootType: r.type, rootLen: r.rootLen, level: r.rootLevel, rootLevel: r.rootLevel, lengthLevel: r.lengthLevel, history: r.type === 'bleach' ? 'bleach' : 'virgin', grey: r.type === 'grey' ? (r.greyAmt === 'high' ? 'high' : 'low') : 'none', undertone: 'neutral', skuCode: r.target, oxidant: r.oxidant, totalG: r.totalG });
  }

  /* ---------------------------------------------------------
     20. 이벤트 바인딩
  --------------------------------------------------------- */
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
          if (ev.target.closest('canvas') || ev.target.closest('.dots')) {
            // 캔버스 클릭은 캔버스 자체 핸들러가 처리
            return;
          }
          if (!photos[side].has) input.click();
        });
        drop.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (!photos[side].has) input.click(); } });
      }
      const reset = $('#reset-' + side);
      if (reset) reset.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const st = photos[side];
        st.has = false; st.points = []; st.gains = null; st.calibrating = false; st.last = null;
        if (st.ctx) st.ctx.clearRect(0, 0, st.canvas.width, st.canvas.height);
        st.canvas.hidden = true;
        drop.classList.remove('has-photo');
        reset.hidden = true;
        const wb = $('[data-act="photo-white"][data-side="' + side + '"]'); if (wb) wb.classList.remove('is-on');
        updatePhotoUI(side);
        if (side === 'target') { if (state.pro.target.mode === 'photo') { state.pro.target.mode = 'venel'; state.pro.target.match = null; } renderProTarget(); renderProResult(); }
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
      if ($('#subscreen-root').classList.contains('is-open')) { closeRoot(); return; }
      if ($('#subscreen-guide').classList.contains('is-open')) closeGuide();
    });
    // 시스템 다크모드 변경 감지 → 야간모드 배너 갱신
    try {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq && mq.addEventListener) mq.addEventListener('change', function () { renderHome(); if (state.tab === 'pro') renderPro(); });
    } catch (e) {}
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
     21. 초기화
  --------------------------------------------------------- */
  function init() {
    // 저장된 안전 설정 불러오기
    const saved = loadLS('venel_v2_safety', null);
    if (saved) {
      state.safety.allergy = saved.allergy || null;
      state.safety.patch = saved.patch || null;
      if (state.safety.allergy === 'yes') { state.beginner.allergy = 'yes'; }
      if (state.safety.allergy === 'no') { state.beginner.allergy = 'no'; }
      if (state.safety.patch === 'done') state.beginner.patch = 'done';
    }
    if (loadLS('venel_v2_night', false)) state.nightDismissed = true;
    initPhoto('current');
    initPhoto('target');
    initMixUI();
    bindEvents();
    renderHome();
    renderBeginner();
    renderPro();
    renderAtlas();
    updatePhotoUI('current'); updatePhotoUI('target');
    setInterval(function () { if (timer.running) { updateTimerUI(); checkTimerAlerts(); } }, 400);

    // 서비스워커 (외부 전송 없음 · 오프라인 캐시)
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {}
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
