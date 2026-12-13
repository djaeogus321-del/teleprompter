/* 텔레프롬프터 — 카메라 + 반투명 대본 + 녹화 */
(() => {
'use strict';

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.prototype.slice.call(r.querySelectorAll(s));

const LS_SCRIPTS = 'tp.scripts.v2';
const LS_SETTINGS = 'tp.settings.v2';

/* ---------------------------------------------------------------- 기본값 */
const SAMPLE_SCRIPTS = [
  {
    id: 'sample-reels',
    title: '릴스 오프닝 (15초)',
    body:
`안녕하세요, 헤어 디자이너 OOO입니다.

오늘은 손님들이 가장 많이 물어보는
"아침에 볼륨이 안 살아나는 이유"를
15초 안에 정리해 드릴게요.

첫 번째, 샴푸 후 두피를
충분히 말리지 않는 것.

두 번째, 늘 같은 자리에서만
가르마를 타는 습관.

세 번째, 트리트먼트를
모발 끝에만 바르는 것.

오늘부터 하나씩만 바꿔 보세요.
다음 날 아침이 달라집니다.

궁금한 점은 댓글로 남겨 주세요.`
  },
  {
    id: 'sample-product',
    title: '제품 소개 (30초)',
    body:
`[제품명], 소개합니다.

이 제품은 세정과 두피 케어를
한 번에 끝내는 데일리 샴푸입니다.

첫째, 약산성 처방으로
매일 사용해도 자극이 적습니다.

둘째, 미세 거품이
모공 속 노폐물까지 씻어냅니다.

셋째, 세라마이드 성분이
손상된 모발 겉면을 감싸 줍니다.

사용법은 간단합니다.

젖은 두피에 충분히 마사지한 뒤
미지근한 물로 헹궈 주세요.

지금 [채널]에서 만나보세요.`
  }
];

const DEFAULT_SETTINGS = {
  pos: 'top',
  bg: 55,
  font: 26,
  lineHeight: 1.6,
  speed: 1.0,
  countdown: 3,
  quality: '1080',
  mirror: true,
  wake: true,
  scriptId: 'sample-reels'
};

/* ---------------------------------------------------------------- 상태 */
const state = {
  scripts: [],
  settings: { ...DEFAULT_SETTINGS },
  facing: 'user',
  camStream: null,
  canvasStream: null,
  recorder: null,
  chunks: [],
  recording: false,
  recStart: 0,
  recTimer: null,
  lastBlob: null,
  lastUrl: null,
  raf: 0,
  drawRaf: 0,
  scrollPos: 0,
  scrolling: false,
  lastT: 0,
  wakeLock: null,
  editingId: null,
  busy: false
};

/* ---------------------------------------------------------------- 저장 */
function loadStorage() {
  let scripts = null;
  try {
    const raw = localStorage.getItem(LS_SCRIPTS);
    if (raw) scripts = JSON.parse(raw);
  } catch (e) { scripts = null; }
  if (!Array.isArray(scripts) || scripts.length === 0) scripts = SAMPLE_SCRIPTS.map(s => ({ ...s }));

  let set = null;
  try {
    const raw = localStorage.getItem(LS_SETTINGS);
    if (raw) set = JSON.parse(raw);
  } catch (e) { set = null; }
  state.scripts = scripts
    .filter(s => s && typeof s.body === 'string')
    .map((s, i) => ({ id: s.id || 's' + i, title: String(s.title || '대본 ' + (i + 1)), body: s.body }));
  state.settings = Object.assign({}, DEFAULT_SETTINGS, set || {});
  if (!state.scripts.some(s => s.id === state.settings.scriptId)) {
    state.settings.scriptId = state.scripts[0].id;
  }
}
function saveScripts() {
  try { localStorage.setItem(LS_SCRIPTS, JSON.stringify(state.scripts)); } catch (e) {}
}
function saveSettings() {
  try { localStorage.setItem(LS_SETTINGS, JSON.stringify(state.settings)); } catch (e) {}
}
function currentScript() {
  return state.scripts.find(s => s.id === state.settings.scriptId) || state.scripts[0] || null;
}

/* ---------------------------------------------------------------- 엘리먼트 */
const el = {
  cam: $('#cam'),
  canvas: $('#recCanvas'),
  camOff: $('#camOff'),
  camMsg: $('#camMsg'),
  btnCamOn: $('#btnCamOn'),
  btnScriptOnly: $('#btnScriptOnly'),
  btnCamChip: $('#btnCamChip'),

  prompter: $('#prompter'),
  prompterBg: $('#prompterBg'),
  scriptScroll: $('#scriptScroll'),
  scriptText: $('#scriptText'),
  spacerTop: $('#spacerTop'),
  spacerBottom: $('#spacerBottom'),
  endChip: $('#endChip'),

  topBar: $('#topBar'),
  recBadge: $('#recBadge'),
  recTime: $('#recTime'),
  btnSwitch: $('#btnSwitch'),
  btnOpenScripts: $('#btnOpenScripts'),
  btnOpenSettings: $('#btnOpenSettings'),

  scriptName: $('#scriptName'),
  speedOut: $('#speedOut'),
  speedRange: $('#speedRange'),
  btnScrollToggle: $('#btnScrollToggle'),
  scrollToggleLabel: $('#scrollToggleLabel'),
  btnRestart: $('#btnRestart'),

  btnCountdown: $('#btnCountdown'),
  btnRecord: $('#btnRecord'),
  btnOpenScripts2: $('#btnOpenScripts2'),

  countdown: $('#countdown'),
  countNum: $('#countNum'),
  toast: $('#toast'),

  resultSheet: $('#resultSheet'),
  playback: $('#playback'),
  fileMeta: $('#fileMeta'),
  btnDownload: $('#btnDownload'),
  btnShare: $('#btnShare'),
  btnRetake: $('#btnRetake'),

  settingsSheet: $('#settingsSheet'),
  segPos: $('#segPos'),
  bgRange: $('#bgRange'), bgOut: $('#bgOut'),
  fontRange: $('#fontRange'), fontOut: $('#fontOut'),
  lhRange: $('#lhRange'), lhOut: $('#lhOut'),
  segCount: $('#segCount'),
  segQuality: $('#segQuality'),
  chkMirror: $('#chkMirror'),
  chkWake: $('#chkWake'),

  scriptsSheet: $('#scriptsSheet'),
  scriptsTitle: $('#scriptsTitle'),
  scriptListView: $('#scriptListView'),
  scriptEditView: $('#scriptEditView'),
  scriptList: $('#scriptList'),
  scriptTitleInput: $('#scriptTitleInput'),
  scriptBodyInput: $('#scriptBodyInput'),
  btnNewScript: $('#btnNewScript'),
  btnExportTxt: $('#btnExportTxt'),
  btnPaste: $('#btnPaste'),
  btnSaveScript: $('#btnSaveScript'),
  btnDeleteScript: $('#btnDeleteScript'),
  btnCancelEdit: $('#btnCancelEdit')
};

/* ---------------------------------------------------------------- 토스트 */
let toastTimer = 0;
function toast(msg, ms = 2200) {
  el.toast.textContent = msg;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), ms);
}

/* ---------------------------------------------------------------- 대본 표시 */
function renderScriptText() {
  const s = currentScript();
  if (!s) {
    el.scriptText.textContent = '대본이 없습니다. [대본]에서 새로 만들어 주세요.';
    el.scriptName.textContent = '대본 없음';
    return;
  }
  el.scriptText.textContent = s.body || '(빈 대본)';
  el.scriptName.textContent = s.title;
  requestAnimationFrame(applySpacers);
}

function applySpacers() {
  const h = el.prompter.clientHeight || 1;
  el.spacerTop.style.height = Math.round(h * 0.30) + 'px';
  el.spacerBottom.style.height = Math.round(h * 0.72) + 'px';
}

/* ---------------------------------------------------------------- 설정 적용 */
function applySettings() {
  const s = state.settings;

  el.prompter.className = 'pos-' + (['top', 'center', 'full'].includes(s.pos) ? s.pos : 'top');
  el.prompterBg.style.backgroundColor = 'rgba(0,0,0,' + (Number(s.bg) / 100).toFixed(3) + ')';

  el.scriptText.style.fontSize = s.font + 'px';
  el.scriptText.style.lineHeight = s.lineHeight;

  el.speedRange.value = s.speed;
  el.speedOut.textContent = Number(s.speed).toFixed(1) + 'x';

  el.btnCountdown.textContent = Number(s.countdown) > 0 ? s.countdown + '초' : '카운트 끔';

  // 설정 시트 컨트롤
  $$('#segPos button').forEach(b => b.classList.toggle('on', b.dataset.pos === s.pos));
  $$('#segCount button').forEach(b => b.classList.toggle('on', Number(b.dataset.cd) === Number(s.countdown)));
  $$('#segQuality button').forEach(b => b.classList.toggle('on', String(b.dataset.q) === String(s.quality)));
  el.bgRange.value = s.bg;      el.bgOut.textContent = s.bg + '%';
  el.fontRange.value = s.font;  el.fontOut.textContent = s.font + 'px';
  el.lhRange.value = s.lineHeight;
  el.lhOut.textContent = Number(s.lineHeight).toFixed(1);
  el.chkMirror.checked = !!s.mirror;
  el.chkWake.checked = !!s.wake;

  updateMirror();
  applySpacers();
  if (state.wakeLock && !s.wake) releaseWakeLock();
}

function updateMirror() {
  const mirror = state.facing === 'user' && !!state.settings.mirror;
  el.cam.classList.toggle('mirror', mirror);
}

/* ---------------------------------------------------------------- 카메라 */
function setCamMessage(title, msg, isError) {
  el.camOff.classList.remove('hidden');
  el.camOff.classList.toggle('error', !!isError);
  el.camMsg.innerHTML = msg;
  const t = el.camOff.querySelector('.camTitle');
  if (t) t.textContent = title;
}

function camErrorMessage(err) {
  const name = (err && err.name) || '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return {
      t: '카메라 권한이 꺼져 있어요',
      m: '카메라와 마이크를 허용해야 촬영할 수 있습니다.<br />주소창 옆 <b>자물쇠(ⓘ)</b> → 권한 → 카메라·마이크를 <b>허용</b>으로 바꾼 뒤 새로고침해 주세요.'
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return { t: '카메라를 찾을 수 없어요', m: '이 기기에 사용할 수 있는 카메라가 없습니다.<br />다른 기기에서 열어 주세요.' };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      t: '카메라를 열 수 없어요',
      m: '다른 앱(카메라·줌·영상통화)이 카메라를 쓰고 있을 수 있습니다.<br />그 앱을 완전히 닫고 다시 시도해 주세요.'
    };
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return { t: '카메라 설정을 맞출 수 없어요', m: '요청한 화질을 지원하지 않습니다. 다시 시도해 주세요.' };
  }
  return {
    t: '카메라를 켤 수 없어요',
    m: '브라우저가 카메라를 지원하지 않거나 잠시 문제가 생겼습니다.<br />크롬·사파리 최신 버전에서 다시 열어 주세요.'
  };
}

function stopCamera() {
  if (state.camStream) {
    state.camStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
    state.camStream = null;
  }
  el.cam.srcObject = null;
}

async function startCamera(facing, isAuto) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setCamMessage('카메라를 쓸 수 없어요',
      '이 브라우저는 카메라 기능을 지원하지 않습니다.<br />크롬(안드로이드) 또는 사파리(아이폰)에서 열어 주세요.', true);
    return false;
  }
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
    setCamMessage('보안 연결이 필요해요', '카메라는 <b>https</b> 주소에서만 열립니다.<br />주소가 https로 시작하는지 확인해 주세요.', true);
    return false;
  }

  const want = facing === 'environment' ? 'environment' : 'user';
  stopCamera();
  el.btnCamOn.disabled = true;
  el.btnCamOn.textContent = '카메라 여는 중…';

  const tries = [
    { video: { facingMode: { ideal: want }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } },
    { video: { facingMode: want }, audio: true },
    { video: true, audio: true }
  ];

  let lastErr = null;
  for (const c of tries) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(c);
      state.camStream = stream;
      state.facing = (stream.getVideoTracks()[0] && stream.getVideoTracks()[0].getSettings().facingMode) || want;
      el.cam.srcObject = stream;
      try { await el.cam.play(); } catch (e) {}
      el.camOff.classList.add('hidden');
      updateMirror();
      const v = stream.getVideoTracks()[0];
      if (v) v.addEventListener('ended', () => {
        setCamMessage('카메라가 멈췄어요', '카메라 연결이 끊겼습니다. 아래 버튼으로 다시 켜 주세요.', true);
      });
      el.btnCamOn.disabled = false;
      el.btnCamOn.textContent = '카메라 켜기';
      el.btnCamChip.classList.add('hidden');
      requestWakeLock();
      return true;
    } catch (e) {
      lastErr = e;
      // 권한 거부 등은 재시도해도 같으므로 즉시 종료
      if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.name === 'NotFoundError')) break;
    }
  }

  const info = camErrorMessage(lastErr);
  if (isAuto && lastErr && (lastErr.name === 'NotAllowedError' || lastErr.name === 'SecurityError')) {
    setCamMessage('카메라를 켜 주세요',
      '아래 <b>카메라 켜기</b>를 누르면 카메라·마이크 사용을 물어봅니다.<br />권한 창에서 <b>허용</b>을 눌러 주세요.', false);
  } else {
    setCamMessage(info.t, info.m, true);
  }
  el.btnCamOn.disabled = false;
  el.btnCamOn.textContent = '다시 켜기';
  return false;
}

async function switchCamera() {
  if (state.recording) { toast('녹화 중에는 카메라를 바꿀 수 없어요.'); return; }
  if (!state.camStream) { startCamera(state.facing); return; }
  const before = state.facing;
  const next = before === 'user' ? 'environment' : 'user';
  const ok = await startCamera(next);
  if (!ok) { await startCamera(before); toast('이 기기에는 반대쪽 카메라가 없어요.'); return; }
  if (state.facing === before) toast('이 기기에서는 카메라를 바꿀 수 없어 보여요. (카메라가 하나예요)', 2600);
}

/* ---------------------------------------------------------------- 스크롤 */
function pxPerSec() {
  const base = 22; // 1.0x, 26px 기준(자연스러운 말 속도)
  const scale = Number(state.settings.font) / 26;
  return base * Number(state.settings.speed) * scale;
}

function scrollMax() {
  return Math.max(0, el.scriptScroll.scrollHeight - el.scriptScroll.clientHeight);
}

function scrollTick(t) {
  if (!state.scrolling) return;
  const dt = state.lastT ? Math.min(0.1, (t - state.lastT) / 1000) : 0;
  state.lastT = t;
  state.scrollPos += pxPerSec() * dt;
  const max = scrollMax();
  if (state.scrollPos >= max) {
    state.scrollPos = max;
    el.scriptScroll.scrollTop = max;
    pauseScroll(true);
    return;
  }
  el.scriptScroll.scrollTop = state.scrollPos;
  state.raf = requestAnimationFrame(scrollTick);
}

function startScroll(fromTop) {
  if (fromTop !== false) {
    state.scrollPos = 0;
    el.scriptScroll.scrollTop = 0;
  } else {
    state.scrollPos = el.scriptScroll.scrollTop;
  }
  el.endChip.hidden = true;
  state.scrolling = true;
  state.lastT = 0;
  el.btnScrollToggle.classList.add('running');
  el.scrollToggleLabel.textContent = '❚❚ 일시정지';
  cancelAnimationFrame(state.raf);
  state.raf = requestAnimationFrame(scrollTick);
  requestWakeLock();
}

function pauseScroll(ended) {
  state.scrolling = false;
  cancelAnimationFrame(state.raf);
  el.btnScrollToggle.classList.remove('running');
  el.scrollToggleLabel.textContent = '▶ 스크롤 시작';
  if (ended) {
    el.endChip.hidden = false;
    toast('대본 끝까지 왔어요.');
  }
}

function toggleScroll() {
  if (state.scrolling) { pauseScroll(false); return; }
  // 이어서 재생: 끝까지 간 상태면 처음부터
  if (el.scriptScroll.scrollTop >= scrollMax() - 2) startScroll(true);
  else startScroll(false);
}

function restartScroll() {
  state.scrollPos = 0;
  el.scriptScroll.scrollTop = 0;
  el.endChip.hidden = true;
  if (!state.scrolling) startScroll(false);
}

/* ---------------------------------------------------------------- 화면 켜두기 */
async function requestWakeLock() {
  if (!state.settings.wake) return;
  if (!('wakeLock' in navigator) || state.wakeLock) return;
  try {
    state.wakeLock = await navigator.wakeLock.request('screen');
    state.wakeLock.addEventListener('release', () => { state.wakeLock = null; });
  } catch (e) {}
}
function releaseWakeLock() {
  if (state.wakeLock) { try { state.wakeLock.release(); } catch (e) {} state.wakeLock = null; }
}

/* ---------------------------------------------------------------- 녹화 */
function pickMime() {
  const cands = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1.4D401E,mp4a.40.2',
    'video/mp4;codecs=avc1.64001E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=h264,opus',
    'video/webm'
  ];
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
  for (const c of cands) {
    try { if (MediaRecorder.isTypeSupported(c)) return c; } catch (e) {}
  }
  return '';
}

function drawFrame() {
  if (!state.recording && !state.drawRaf) return;
  const c = el.canvas, ctx = c.getContext('2d', { alpha: false });
  const vw = el.cam.videoWidth, vh = el.cam.videoHeight;
  if (ctx && vw && vh) {
    const scale = Math.max(c.width / vw, c.height / vh);
    const dw = vw * scale, dh = vh * scale;
    const dx = (c.width - dw) / 2, dy = (c.height - dh) / 2;
    // 화면에 보이는 그대로(전면 거울 모드) 녹화되도록 캔버스도 반전
    if (el.cam.classList.contains('mirror')) {
      ctx.save();
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(el.cam, dx, dy, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(el.cam, dx, dy, dw, dh);
    }
  }
  state.drawRaf = requestAnimationFrame(drawFrame);
}

function canvasSupported() {
  return typeof el.canvas.captureStream === 'function';
}

function showCountdown(n) {
  return new Promise(resolve => {
    if (!n || n < 1) { resolve(); return; }
    el.countdown.classList.remove('hidden');
    let left = n;
    const tick = () => {
      el.countNum.textContent = String(left);
      el.countNum.style.animation = 'none';
      void el.countNum.offsetWidth;
      el.countNum.style.animation = '';
      left -= 1;
      if (left <= 0) {
        setTimeout(() => { el.countdown.classList.add('hidden'); resolve(); }, 700);
      } else {
        setTimeout(tick, 900);
      }
    };
    tick();
  });
}

function fmtTime(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(t / 60)).padStart(2, '0');
  const s = String(t % 60).padStart(2, '0');
  return m + ':' + s;
}

function startRecTimer() {
  stopRecTimer();
  state.recStart = Date.now();
  el.recTime.textContent = '00:00';
  el.recTimer = setInterval(() => {
    el.recTime.textContent = fmtTime(Date.now() - state.recStart);
  }, 250);
}
function stopRecTimer() {
  if (state.recTimer) { clearInterval(state.recTimer); state.recTimer = null; }
}

async function startRecording() {
  if (state.recording || state.busy) return;
  if (typeof MediaRecorder === 'undefined') {
    toast('이 브라우저는 녹화를 지원하지 않아요. 크롬·사파리 최신 버전을 써 주세요.', 4000);
    return;
  }
  state.busy = true;
  el.btnRecord.disabled = true;

  if (!state.camStream) {
    const ok = await startCamera(state.facing);
    if (!ok) { state.busy = false; el.btnRecord.disabled = false; return; }
  }

  await showCountdown(Number(state.settings.countdown) || 0);

  if (!state.camStream) { state.busy = false; el.btnRecord.disabled = false; return; }

  // 화질
  const q = String(state.settings.quality) === '1080' ? [1080, 1920] : [720, 1280];

  let outStream = null;
  let usedCanvas = false;
  try {
    if (canvasSupported() && el.cam.videoWidth) {
      el.canvas.width = q[0];
      el.canvas.height = q[1];
      const ctx = el.canvas.getContext('2d', { alpha: false });
      if (ctx) ctx.fillStyle = '#000';
      if (ctx) ctx.fillRect(0, 0, el.canvas.width, el.canvas.height);
      state.drawRaf = 1;
      state.recording = true;          // drawFrame 루프 진입 허용
      drawFrame();
      state.canvasStream = el.canvas.captureStream(30);
      outStream = new MediaStream(state.canvasStream.getVideoTracks());
      usedCanvas = true;
    }
  } catch (e) {
    usedCanvas = false;
    if (state.drawRaf) { cancelAnimationFrame(state.drawRaf); state.drawRaf = 0; }
  }

  if (!outStream) {
    outStream = new MediaStream(state.camStream.getVideoTracks());
  }
  state.camStream.getAudioTracks().forEach(t => outStream.addTrack(t));

  const mime = pickMime();
  const opts = { videoBitsPerSecond: q[0] >= 1080 ? 8000000 : 5000000, audioBitsPerSecond: 128000 };
  if (mime) opts.mimeType = mime;

  let rec;
  try {
    rec = new MediaRecorder(outStream, opts);
  } catch (e) {
    try { rec = new MediaRecorder(outStream); } catch (e2) {
      toast('녹화를 시작할 수 없어요: ' + ((e2 && e2.name) || '오류'), 4000);
      cleanupRecordingStream();
      state.recording = false; state.busy = false; el.btnRecord.disabled = false;
      return;
    }
  }

  state.recorder = rec;
  state.chunks = [];
  state.usedCanvas = usedCanvas;
  rec.ondataavailable = ev => { if (ev.data && ev.data.size) state.chunks.push(ev.data); };
  rec.onerror = ev => {
    const n = ev.error && ev.error.name;
    toast(n === 'NotSupportedError'
      ? '이 브라우저는 이 화질의 녹화를 지원하지 않아요. 설정에서 720p로 바꿔 보세요.'
      : '녹화 중 오류가 났어요 (' + (n || '알 수 없음') + ')', 4000);
  };
  rec.onstop = onRecStop;

  state.recording = true;
  try {
    rec.start(1000);
  } catch (e) {
    toast('녹화를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.', 3500);
    state.recording = false; state.busy = false; el.btnRecord.disabled = false;
    cleanupRecordingStream();
    return;
  }

  el.btnRecord.classList.add('recording');
  el.btnRecord.setAttribute('aria-label', '녹화 정지');
  el.btnRecord.disabled = false;
  el.recBadge.classList.remove('hidden');
  startRecTimer();
  requestWakeLock();
  state.busy = false;

  // 녹화 시작과 동시에 대본 스크롤 시작 (새 테이크: 처음부터)
  startScroll(true);
}

function cleanupRecordingStream() {
  if (state.drawRaf) { cancelAnimationFrame(state.drawRaf); state.drawRaf = 0; }
  if (state.canvasStream) {
    state.canvasStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
    state.canvasStream = null;
  }
  if (state.recorder) state.recorder = null;
}

function stopRecording() {
  if (!state.recording) return;
  state.recording = false;
  el.btnRecord.classList.remove('recording');
  el.btnRecord.setAttribute('aria-label', '녹화 시작');
  el.recBadge.classList.add('hidden');
  stopRecTimer();
  pauseScroll(false);
  try { if (state.recorder && state.recorder.state !== 'inactive') state.recorder.stop(); } catch (e) {}
}

function extFor(mime, type) {
  const t = (type || mime || '').toLowerCase();
  if (t.indexOf('mp4') >= 0) return 'mp4';
  if (t.indexOf('webm') >= 0) return 'webm';
  if (t.indexOf('3gpp') >= 0) return '3gp';
  return 'webm';
}

function onRecStop() {
  const mime = state.recorder ? state.recorder.mimeType : '';
  const parts = state.chunks.slice();
  const blob = new Blob(parts, { type: (mime || 'video/webm').split(';')[0] });
  cleanupRecordingStream();

  if (!blob.size) {
    toast('녹화본이 비어 있어요. 2~3초 더 길게 찍어 주세요.', 3500);
    return;
  }

  if (state.lastUrl) { try { URL.revokeObjectURL(state.lastUrl); } catch (e) {} }
  state.lastBlob = blob;
  state.lastUrl = URL.createObjectURL(blob);
  state.lastExt = extFor(mime, blob.type);

  el.playback.src = state.lastUrl;
  const dur = Math.round((Date.now() - state.recStart) / 1000);
  el.fileMeta.textContent = fmtTime(dur * 1000) + ' · ' + (blob.size / (1024 * 1024)).toFixed(1) + 'MB · ' + state.lastExt.toUpperCase();
  openSheet('resultSheet');

  el.btnShare.classList.toggle('hidden', !(navigator.canShare && typeof navigator.share === 'function'));
}

function fileName() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return 'teleprompter_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.' + (state.lastExt || 'webm');
}

function downloadVideo() {
  if (!state.lastUrl) { toast('저장할 영상이 없어요.'); return; }
  const a = document.createElement('a');
  a.href = state.lastUrl;
  a.download = fileName();
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast('저장을 시작했어요. 다운로드 폴더를 확인해 주세요.', 3000);
}

async function shareVideo() {
  if (!state.lastBlob) return;
  try {
    const f = new File([state.lastBlob], fileName(), { type: state.lastBlob.type || 'video/webm' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      await navigator.share({ files: [f], title: '녹화 영상' });
    } else {
      toast('이 브라우저는 공유를 지원하지 않아요. 저장을 눌러 주세요.');
    }
  } catch (e) { /* 사용자가 취소 */ }
}

/* ---------------------------------------------------------------- 시트 */
function openSheet(id) {
  const s = document.getElementById(id);
  if (!s) return;
  s.classList.remove('hidden');
  if (id === 'scriptsSheet') showScriptList();
}
function closeSheet(id) {
  const s = document.getElementById(id);
  if (!s) return;
  s.classList.add('hidden');
  if (id === 'resultSheet') { try { el.playback.pause(); } catch (e) {} }
}

/* ---------------------------------------------------------------- 대본 목록/편집 */
function showScriptList() {
  el.scriptListView.classList.remove('hidden');
  el.scriptEditView.classList.add('hidden');
  el.scriptsTitle.textContent = '대본';
  renderScriptList();
}

function renderScriptList() {
  el.scriptList.textContent = '';
  if (!state.scripts.length) {
    const p = document.createElement('div');
    p.className = 'emptyNote';
    p.textContent = '아직 대본이 없어요. 아래 [＋ 새 대본]으로 만들어 주세요.';
    el.scriptList.appendChild(p);
    return;
  }
  state.scripts.forEach(s => {
    const row = document.createElement('div');
    row.className = 'scriptItem' + (s.id === state.settings.scriptId ? ' on' : '');

    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'pick';
    const t = document.createElement('span'); t.className = 't'; t.textContent = s.title;
    const sub = document.createElement('span'); sub.className = 's';
    const firstLine = (s.body || '').split('\n').find(l => l.trim()) || '빈 대본';
    sub.textContent = firstLine.slice(0, 40) + ((s.body || '').length > 40 ? '…' : '');
    pick.appendChild(t); pick.appendChild(sub);
    pick.addEventListener('click', () => {
      state.settings.scriptId = s.id;
      saveSettings();
      renderScriptText();
      pauseScroll(false);
      closeSheet('scriptsSheet');
      toast('「' + s.title + '」 대본으로 바꿨어요.');
    });

    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'edit';
    edit.setAttribute('aria-label', '수정');
    edit.textContent = '✎';
    edit.addEventListener('click', () => openEditor(s.id));

    row.appendChild(pick);
    row.appendChild(edit);
    el.scriptList.appendChild(row);
  });
}

function openEditor(id) {
  state.editingId = id || null;
  const s = id ? state.scripts.find(x => x.id === id) : null;
  el.scriptListView.classList.add('hidden');
  el.scriptEditView.classList.remove('hidden');
  el.scriptsTitle.textContent = s ? '대본 수정' : '새 대본';
  el.scriptTitleInput.value = s ? s.title : '';
  el.scriptBodyInput.value = s ? s.body : '';
  el.btnDeleteScript.classList.toggle('hidden', !s);
  setTimeout(() => { (s ? el.scriptBodyInput : el.scriptTitleInput).focus(); }, 60);
}

function saveEditor() {
  const title = (el.scriptTitleInput.value || '').trim() || '제목 없는 대본';
  const body = el.scriptBodyInput.value || '';
  if (!body.trim()) { toast('대본 내용을 입력해 주세요.'); return; }

  if (state.editingId) {
    const s = state.scripts.find(x => x.id === state.editingId);
    if (s) { s.title = title; s.body = body; }
  } else {
    const s = { id: 's' + Date.now(), title: title, body: body };
    state.scripts.unshift(s);
    state.settings.scriptId = s.id;
  }
  saveScripts(); saveSettings();
  renderScriptText();
  if (state.scrolling) pauseScroll(false);
  showScriptList();
  toast('저장했어요.');
}

function deleteScript() {
  if (!state.editingId) return;
  const s = state.scripts.find(x => x.id === state.editingId);
  if (!s) return;
  if (!confirm('「' + s.title + '」 대본을 삭제할까요?')) return;
  state.scripts = state.scripts.filter(x => x.id !== state.editingId);
  if (!state.scripts.length) state.scripts = SAMPLE_SCRIPTS.map(x => ({ ...x }));
  if (!state.scripts.some(x => x.id === state.settings.scriptId)) state.settings.scriptId = state.scripts[0].id;
  saveScripts(); saveSettings();
  renderScriptText();
  showScriptList();
  toast('삭제했어요.');
}

async function pasteToBody() {
  try {
    const txt = await navigator.clipboard.readText();
    if (!txt) { toast('클립보드가 비어 있어요.'); return; }
    el.scriptBodyInput.value = el.scriptBodyInput.value ? el.scriptBodyInput.value + '\n' + txt : txt;
    toast('붙여넣었어요.');
  } catch (e) {
    el.scriptBodyInput.focus();
    toast('붙여넣기가 막혀 있어요. 입력창을 길게 눌러 [붙여넣기]를 눌러 주세요.', 3500);
  }
}

function exportTxt() {
  const s = currentScript();
  if (!s) { toast('내보낼 대본이 없어요.'); return; }
  const blob = new Blob([s.title + '\n\n' + s.body], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (s.title || '대본').replace(/[\\/:*?"<>|]/g, '_') + '.txt';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('TXT 파일로 저장했어요.');
}

/* ---------------------------------------------------------------- 이벤트 */
function bind() {
  el.btnCamOn.addEventListener('click', () => startCamera(state.facing));
  el.btnSwitch.addEventListener('click', switchCamera);
  el.btnScriptOnly.addEventListener('click', () => {
    el.camOff.classList.add('hidden');
    el.btnCamChip.classList.remove('hidden');
    applySpacers();
  });
  el.btnCamChip.addEventListener('click', () => startCamera(state.facing));

  el.btnScrollToggle.addEventListener('click', toggleScroll);
  el.btnRestart.addEventListener('click', restartScroll);

  el.btnRecord.addEventListener('click', () => {
    if (state.recording) stopRecording(); else startRecording();
  });

  el.speedRange.addEventListener('input', () => {
    state.settings.speed = Number(el.speedRange.value);
    el.speedOut.textContent = state.settings.speed.toFixed(1) + 'x';
    saveSettings();
  });

  // 대본을 직접 끌면 일시정지(스크롤 충돌 방지)
  el.scriptScroll.addEventListener('touchstart', () => {
    if (state.scrolling) { pauseScroll(false); toast('일시정지 · 다시 시작을 누르세요.', 1400); }
  }, { passive: true });

  $('#btnOpenSettings').addEventListener('click', () => openSheet('settingsSheet'));
  el.btnOpenScripts.addEventListener('click', () => openSheet('scriptsSheet'));
  el.btnOpenScripts2.addEventListener('click', () => openSheet('scriptsSheet'));
  el.scriptName.addEventListener('click', () => openSheet('scriptsSheet'));

  $$('[data-close]').forEach(b => b.addEventListener('click', () => closeSheet(b.dataset.close)));
  $$('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s) closeSheet(s.id); }));

  // 설정
  $$('#segPos button').forEach(b => b.addEventListener('click', () => {
    state.settings.pos = b.dataset.pos; saveSettings(); applySettings();
  }));
  $$('#segCount button').forEach(b => b.addEventListener('click', () => {
    state.settings.countdown = Number(b.dataset.cd); saveSettings(); applySettings();
  }));
  $$('#segQuality button').forEach(b => b.addEventListener('click', () => {
    state.settings.quality = b.dataset.q; saveSettings(); applySettings();
    if (state.recording) toast('화질은 다음 녹화부터 적용돼요.');
  }));
  el.bgRange.addEventListener('input', () => {
    state.settings.bg = Number(el.bgRange.value); el.bgOut.textContent = state.settings.bg + '%';
    saveSettings(); applySettings();
  });
  el.fontRange.addEventListener('input', () => {
    state.settings.font = Number(el.fontRange.value); el.fontOut.textContent = state.settings.font + 'px';
    saveSettings(); applySettings();
  });
  el.lhRange.addEventListener('input', () => {
    state.settings.lineHeight = Number(el.lhRange.value);
    el.lhOut.textContent = state.settings.lineHeight.toFixed(1);
    saveSettings(); applySettings();
  });
  el.chkMirror.addEventListener('change', () => {
    state.settings.mirror = el.chkMirror.checked; saveSettings(); updateMirror();
  });
  el.chkWake.addEventListener('change', () => {
    state.settings.wake = el.chkWake.checked; saveSettings();
    if (state.settings.wake) requestWakeLock(); else releaseWakeLock();
  });

  // 대본
  el.btnNewScript.addEventListener('click', () => openEditor(null));
  el.btnSaveScript.addEventListener('click', saveEditor);
  el.btnDeleteScript.addEventListener('click', deleteScript);
  el.btnCancelEdit.addEventListener('click', showScriptList);
  el.btnPaste.addEventListener('click', pasteToBody);
  el.btnExportTxt.addEventListener('click', exportTxt);

  // 결과
  el.btnDownload.addEventListener('click', downloadVideo);
  el.btnShare.addEventListener('click', shareVideo);
  el.btnRetake.addEventListener('click', () => {
    closeSheet('resultSheet');
    if (!state.camStream) startCamera(state.facing);
  });

  window.addEventListener('resize', applySpacers);
  window.addEventListener('orientationchange', () => setTimeout(applySpacers, 300));

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && (state.recording || state.scrolling)) requestWakeLock();
  });

  window.addEventListener('pagehide', () => {
    try { if (state.recorder && state.recorder.state !== 'inactive') state.recorder.stop(); } catch (e) {}
  });

  // 키보드(데스크톱 확인용)
  window.addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); toggleScroll(); }
    else if (e.key === 'r' || e.key === 'R') { if (state.recording) stopRecording(); else startRecording(); }
  });
}

/* ---------------------------------------------------------------- 시작 */
function init() {
  loadStorage();
  bind();
  applySettings();
  renderScriptText();
  renderScriptList();

  // 페이지 로드 시 카메라 연결 시도 (권한이 없으면 안내 화면의 [카메라 켜기] 버튼으로도 가능)
  startCamera(state.facing, true);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', init);
})();
