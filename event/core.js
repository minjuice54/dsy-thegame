// =====================================================================
//  데블스플랜 행사 앱 — 공통 뼈대
//  진행자 화면 한 곳이 모든 판정을 맡고(state), 전자칠판·대표 화면은 그 state를 그린다.
// =====================================================================
'use strict';
const EV = {
  CLASSES: 7, SEATS: 4,
  GAME_MS: 10 * 60 * 1000,     // 게임당 10분 (신체 제외)
  REVEAL_MS: 5000,             // 정답 공개 화면
  ONLINE_MS: 10000             // 이 시간 안에 신호가 온 기기만 '접속 중'
};
// 행사 진행 순서 (2교시 3개 → 3교시 2개 → 4교시 1개)
// max: 게임 만점(환산 점수) · perQ: 선착순 게임에서 한 문제에 한 반이 받을 수 있는 최고 원점수
const GAME_LIST = [
  { id: 'flags', name: '만국기', short: '만국기', area: '인지영역', type: 'sum', max: 100 },
  { id: 'spot', name: '달라진 그림 찾기', short: '그림', area: '관찰영역', type: 'race', max: 100, perQ: 1, rel: true },
  { id: 'cube', name: '큐브 세기', short: '큐브', area: '수리영역', type: 'race', max: 100, perQ: 3, rel: true },
  { id: 'motion', name: '모션 게임 6종', short: '신체', area: '신체영역', type: 'sum', untimed: true, max: 200 },
  { id: 'word', name: '히든 워드', short: '워드', area: '언어영역', type: 'race', max: 100, perQ: 7, rel: true },   // rel: 1등 반 = 만점, 나머지는 비율
  { id: 'murdoku', name: '머토쿠', short: '머토쿠', area: '추리영역', type: 'race', max: 100, perQ: 3, rel: true, blind: true, ms: 20 * 60 * 1000 }
];
const MEDAL = ['🥇', '🥈', '🥉'];
const GAME = id => GAME_LIST.find(g => g.id === id);
const PLUGINS = {};                       // 게임별 코드가 여기에 자기를 등록한다

const $ = id => document.getElementById(id);
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k.startsWith('on')) e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); }
  for (const c of kids.flat()) if (c != null) e.append(c);
  return e;
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = s => String(s || '').normalize('NFC').replace(/\s+/g, '');
const repId = (c, n) => c + '-' + n;
const fmtTime = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const who = r => r ? `${r.cls}반 ${r.sid || ''} ${r.name || ''}`.replace(/\s+/g, ' ').trim() : '';

const CLS = () => Array.from({ length: EV.CLASSES }, (_, i) => i + 1);
// 등수 (동점은 공동 등수, 다음 등수는 건너뜀)
function ranksOf(values) {
  const out = {};
  for (const c of CLS()) { let better = 0; for (const d of CLS()) if (values[d] > values[c]) better++; out[c] = better + 1; }
  return out;
}
// 게임 하나의 환산 점수 (게임 만점 기준, 정수)
//  선착순: 받은 원점수 ÷ (진행한 문제 수 × 문제당 최고점) × 만점
//  만국기: 1등 반 = 만점, 나머지는 비율대로
//  신체: 6종 각각 1등 반 = 1로 놓고 평균 × 만점(200)
function gameScore(S, g) {
  const raw = (S.raw || {})[g.id] || {}, out = {};
  if (g.type === 'race' && !g.rel) {
    const qn = (S.qn || {})[g.id] || 0;
    for (const c of CLS()) out[c] = qn ? Math.round((raw[c] || 0) / (qn * g.perQ) * g.max) : 0;
  } else if (g.id === 'motion') {
    const M = S.motion || {}, keys = new Set(), acc = {};
    for (const c of CLS()) { acc[c] = 0; Object.keys(M[c] || {}).forEach(k => keys.add(k)); }
    keys.forEach(k => { const top = Math.max(0, ...CLS().map(c => (M[c] || {})[k] || 0)); if (top > 0) for (const c of CLS()) acc[c] += ((M[c] || {})[k] || 0) / top; });
    const best = Math.max(0, ...CLS().map(c => acc[c]));   // 신체영역 전체 1등 반 = 만점, 나머지는 비율
    for (const c of CLS()) out[c] = best ? Math.round(acc[c] / best * g.max) : 0;
  } else {
    const top = Math.max(0, ...CLS().map(c => raw[c] || 0));
    for (const c of CLS()) out[c] = top ? Math.round((raw[c] || 0) / top * g.max) : 0;
  }
  return out;
}
// 종합: 끝난 게임들의 환산 점수 합 − 감점 (skip: 이 게임은 빼고 계산 → 직전 순위)
function standings(S, skip) {
  const tot = {}, per = {};
  for (const c of CLS()) tot[c] = 0;
  for (const g of GAME_LIST) {
    if (!S.done || !S.done[g.id] || g.id === skip) continue;
    per[g.id] = gameScore(S, g);
    const ov = S.ovr && S.ovr[g.id]; if (ov) for (const c of CLS()) if (ov[c] != null && ov[c] !== '') per[g.id][c] = +ov[c];   // 진행자가 직접 고친 점수
    for (const c of CLS()) tot[c] += per[g.id][c];
  }
  for (const c of CLS()) tot[c] -= +(S.ded && S.ded[c] || 0);
  return { tot, per, rank: ranksOf(tot) };
}
const blindNow = S => { const g = GAME(S.game); return !!(g && g.blind && ['ready', 'play', 'over'].includes(S.phase)); };

// =====================================================================
//  연결: Firebase 주소가 있으면 Firebase(REST), 없으면 같은 컴퓨터의 탭끼리(시험용)
// =====================================================================
function makeTransport(dbUrl) {
  if (!dbUrl) {
    const ch = new BroadcastChannel('devilsplan-v1');
    const subs = { state: [], inbox: [] };
    ch.onmessage = e => { const d = e.data; if (d.t === 'state') subs.state.forEach(f => f(d.s)); if (d.t === 'msg') subs.inbox.forEach(f => f(d.m)); };
    return {
      kind: 'local', ok: () => true,
      publishState: s => ch.postMessage({ t: 'state', s: params.has('fbsim') ? fbStrip(JSON.parse(JSON.stringify(s))) : s }),   // ?fbsim: Firebase처럼 빈 목록을 지워서 시험
      onState: f => subs.state.push(f),
      send: m => ch.postMessage({ t: 'msg', m }),
      onInbox: f => subs.inbox.push(f),
      heartbeat: id => ch.postMessage({ t: 'msg', m: { k: 'hb', id } }),
      startHost: () => {}
    };
  }
  const base = dbUrl.replace(/\/+$/, '') + '/devilsplan';
  let healthy = false, inflight = false, pending = null;
  const put = (path, body) => fetch(base + path + '.json', { method: 'PUT', body: JSON.stringify(body) });
  return {
    kind: 'firebase', ok: () => healthy,
    publishState(s) {
      pending = s; if (inflight) return;
      const go = () => { const b = pending; pending = null; inflight = true;
        put('/state', b).then(r => { healthy = r.ok; }).catch(() => { healthy = false; })
          .finally(() => { inflight = false; if (pending) go(); }); };
      go();
    },
    onState(f) {
      const es = new EventSource(base + '/state.json');
      es.addEventListener('put', e => { healthy = true; const d = JSON.parse(e.data); if (d.path === '/' && d.data) f(d.data); });
      es.onerror = () => { healthy = false; };
    },
    send(m) { fetch(base + '/inbox.json', { method: 'POST', body: JSON.stringify(m) }).then(r => { healthy = r.ok; }).catch(() => { healthy = false; }); },
    onInbox(f) {
      const seen = new Set();
      const es = new EventSource(base + '/inbox.json');
      es.addEventListener('put', e => {
        healthy = true; const d = JSON.parse(e.data);
        if (d.path === '/') { if (d.data) Object.keys(d.data).forEach(k => seen.add(k)); return; }
        const k = d.path.slice(1); if (seen.has(k) || !d.data) return; seen.add(k); f(d.data);
      });
      es.onerror = () => { healthy = false; };
      const ps = new EventSource(base + '/presence.json');
      ps.addEventListener('put', e => { const d = JSON.parse(e.data); if (d.path !== '/') f({ k: 'hb', id: d.path.slice(1) }); });
    },
    heartbeat(id) { put('/presence/' + id, Date.now()).catch(() => {}); },
    startHost() { fetch(base + '/inbox.json', { method: 'DELETE' }).catch(() => {}); }
  };
}
// Firebase는 빈 배열·빈 객체·null을 저장하지 않는다 (받는 쪽에서 사라짐). 시험용 흉내
function fbStrip(v) {
  if (Array.isArray(v)) { const a = v.map(fbStrip); return a.every(x => x === undefined) ? undefined : a.map(x => x === undefined ? null : x); }
  if (v && typeof v === 'object') { const o = {}; for (const k in v) { const x = fbStrip(v[k]); if (x !== undefined) o[k] = x; } return Object.keys(o).length ? o : undefined; }
  return v === null ? undefined : v;
}
// 받은 state에서 빠진 목록을 채워 넣는다 (Firebase가 빈 목록을 지우기 때문)
function fixState(s) {
  for (const k of ['raw', 'done', 'ded', 'reps', 'boards', 'qn', 'mvp', 'joins', 'motion', 'bak', 'ovr']) s[k] = s[k] || {};
  s.log = Array.isArray(s.log) ? s.log.filter(Boolean) : (s.log ? Object.values(s.log) : []);
  for (const k of ['feed', 'online', 'doneOrder']) s[k] = Array.isArray(s[k]) ? s[k] : (s[k] ? Object.values(s[k]) : []);
  if (s.race) { const R = s.race; for (const k of ['wins', 'extra']) R[k] = Array.isArray(R[k]) ? R[k].filter(Boolean) : (R[k] ? Object.values(R[k]) : []); R.subs = R.subs || {}; }
  for (const id in s.reps) { const r = s.reps[id]; if (r) { r.used = r.used || 0; r.lock = r.lock || 0; } }
  return s;
}
const DB_KEY = 'devilsplan-db';
const params = new URLSearchParams(location.search);
const DEFAULT_DB = 'https://dsy-thegame-default-rtdb.asia-southeast1.firebasedatabase.app';   // 행사용 Firebase (주소 뒤에 ?local 을 붙이면 이 컴퓨터 탭끼리만 시험)
const dbUrl = params.has('local') ? '' : (params.get('db') ?? (() => { try { return localStorage.getItem(DB_KEY) || DEFAULT_DB; } catch (e) { return DEFAULT_DB; } })());
const T = makeTransport(dbUrl);
function connBadge(el) {
  const f = () => { const ok = T.ok(); el.textContent = T.kind === 'local' ? '탭 연결(시험용)' : (ok ? 'Firebase 연결됨' : 'Firebase 연결 중…'); el.className = 'badge ' + (ok ? 'ok' : 'bad'); };
  f(); setInterval(f, 1500);
}

// =====================================================================
//  진행자: state를 들고 판정한다
// =====================================================================
// 진행자 화면을 다른 컴퓨터(또는 저장이 지워진 브라우저)에서 열면 Firebase에 남은 점수를 불러온다
async function loadHostState() {
  let s = null; try { s = JSON.parse(localStorage.getItem('devilsplan-host-state') || 'null'); } catch (e) {}
  if (s && s.ver === 1) return { s, from: 'local' };
  let fresh = false; try { fresh = !!sessionStorage.getItem('dsy-fresh'); sessionStorage.removeItem('dsy-fresh'); } catch (e) {}
  if (!dbUrl || fresh) return { s: null };
  try {
    const r = await fetch(dbUrl.replace(/\/+$/, '') + '/devilsplan/state.json'); const d = await r.json();
    if (d && d.ver === 1) return { s: fixState(d), from: 'firebase' };
  } catch (e) {}
  return { s: null };
}
// 진행자 화면이 두 개 이상 열려 있으면 서로 덮어써 전자칠판이 깜빡인다 → 빨간 경고
const HOST_ID = Math.random().toString(36).slice(2, 10);
function dupBanner(show, text) {
  let b = document.getElementById('dupWarn');
  if (!b) { b = document.createElement('div'); b.id = 'dupWarn'; b.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;background:#b3001b;color:#fff;font:900 22px/1.4 sans-serif;padding:14px 20px;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,.6);display:none'; document.body.append(b); }
  if (text) b.textContent = text; b.style.display = show ? 'block' : 'none';
}
function runHost(loaded) {
  document.body.classList.add('role-host');
  let foreignAt = 0;
  try { T.onState(r => { if (r && r.hid && r.hid !== HOST_ID && (r.hostNow || 0) > now() - 15000) foreignAt = now(); }); } catch (e) {}
  setInterval(() => dupBanner(now() - foreignAt < 8000, '⚠ 다른 진행자 화면이 열려 있어요! 전자칠판이 깜빡이는 원인이에요. 지금 쓰는 이 창 하나만 남기고, 다른 컴퓨터·탭·휴대폰의 진행자 화면을 모두 닫아 주세요.'), 1000);
  const now = () => Date.now();
  const lastSeen = {};
  const SAVE = 'devilsplan-host-state';
  let S = loaded && loaded.s;                         // 진행자 화면을 새로고침해도 점수 유지 (없으면 Firebase에서)
  if (!S || S.ver !== 1) S = { ver: 1, v: 0, phase: 'lobby', game: null, run: 0, raw: {}, done: {}, ded: {}, reps: {}, boards: {}, race: null, feed: [] };
  S.paused = S.paused || false;
  S.qn = S.qn || {}; S.mvp = S.mvp || {}; S.doneOrder = S.doneOrder || []; S.rankStep = S.rankStep || 0;
  if (S.sound == null) S.sound = true;
  S.bak = S.bak || {}; S.ovr = S.ovr || {}; S.log = Array.isArray(S.log) ? S.log : (S.log ? Object.values(S.log) : []);
  if (loaded && loaded.from === 'firebase') setTimeout(() => { S.feed.unshift({ t: Date.now(), text: '이 컴퓨터에 저장된 점수가 없어서 Firebase에 있던 점수를 불러왔어요' }); publish(); }, 0);
  const online = id => now() - (lastSeen[id] || 0) < EV.ONLINE_MS;
  const repsOnline = () => Object.keys(S.reps).filter(id => online(id) && S.reps[id].run === S.run);
  const ctx = {                                         // 게임 코드가 쓰는 도구
    S, now, repsOnline,
    publish: () => publish(),
    award(cls, pts) { const g = S.game; S.raw[g] = S.raw[g] || {}; S.raw[g][cls] = (S.raw[g][cls] || 0) + pts; },
    mvp(r) { const g = S.game, k = r.cls + '-' + r.sid + '-' + r.name; S.mvp[g] = S.mvp[g] || {}; const m = S.mvp[g][k] = S.mvp[g][k] || { cls: r.cls, sid: r.sid, name: r.name, n: 0 }; m.n++; },
    question() { S.qn[S.game] = (S.qn[S.game] || 0) + 1; },
    feed(text) { S.feed.unshift({ t: now(), text }); S.feed = S.feed.slice(0, 30); }
  };
  function publish() {
    S.v++; S.hostNow = now(); S.appv = APPV; S.hid = HOST_ID;
    S.online = Object.keys(lastSeen).filter(online);
    T.publishState(S);
    try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {}
    renderHost();
  }

  // ---- 경기 흐름 ----
  function selectGame(id) {
    if (S.done[id]) S.bak[id] = { raw: S.raw[id] || {}, qn: S.qn[id] || 0, mvp: S.mvp[id] || {}, motion: id === 'motion' ? (S.motion || {}) : null, ovr: S.ovr[id] || null, at: now() };   // 다시 하기 전 점수 보관 → [되돌리기]
    if (S.ovr[id]) delete S.ovr[id];
    S.game = id; S.run++; S.phase = 'ready'; S.joins = {}; S.paused = false; S.race = null; S.gameEnd = 0; S.feed = [];
    S.raw[id] = {}; S.qn[id] = 0; S.mvp[id] = {};        // 다시 하면 그 게임 점수는 새로
    if (id === 'motion') S.motion = {};
    delete S.done[id]; S.doneOrder = S.doneOrder.filter(x => x !== id);
    for (const rid in S.reps) if (S.reps[rid].run !== S.run) { S.reps[rid].used = 0; S.reps[rid].lock = 0; }
    publish();
  }
  function startGame() {
    if (S.phase !== 'ready') return;
    const g = GAME(S.game), P = PLUGINS[S.game];
    S.phase = 'play'; S.gameStart = now(); S.gameEnd = g.untimed ? 0 : now() + (g.ms || EV.GAME_MS);
    if (P && P.host && P.host.start) P.host.start(ctx);
    publish();
  }
  function endGame() {
    if (S.phase !== 'play') return;
    const P = PLUGINS[S.game];
    if (P && P.host && P.host.end) P.host.end(ctx);
    S.phase = 'over'; S.done[S.game] = true; S.doneOrder.push(S.game); S.paused = false;
    logScores(S.game); publish();
  }
  function logScores(id) {                             // 게임이 끝날 때마다 점수를 기록해 둔다 (사진 찍어 두기용)
    const gg = GAME(id); if (!gg) return; const sc = gameScore(S, gg);
    S.log.push({ t: now(), g: id, s: CLS().map(c => sc[c]) }); S.log = S.log.slice(-30);
  }
  function restoreGame(id) {                           // 다시 하느라 지운 점수를 그대로 되살린다
    const b = S.bak[id]; if (!b) return;
    if (S.game === id && ['ready', 'play', 'over'].includes(S.phase)) { S.phase = 'lobby'; S.race = null; S.paused = false; S.gameEnd = 0; }
    S.raw[id] = b.raw || {}; S.qn[id] = b.qn || 0; S.mvp[id] = b.mvp || {}; if (b.motion) S.motion = b.motion; if (b.ovr) S.ovr[id] = b.ovr;
    S.done[id] = true; if (!S.doneOrder.includes(id)) S.doneOrder.push(id);
    delete S.bak[id];
    S.feed.unshift({ t: now(), text: GAME(id).name + ' 점수를 되돌렸어요' }); publish();
  }
  function pause() {
    if (S.phase !== 'play') return;
    if (!S.paused) { S.paused = true; S.pausedAt = now(); }
    else {
      const d = now() - S.pausedAt; S.paused = false;
      if (S.gameEnd) S.gameEnd += d;
      if (S.race) { S.race.stepEnd += d; if (S.race.revealUntil) S.race.revealUntil += d; if (S.race.countUntil) S.race.countUntil += d; }
      for (const id in S.reps) if (S.reps[id].lock) S.reps[id].lock += d;
    }
    publish();
  }

  // ---- 메시지 ----
  T.onInbox(m => {
    if (!m || !m.id) return;
    lastSeen[m.id] = now();
    if (m.k === 'hb') return;
    if (m.k === 'hello') { publish(); return; }
    if (m.k === 'ruleOk') { const r = S.reps[m.id]; if (r && r.run === S.run) { r.ruleOk = S.run; publish(); } return; }   // 대표가 게임 직전 규칙을 확인함
    if (m.k === 'seatReady') { S.seatOk = S.seatOk || {}; S.seatOk[m.id] = +m.cls || 0; publish(); return; }   // 1교시: 대표석 크롬북 준비 확인
    if (m.k === 'join') {                                  // 링크 하나로 입장: 학번(4자리 2반번호)으로 반을, 자리는 비어 있는 순서대로
      const sid = String(m.sid || '').trim(), name = String(m.name || '').trim().slice(0, 12);
      S.joins = S.joins || {};
      const fail = err => { S.joins[m.id] = { err, run: S.run, t: now() }; publish(); };
      if (!S.game || !['ready', 'play'].includes(S.phase)) return fail('진행자가 게임을 고르면 입장할 수 있어요');
      if (PLUGINS[S.game] && PLUGINS[S.game].noLogin) return fail('이번 게임은 크롬북을 쓰지 않아요');
      if (!/^2[1-9]\d\d$/.test(sid) || +sid[1] > EV.CLASSES) return fail('학번 4자리를 확인해 주세요 (예: 2301 = 3반 1번)');
      const cls = +sid[1];
      let seat = 0;
      for (let n = 1; n <= EV.SEATS && !seat; n++) { const r = S.reps[repId(cls, n)]; if (r && r.run === S.run && r.sid === sid) seat = n; }   // 다시 들어온 학생은 같은 자리
      for (let n = 1; n <= EV.SEATS && !seat; n++) { const id = repId(cls, n), r = S.reps[id]; if (!(r && r.run === S.run && online(id))) seat = n; }
      if (!seat) return fail(`${cls}반 대표 ${EV.SEATS}명이 이미 입장했어요`);
      const id = repId(cls, seat), r = S.reps[id] = S.reps[id] || {};
      Object.assign(r, { cls, sid, name, run: S.run, used: 0, lock: 0, ok: false });
      lastSeen[id] = now();
      S.joins[m.id] = { cls, seat, run: S.run, t: now() };
      publish(); return;
    }
    if (m.k === 'login') {
      const [cls] = m.id.split('-');
      const r = S.reps[m.id] = S.reps[m.id] || {};
      Object.assign(r, { cls: +cls, sid: String(m.sid || '').slice(0, 10), name: String(m.name || '').slice(0, 12), run: S.run, used: 0, lock: 0 });
      publish(); return;
    }
    const P = PLUGINS[S.game];
    if ((m.k === 'motion' || m.k === 'motionState') && PLUGINS.motion) { if (S.done.motion || S.game === 'motion') PLUGINS.motion.host.onMsg(ctx, m); return; }   // 모션 점수는 일시정지·게임 끝 뒤에 와도 받는다
    if (S.phase === 'play' && !S.paused && P && P.host && P.host.onMsg) P.host.onMsg(ctx, m);
  });

  // ---- 시계 ----
  // 진행자 시계: 탭이 뒤로 가거나 창을 내려도 느려지지 않도록 워커(백그라운드 작업)에서 박자를 받는다
  const every = (ms, f) => {
    try {
      const w = new Worker(URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms});`], { type: 'text/javascript' })));
      w.onmessage = f; return;
    } catch (e) {}
    setInterval(f, ms);
  };
  every(250, () => {
    if (S.phase !== 'play' || S.paused) return;
    const P = PLUGINS[S.game];
    if (P && P.host && P.host.tick) P.host.tick(ctx);
    if (S.race && S.race.over) endGame();
    else if (S.gameEnd && now() >= S.gameEnd && !(S.race && (S.race.revealUntil || S.race.hold))) endGame();   // 공개 중이거나 라운드 진행 중이면 끝까지
  });
  every(1000, publish);

  // ---- 화면 ----
  $('host').classList.remove('hide');
  connBadge($('hConn')); T.startHost();
  const gl = $('hGames');
  const ask = (msg, word) => { const a = prompt(msg + `\n\n계속하려면 "${word}"를 입력하세요.`); return a != null && a.replace(/\s/g, '') === word; };
  GAME_LIST.forEach((g, i) => gl.append(h('button', { 'data-g': g.id, onclick: () => {
    if (g.id === S.game && S.phase === 'ready') return;                       // 이미 안내 중인 게임
    if (S.phase === 'play' && !ask(`지금 "${GAME(S.game).name}" 게임이 진행 중이에요. 끝내지 않고 바꾸면 그 게임은 점수 없이 멈춰요.`, '바꾸기')) return;
    if (S.done[g.id] && !ask(`"${g.name}"은(는) 이미 끝나서 점수가 확정된 게임이에요. 다시 하면 이 게임 점수가 0부터 다시 시작해요. (지운 점수는 [관리]의 되돌리기로 살릴 수 있어요)`, '다시')) return;
    selectGame(g.id); } },
    h('small', {}, (i + 1) + '. ' + g.area), h('b', {}, g.name), h('span', { class: 'lk' }, '✓ 끝남 · 점수 확정'))));
  $('hStart').onclick = startGame;
  $('hPause').onclick = pause;
  $('hEnd').onclick = () => { if (confirm('이 게임을 지금 끝낼까요?')) endGame(); };
  $('hSkip').onclick = () => { const P = PLUGINS[S.game]; if (S.phase === 'play' && P && P.host && P.host.skip) { P.host.skip(ctx); publish(); } };
  $('hLobby').onclick = () => { S.phase = 'lobby'; publish(); };
  const guideUI = typeof guideHost === 'function' ? guideHost(S, () => publish(), now, online) : null;
  $('hRankMid').onclick = () => { S.phase = 'rank'; S.rankKind = 'mid'; S.rankStep = 0; publish(); };
  $('hRankFinal').onclick = () => { S.phase = 'rank'; S.rankKind = 'final'; S.rankStep = 0; publish(); };
  $('hRankNext').onclick = () => { if (S.phase === 'rank' && S.rankStep < EV.CLASSES) { S.rankStep++; publish(); } };
  $('hRankAll').onclick = () => { if (S.phase === 'rank') { S.rankStep = EV.CLASSES; publish(); } };
  $('hSound').checked = S.sound; $('hSound').onchange = () => { S.sound = $('hSound').checked; publish(); };
  $('hReset').onclick = () => {
    if (!ask('모든 반의 점수와 기록을 지워요. 행사 전 리허설이 끝난 뒤에만 쓰세요. 행사 중에는 절대 누르지 마세요!', '초기화')) return;
    try { localStorage.setItem('devilsplan-host-backup-' + Date.now(), JSON.stringify(S)); localStorage.removeItem(SAVE); sessionStorage.setItem('dsy-fresh', '1'); } catch (e) {}
    location.reload(); };

  addEventListener('beforeunload', e => { if (S.phase === 'play' || Object.keys(S.done).length) { e.preventDefault(); e.returnValue = ''; } });   // 실수로 창을 닫지 않게
  function renderHost() {
    const g = GAME(S.game), st = standings(S);
    if (guideUI) guideUI();
    $('hPhase').textContent = { guide: '1교시 게임 설명 중', lobby: '대기 화면', ready: '게임 안내 · 대표 입장 중', play: S.paused ? '일시정지' : '게임 중', over: '게임 끝 · 점수 확정 화면', rank: (S.rankKind === 'final' ? '최종' : '중간') + ` 순위 발표 중 (${S.rankStep}/${EV.CLASSES} 공개)` }[S.phase];
    $('hRankNext').disabled = !(S.phase === 'rank' && S.rankStep < EV.CLASSES); $('hRankAll').disabled = $('hRankNext').disabled;
    $('hRankNext').textContent = S.phase === 'rank' && S.rankStep < EV.CLASSES ? `다음 공개 ▶ (${EV.CLASSES - S.rankStep}등)` : '다음 공개 ▶';
    $('hGame').textContent = g ? g.area + ' · ' + g.name : '게임을 고르세요';
    $('hTimer').textContent = S.phase === 'play' && S.gameEnd ? fmtTime((S.paused ? S.gameEnd - S.pausedAt : S.gameEnd - now())) : (S.phase === 'play' ? '시간 제한 없음' : '');
    $('hStart').disabled = S.phase !== 'ready';
    { const inR = Object.values(S.reps).filter(r => r.run === S.run), okR = inR.filter(r => r.ruleOk === S.run); const el = $('hRuleOk');
      if (el) { el.classList.toggle('hide', S.phase !== 'ready' || !g || !!(PLUGINS[S.game] && PLUGINS[S.game].noLogin)); el.textContent = S.phase === 'ready' ? `대표 입장 ${inR.length}명 · 규칙 확인 ${okR.length}명` : ''; } }
    $('hStart').textContent = g && g.untimed ? '게임 시작' : `게임 시작 (${Math.round(((g && g.ms) || EV.GAME_MS) / 60000)}분)`;
    $('hPause').disabled = S.phase !== 'play'; $('hPause').textContent = S.paused ? '다시 시작' : '일시정지';
    $('hEnd').disabled = S.phase !== 'play';
    $('hRankMid').disabled = $('hRankFinal').disabled = $('hLobby').disabled = S.phase === 'play';   // 게임 중에 실수로 화면을 바꾸지 않게
    if ($('gStart')) $('gStart').disabled = S.phase === 'play';
    const P = PLUGINS[S.game];
    $('hSkip').disabled = !(S.phase === 'play' && P && P.host && P.host.skip);
    gl.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.g === S.game); b.classList.toggle('done', !!S.done[b.dataset.g]); });
    // 지금 문제 (게임별)
    const q = $('hNow'); q.innerHTML = '';
    if (P && P.hostView) P.hostView(q, S, ctx);
    // 접속 현황
    const grid = $('hGrid'); grid.innerHTML = '';
    grid.append(h('div', { class: 'gh' }, '반'), h('div', { class: 'gh' }, '전자칠판'), ...[1, 2, 3, 4].map(n => h('div', { class: 'gh' }, n + '번 자리')));
    for (let c = 1; c <= EV.CLASSES; c++) {
      grid.append(h('div', { class: 'gh' }, c + '반'));
      const bid = 'board-' + c; grid.append(h('div', { class: 'gc ' + (online(bid) ? 'on' : '') }, online(bid) ? '접속' : '미접속'));
      for (let n = 1; n <= EV.SEATS; n++) {
        const id = repId(c, n), r = S.reps[id], on = online(id), cur = r && r.run === S.run;
        let txt = on ? (cur ? (r.sid + ' ' + r.name) : '입장 대기') : '미접속', cl = on ? (cur ? 'on' : 'wait') : '';
        if (on && cur && S.phase === 'play' && S.race) { if (r.ok) { txt += ' · 정답'; cl = 'on'; } else if (r.lock > now()) { txt += ` · ${Math.ceil((r.lock - now()) / 1000)}초`; cl = 'lock'; } else if (P && P.maxTries && r.used >= P.maxTries(S)) { txt += ' · 기회 끝'; cl = 'done'; } }
        grid.append(h('div', { class: 'gc ' + cl }, txt));
      }
    }
    // 되돌리기 · 점수 기록
    const bk = $('hBak'); if (bk) { bk.innerHTML = '';
      for (const id in S.bak) { const gg = GAME(id); if (gg) bk.append(h('button', { class: 'gold', onclick: () => { if (ask(`"${gg.name}" 게임을 다시 하느라 지운 점수(${new Date(S.bak[id].at).toLocaleTimeString('ko-KR', { hour12: false })})로 되돌려요. 지금 진행 중인 이 게임 결과는 버려져요.`, '되돌리기')) restoreGame(id); } }, `↩ ${gg.name} 점수 되돌리기`)); }
      if (!bk.children.length) bk.append(h('span', { class: 'mute' }, '되돌릴 점수 없음 (끝난 게임을 다시 하면 여기에 되돌리기 버튼이 생겨요)')); }
    const lg = $('hLog'); if (lg) lg.innerHTML = S.log.slice().reverse().map(e => { const gg = GAME(e.g); return `<div><b>${new Date(e.t).toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit' })} ${gg ? esc(gg.name) : ''}</b>  ${(e.s || []).map((v, k) => (k + 1) + '반 ' + v).join(' · ')}</div>`; }).join('') || '<div class="mute">게임이 끝날 때마다 반별 점수가 여기에 남아요. 쉬는 시간마다 휴대폰으로 사진을 찍어 두세요.</div>';
    // 점수 (감점 칸을 입력하는 중에는 다시 그리지 않는다)
    const sc = $('hScore');
    if (sc.contains(document.activeElement)) return;
    sc.innerHTML = '';
    const head = h('tr', {}, h('th', {}, '반'), ...GAME_LIST.map(gg => h('th', {}, gg.name, h('small', {}, ` /${gg.max}`))), h('th', {}, '감점'), h('th', {}, '합계'), h('th', {}, '순위'));
    sc.append(head);
    for (let c = 1; c <= EV.CLASSES; c++) {
      const row = h('tr', {}, h('td', {}, c + '반'));
      for (const gg of GAME_LIST) {
        const raw = (S.raw[gg.id] || {})[c];
        const live = gg.id === S.game && S.phase === 'play' ? gameScore(S, gg)[c] : null;
        const pr = st.per[gg.id] ? st.per[gg.id][c] : live;
        const ov = S.ovr[gg.id] && S.ovr[gg.id][c] != null && S.ovr[gg.id][c] !== '';
        const td = h('td', { class: (gg.id === S.game ? 'cur' : '') + (ov ? ' ovr' : ''), title: S.done[gg.id] ? '두 번 눌러 환산 점수 직접 고치기' : '' }, raw == null ? '-' : String(Math.round(raw * 10) / 10), pr != null ? h('small', {}, ` → ${pr}점${ov ? ' ✎' : ''}`) : '');
        if (S.done[gg.id]) td.ondblclick = () => {
          const v = prompt(`${c}반 ${gg.name} 환산 점수를 직접 넣어요 (0~${gg.max}).\n비워 두고 확인하면 원래 계산한 점수로 돌아가요.`, ov ? String(S.ovr[gg.id][c]) : '');
          if (v == null) return; S.ovr[gg.id] = S.ovr[gg.id] || {};
          if (v.trim() === '') delete S.ovr[gg.id][c]; else S.ovr[gg.id][c] = Math.max(0, Math.min(gg.max, Math.round(+v) || 0));
          S.feed.unshift({ t: now(), text: `${c}반 ${gg.name} 점수를 직접 ${v.trim() === '' ? '원래대로 돌림' : '고침 → ' + S.ovr[gg.id][c] + '점'}` }); publish(); };
        row.append(td);
      }
      const inp = h('input', { type: 'number', min: '0', step: '1', value: String(S.ded[c] || 0), class: 'ded' });
      inp.onchange = () => { S.ded[c] = Math.max(0, +inp.value || 0); publish(); };
      row.append(h('td', {}, inp), h('td', { class: 'tot' }, String(st.tot[c])), h('td', {}, st.rank[c] + '등'));
      sc.append(row);
    }
    $('hFeed').innerHTML = S.feed.map(f => `<div>${new Date(f.t).toLocaleTimeString('ko-KR', { hour12: false })}  ${esc(f.text)}</div>`).join('') || '<div class="mute">아직 없어요</div>';
  }
  publish();
}

// =====================================================================
//  전자칠판·대표 공통: 진행자 state 받기
// =====================================================================
let S = null, offset = 0;
const hostNow = () => Date.now() - offset;
// 배포 버전: 진행자 화면이 더 새 버전이면 전자칠판·대표 크롬북이 한 번 스스로 새로고침해 같은 앱으로 맞춘다
const APPV = (() => { try { return new URL(document.currentScript.src).searchParams.get('v') || ''; } catch (e) { return ''; } })();
function checkVersion(s) {
  if (!APPV || !s.appv || s.appv <= APPV) return;
  const k = 'dsy-reload-' + s.appv; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { return; }
  location.reload();
}
const seenHosts = {};
const watchHosts = () => setInterval(() => { const t = Date.now(), n = Object.values(seenHosts).filter(x => t - x < 8000).length; if (document.body) dupBanner(n > 1, '⚠ 진행자 화면이 두 개 이상 열려 있어요. 선생님께 알려 주세요!'); }, 1000);
function onState(f) { if (!watchHosts.on) { watchHosts.on = 1; watchHosts(); } T.onState(s => { if (!s) return; checkVersion(s); if (s.hid) seenHosts[s.hid] = Date.now(); if (S && s.v < S.v && s.hostNow <= S.hostNow) return; offset = Date.now() - s.hostNow; S = fixState(s); f(); }); }

// ---------- 효과음 (전자칠판, 소리 파일 없이 직접 합성) ----------
const SFX = (() => {
  let ac = null, master = null;
  const ensure = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination); } return ac; };
  const on = () => !!(ac && ac.state === 'running' && (!S || S.sound !== false));
  function tone(f, t0, dur, type = 'triangle', vol = .5, f2) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .05);
  }
  function noise(t0, dur, vol = .3, hp = 800) {
    const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0);
  }
  const at = () => ac.currentTime + .02;
  return {
    unlock() { const a = ensure(); if (a && a.state !== 'running') a.resume(); return a; },
    running: () => !!(ac && ac.state === 'running'),
    win(place) { if (!on()) return; const t = at(), base = [1046.5, 880, 784][place - 1] || 784;   // 1등일수록 높은 음
      [1, 1.26, 1.5, 2].forEach((m, i) => tone(base * m / 2, t + i * .07, .35, 'triangle', .45)); if (place === 1) tone(base * 2, t + .3, .6, 'sine', .3); },
    extra() { if (!on()) return; const t = at(); tone(1318, t, .15, 'sine', .25); tone(1760, t + .08, .2, 'sine', .2); },
    none() { if (!on()) return; const t = at(); tone(220, t, .35, 'sawtooth', .18, 160); tone(165, t + .3, .45, 'sawtooth', .18, 110); },
    tick() { if (!on()) return; tone(1500, at(), .05, 'square', .08); },
    blip(k = 0) { if (!on()) return; const t = at(), f = 523 * Math.pow(2, k / 12 * 2); tone(f, t, .16, 'triangle', .45); tone(f * 1.5, t + .08, .22, 'sine', .35); },   // 또롱 (k가 클수록 높은 음)
    whoosh() { if (!on()) return; const t = at(); noise(t, .5, .25, 1500); tone(300, t, .5, 'sine', .25, 900); },
    hit() { if (!on()) return; const t = at(); tone(110, t, .5, 'sine', .7, 50); noise(t, .25, .35, 2000); },
    roll(sec = 1.5) { if (!on()) return; const t = at(); for (let x = 0; x < sec; x += .045) noise(t + x, .05, .08 + .2 * x / sec, 1200); setTimeout(() => this.hit(), sec * 1000); },
    fanfare() { if (!on()) return; const t = at(); [[523, 0], [659, .12], [784, .24], [1046, .4]].forEach(([f, d]) => { tone(f, t + d, .5, 'triangle', .4); tone(f / 2, t + d, .5, 'sawtooth', .08); }); tone(1046, t + .7, 1.2, 'triangle', .4); tone(1318, t + .7, 1.2, 'sine', .25); }
  };
})();
function confetti(n = 120) {
  const box = h('div', { class: 'confetti' }); const cols = ['#f3d27f', '#fff3d0', '#c9a24a', '#ffffff', '#e8b04a'];
  for (let i = 0; i < n; i++) box.append(h('i', { style: `left:${Math.random() * 100}vw;background:${cols[i % cols.length]};animation-duration:${2.5 + Math.random() * 2.5}s;animation-delay:${Math.random() * 1.2}s` }));
  document.body.append(box); setTimeout(() => box.remove(), 6500);
}
const order7 = vals => CLS().sort((a, b) => vals[b] - vals[a] || a - b);
function mvpOf(S, gid) {                                 // 게임별 개인 MVP (가장 많이 맞힌 학생, 동점이면 모두)
  const L = Object.values((S.mvp || {})[gid] || {}); if (!L.length) return [];
  const top = Math.max(...L.map(m => m.n)); return L.filter(m => m.n === top);
}
function mvpLine(S, gids) {
  const box = h('div', { class: 'mvpLine' });
  for (const gid of gids) { const g = GAME(gid), M = mvpOf(S, gid); if (!g || g.type !== 'race' || !M.length) continue;
    const names = M.slice(0, 3).map(m => `${m.cls}반 ${m.name}`).join(', ') + (M.length > 3 ? ` 외 ${M.length - 3}명` : '');
    box.append(h('span', {}, `🏅 ${g.short} MVP · `, h('b', {}, names), ` ${M[0].n}문제`)); }
  return box.childNodes.length ? box : null;
}

// 순위 발표: 진행자가 [다음 공개]를 누를 때마다 7등부터 한 반씩
function rankScreen(el, st0) {
  const st = standings(S), order = order7(st.tot), step = S.rankStep || 0;
  const doneN = GAME_LIST.filter(g => S.done[g.id]).length;
  const prevStep = st0.step ?? -1; st0.step = step;
  el.innerHTML = ''; el.classList.add('rankStage');
  el.append(h('div', { class: 'crown' }, '♛'), h('div', { class: 'rankTitle' }, S.rankKind === 'final' ? '최종 순위' : '중간 순위', h('small', {}, `DSY : THE GAME · ${doneN}개 게임 결과`)));
  const list = h('div', { class: 'rankList' });
  order.forEach((c, i) => {
    const shown = i >= EV.CLASSES - step, fresh = shown && (prevStep < 0 || i < EV.CLASSES - prevStep);
    if (!shown) { list.append(h('div', { class: 'rankRow hid' }, h('span', { class: 'rk' }, '?'), h('span', { class: 'cl' }, '???'), h('span', {}), h('span', { class: 'pt' }, ''))); return; }
    const parts = GAME_LIST.filter(g => st.per[g.id]).map(g => `${g.short} ${st.per[g.id][c]}`).join(' · ');
    const cl = 'rankRow r' + st.rank[c] + (fresh ? (i <= 2 && prevStep >= 0 ? ' drum' : '') : ' stay');
    list.append(h('div', { class: cl }, h('span', { class: 'rk' }, st.rank[c] + '등'), h('span', { class: 'cl' }, c + '반'), h('span', { class: 'gp' }, parts), h('span', { class: 'pt' }, st.tot[c] + '점')));
  });
  el.append(list);
  // 개인 MVP 표시는 하지 않기로 함 (12/28)
  if (prevStep >= 0 && step > prevStep) {                // 새로 공개된 반: 3·2·1등은 드럼롤 뒤에
    const pos = EV.CLASSES - step;
    if (pos <= 2) { SFX.roll(1.5); if (pos === 0) setTimeout(() => { SFX.fanfare(); confetti(); }, 1600); } else SFX.blip(EV.CLASSES - 1 - pos);
  }
}
// 게임 끝: ① 이번 게임 등수와 환산 점수 → (8초 뒤) ② 종합 순위와 변화(▲▼)
const CONFIRM_STAGE_MS = 8000;
function countUp(el, from, delay, dur = 700) {
  el.querySelectorAll('[data-n]').forEach((e, i) => { const n = +e.dataset.n, f0 = +(e.dataset.f || 0), t0 = performance.now() + (e.dataset.d ? +e.dataset.d : delay + i * 250);
    const f = t => { if (!e.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / dur)); e.textContent = Math.round(f0 + (n - f0) * p); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}
function confirmScreen(el, cls) {
  const g = GAME(S.game), cv = gameScore(S, g), raw = S.raw[g.id] || {}, gr = ranksOf(cv);
  const now = standings(S), prev = standings(S, g.id), first = !Object.keys(prev.per).length;
  const key = S.run;
  // ① 이번 게임
  el.innerHTML = '';
  const box1 = h('div', { class: 'confirm' }, h('div', { class: 'ct' }, `${g.name} 결과`),
    h('div', { class: 'cs' }, g.type === 'race' && !g.rel ? `${(S.qn || {})[g.id] || 0}문제 진행 · ${g.max}점 만점으로 환산` : `1등 반 = ${g.max}점, 나머지는 비율대로`));
  const motion = g.id === 'motion';
  const t1 = h('div', { class: 'cfTab g1' }, h('div', { class: 'row hdr' }, ...['이번 게임', '반', motion ? '' : '원점수', '', '점수'].map(t => h('div', { class: 'hd' }, t))));
  const STEP1 = 450;                                   // 한 줄씩 또롱또롱 (7등부터 아래에서 위로)
  order7(cv).forEach((c, i) => { const d = `animation-delay:${(300 + (EV.CLASSES - 1 - i) * STEP1) / 1000}s`;
    t1.append(h('div', { class: 'row pop' + (c === cls ? ' me' : '') + (gr[c] === 1 ? ' top' : ''), style: d },
      h('div', { class: 'rk' }, (gr[c] === 1 ? '♛ ' : '') + gr[c] + '등'), h('div', { class: 'cl' }, c + '반'),
      h('div', { class: 'raw' }, motion ? '' : String(Math.round((raw[c] || 0) * 10) / 10)), h('div', { class: 'ar' }, motion ? '' : '→'),
      h('div', { class: 'cv', style: d, 'data-n': cv[c], 'data-d': 450 + (EV.CLASSES - 1 - i) * STEP1 }, '0'))); });
  box1.append(t1);
  if (!g.blind) box1.append(h('div', { class: 'cs next' }, '잠시 뒤 종합 순위가 나와요…'));
  else box1.append(h('div', { class: 'cs next', style: 'color:var(--gold)' }, '🔒 종합 순위는 최종 발표 때 공개해요!'));
  el.append(box1);
  countUp(t1, 0, 0);
  for (let k = 0; k < EV.CLASSES; k++) setTimeout(() => k === EV.CLASSES - 1 ? SFX.fanfare() : SFX.blip(k), 300 + k * STEP1);
  if (g.blind) return;
  // ② 종합 순위: 지난 순위로 서 있다가 → 이번 점수가 더해지고 → 새 순위로 자리를 바꾼다
  setTimeout(() => {
    if (!el.isConnected || !S || S.phase !== 'over' || S.run !== key) return;
    el.innerHTML = '';
    const box2 = h('div', { class: 'confirm' }, h('div', { class: 'ct' }, '종합 순위'), h('div', { class: 'cs' }, `${GAME_LIST.filter(x => S.done[x.id]).length}개 게임 합계`));
    const t2 = h('div', { class: 'cfTab g2' }, h('div', { class: 'row hdr' }, ...['순위', '반', `+ ${g.short}`, '종합', first ? '' : '변화'].map(t => h('div', { class: 'hd' }, t))));
    const swap = h('div', { class: 'swap' }); t2.append(swap);
    const STEP = 7.2, po = order7(prev.tot), no = order7(now.tot), R = {};
    swap.style.height = (EV.CLASSES * STEP) + 'vh';
    const rkTxt = (r) => (r === 1 ? '♛ ' : '') + r + '등';
    po.forEach((c, i) => {
      const r = h('div', { class: 'row pop' + (c === cls ? ' me' : '') + (prev.rank[c] === 1 && !first ? ' top' : ''), style: `top:${i * STEP}vh;animation-delay:${(200 + (EV.CLASSES - 1 - i) * 250) / 1000}s` },
        h('div', { class: 'rk' }, first ? '' : rkTxt(prev.rank[c])), h('div', { class: 'cl' }, c + '반'),
        h('div', { class: 'plus' }, '+' + cv[c]), h('div', { class: 'tt' }, String(prev.tot[c])), h('div', { class: 'mv' }));
      R[c] = r; swap.append(r);
    });
    box2.append(t2); el.append(box2);
    const T1 = 200 + EV.CLASSES * 250 + 300;
    // 이번 점수 더하기 (아래 줄부터)
    po.slice().reverse().forEach((c, k) => setTimeout(() => {
      if (!R[c].isConnected) return;
      R[c].querySelector('.plus').classList.add('on'); SFX.blip(k);
      const e = R[c].querySelector('.tt'), f0 = prev.tot[c], n = now.tot[c], t0 = performance.now();
      const f = t => { if (!e.isConnected) return; const p = Math.min(1, (t - t0) / 500); e.textContent = Math.round(f0 + (n - f0) * p); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
    }, T1 + k * 250));
    // 새 순위로 자리 바꾸기
    const T2 = T1 + EV.CLASSES * 250 + 500;
    setTimeout(() => {
      if (!swap.isConnected) return;
      SFX.whoosh();
      no.forEach((c, i) => { const r = R[c], dr = prev.rank[c] - now.rank[c];
        r.style.top = (i * STEP) + 'vh';
        r.querySelector('.rk').textContent = rkTxt(now.rank[c]);
        r.classList.toggle('top', now.rank[c] === 1);
        if (!first) { const m = r.querySelector('.mv'); m.textContent = dr > 0 ? '▲' + dr : dr < 0 ? '▼' + -dr : '–'; m.className = 'mv ' + (dr > 0 ? 'up' : dr < 0 ? 'down' : 'same');
          r.classList.toggle('rise', dr > 0); r.classList.toggle('fall', dr < 0); } });
    }, T2);
    // 1등이 바뀌면: 새 1등 줄만 금빛으로 한 번 반짝 + 딩 (도장·꽃가루는 최종 발표에만)
    setTimeout(() => {
      if (!swap.isConnected) return;
      if (!first && no[0] !== po[0] && now.rank[no[0]] === 1) { R[no[0]].classList.add('flash'); SFX.win(1); }
      else SFX.hit();
    }, T2 + 1000);
  }, CONFIRM_STAGE_MS);
}
// 이번 게임 실시간 막대 (원점수)
function liveBars(el, myCls, mem) {
  const g = GAME(S.game); if (!g) { el.innerHTML = ''; return; }
  const raw = S.raw[g.id] || {}, vals = {}; for (const c of CLS()) vals[c] = Math.round((raw[c] || 0) * 10) / 10;
  const top = Math.max(1, ...Object.values(vals)), order = order7(vals);
  if (mem.g !== g.id + S.run) { el.innerHTML = ''; mem.g = g.id + S.run; mem.rows = {}; mem.v = {};
    el.append(h('h3', {}, '이번 게임 점수'), mem.box = h('div', { class: 'bars' }), mem.info = h('div', { class: 'qinfo' }));
    for (const c of CLS()) { const r = h('div', { class: 'bar' + (c === myCls ? ' me' : '') }, h('span', {}, c + '반'), h('div', { class: 'tr' }, h('div', { class: 'fl', style: 'width:0' })), h('b', {}, '0')); mem.rows[c] = r; mem.box.append(r); mem.v[c] = 0; } }
  if (!el.contains(mem.box)) { el.innerHTML = ''; el.append(h('h3', {}, '이번 게임 점수'), mem.box, mem.info); }
  while (el.lastChild && el.lastChild !== mem.info) el.lastChild.remove();       // 지난번에 붙은 '우리 반 대표' 등 정리
  order.forEach((c, i) => { const r = mem.rows[c];
    r.style.order = i; r.classList.toggle('lead', i === 0 && vals[c] > 0);
    r.querySelector('.fl').style.width = (vals[c] / top * 100) + '%'; r.querySelector('b').textContent = vals[c];
    if (vals[c] > mem.v[c]) { const p = h('div', { class: 'plus' }, '+' + Math.round((vals[c] - mem.v[c]) * 10) / 10); r.append(p); setTimeout(() => p.remove(), 1700); }
    mem.v[c] = vals[c]; });
  mem.box.style.display = 'flex'; mem.box.style.flexDirection = 'column';
  mem.info.textContent = g.type === 'race' ? (g.perQ === 3 ? '문제마다 🥇+3 · 🥈+2 · 🥉+1' : g.id === 'word' ? '1등만 점수 · 힌트가 적을수록 높은 점수 (7→1)' : '문제마다 1등만 +1') + (g.rel ? ` · 게임이 끝나면 1등 반 = ${g.max}점으로 환산돼요` : ` · 게임이 끝나면 ${g.max}점 만점으로 환산돼요`) : '게임이 끝나면 1등 반 기준으로 환산돼요';
}
// 아래 종합 띠
function totalFoot(el, myCls) {
  if (!S || S.phase === 'lobby' || S.phase === 'rank' || S.phase === 'over' || S.phase === 'guide') { el.innerHTML = ''; return; }   // 점수 확정 화면에서는 종합을 미리 보여 주지 않는다
  if (blindNow(S)) { el.innerHTML = '<span class="lab">종합</span><span class="lock">🔒 마지막 게임! 종합 순위는 최종 발표 때 공개돼요</span>'; return; }
  const st = standings(S); if (!Object.keys(st.per).length) { el.innerHTML = '<span class="lab">종합</span><span class="lock" style="color:var(--mute)">첫 게임이 끝나면 종합 순위가 나와요</span>'; return; }
  el.innerHTML = ''; el.append(h('span', { class: 'lab' }, '종합'));
  order7(st.tot).forEach(c => el.append(h('span', { class: 'chip' + (st.rank[c] === 1 ? ' first' : '') + (c === myCls ? ' me' : '') }, h('i', {}, (st.rank[c] === 1 ? '♛ ' : '') + st.rank[c] + '등'), c + '반', h('b', {}, st.tot[c]))));
}
// 맞히는 순간 알림 + 효과음
function raceToasts(mem) {
  const R = S.race; if (!(S.phase === 'play' && R && R.wins)) return;
  const key = S.run + ':' + R.idx;
  if (mem.key !== key) { mem.key = key; mem.n = R.wins.length; mem.x = R.extra.length; mem.rv = !!R.revealUntil; return; }
  const box = $('toasts');
  while (mem.n < R.wins.length) { const w = R.wins[mem.n++], multi = (R.places || 1) > 1;
    if (!(R.partial && w.place === 1)) { box.append(Object.assign(h('div', { class: 'toast' }, `${multi ? MEDAL[w.place - 1] : '🎉'} ${w.cls}반 ${w.sid} ${w.name}`, h('span', {}, '+' + w.pts)), {})); }
    SFX.win(w.place); }
  while (mem.x < R.extra.length) { const x = R.extra[mem.x++]; box.append(h('div', { class: 'toast extra' }, `✔ ${x.cls}반 ${x.name} 정답! (우리 반 이미 점수)`)); SFX.extra(); }
  if (!mem.rv && R.revealUntil && !R.wins.length) SFX.none();
  mem.rv = !!R.revealUntil;
  if (R.revealUntil) { box.innerHTML = ''; return; }        // 정답 공개 카드가 뜨면 알림은 치운다
  [...box.children].forEach(t => { if (!t.dataset.t) { t.dataset.t = 1; setTimeout(() => t.remove(), 4200); } });
  while (box.children.length > 5) box.firstChild.remove();
}
function countdownOverlay(mem) {                       // 다음 문제 3·2·1
  let ov = $('countdown');
  if (!ov) { ov = h('div', { id: 'countdown', class: 'hide' }, h('div', { class: 'cdLab' }, '다음 문제'), h('div', { class: 'cdNum' })); document.body.append(ov); }
  const R = S && S.race, left = R && S.phase === 'play' && !S.paused ? (R.countUntil || 0) - hostNow() : 0;
  if (left <= 0) { ov.classList.add('hide'); if (mem) mem.n = 0; return; }
  const P = PLUGINS[S.game];
  if (P && P.intro) {                                     // 게임별 소개 화면 (머토쿠 사건 브리핑)
    ov.classList.remove('hide'); ov.classList.add('introMode');
    if (!ov.querySelector('.brief') || ov.dataset.k !== 'md' + R.idx) { ov.innerHTML = ''; ov.dataset.k = ''; }
    P.intro(ov, R, left); if (mem && mem.k !== R.idx) { mem.k = R.idx; SFX.whoosh(); } return;
  }
  if (ov.classList.contains('introMode') || !ov.querySelector('.cdNum')) { ov.classList.remove('introMode'); ov.innerHTML = ''; ov.dataset.k = ''; ov.append(h('div', { class: 'cdLab' }), h('div', { class: 'cdNum' })); }
  const n = Math.ceil(left / 1000); ov.classList.remove('hide');
  const num = ov.querySelector('.cdNum');
  if (num.textContent !== String(n)) { num.textContent = n; num.classList.remove('go'); void num.offsetWidth; num.classList.add('go'); if (mem) SFX.blip(4 - n); }
  ov.querySelector('.cdLab').textContent = `다음 문제 · ${R.idx + 1}번`;
}
function solvedOverlay(myCls, myId) {                  // 정답 공개
  const ov = $('reveal'), R = S.race;
  if (!(S.phase === 'play' && R && R.revealUntil)) { ov.classList.add('hide'); return; }
  ov.classList.remove('hide');
  const W = R.wins || (R.solved ? [R.solved] : []), multi = (R.places || 1) > 1, r = W[0];
  $('rvStamp').textContent = r ? '정답!' : '공개'; $('rvStamp').className = 'stamp' + (r ? '' : ' none');
  $('rvAns').textContent = R.answer || '';
  const P = PLUGINS[S.game];
  ov.classList.toggle('banner', !!(P && P.banner));           // 위쪽 띠로: 정답 그림·배치가 가려지지 않게
  if (!r) $('rvBy').innerHTML = '아무도 맞히지 못했어요';
  else if (R.partial) $('rvBy').innerHTML = `아무도 다 찾지 못했어요 · <b>${esc(who(r))}</b> ${R.partial}개로 1등! <span>(+${r.pts}점)</span>`;
  else if (!multi) $('rvBy').innerHTML = `🎉 <b>${esc(who(r))}</b> 1등! <span>(+${r.pts}점)</span>`;
  else $('rvBy').innerHTML = `<div class="wins">${W.map(w => `<div>${MEDAL[w.place - 1]} <b>${esc(who(w))}</b> <span>+${w.pts}</span></div>`).join('')}</div>` +
    (R.extra && R.extra.length ? `<div class="extra">✔ 정답자 · ${R.extra.map(x => esc(x.cls + '반 ' + x.name)).join(' · ')}</div>` : '');
  const mine = myId && [...W, ...(R.extra || [])].some(w => w.id === myId), clsWin = myCls && W.find(w => w.cls === myCls);
  $('rvMe').textContent = mine ? '내가 맞혔어요!' : (clsWin ? (multi ? `우리 반 ${clsWin.place}등!` : '우리 반이 맞혔어요!') : '');
}

// =====================================================================
//  전자칠판
// =====================================================================
function runBoard(cls) {
  document.body.classList.add('role-board');
  $('board').classList.remove('hide');
  $('bClass').textContent = cls + '반 전자칠판';
  connBadge($('bConn'));
  const id = 'board-' + cls;
  T.send({ k: 'hello', id }); T.heartbeat(id); setInterval(() => T.heartbeat(id), 4000);
  let mounted = '';
  const rankMem = {}, barMem = {}, toastMem = {}, cdMem = {}, guideMem = {};
  const sb = $('bSnd');
  const sndUI = () => { const on = SFX.running(); sb.classList.toggle('on', on); sb.textContent = on ? '🔊 효과음' : '🔇 소리 켜기'; };
  sb.onclick = () => { SFX.unlock(); setTimeout(() => { sndUI(); SFX.extra(); }, 150); };
  addEventListener('pointerdown', () => { if (!SFX.running()) { SFX.unlock(); setTimeout(sndUI, 150); } }, { once: true });
  setInterval(sndUI, 2000);
  function draw() {
    if (!S) return;
    const g = GAME(S.game), P = PLUGINS[S.game];
    $('bGame').textContent = S.phase === 'rank' ? (S.rankKind === 'final' ? '최종 순위 발표' : '중간 순위 발표') : g && S.phase !== 'lobby' ? g.area + ' · ' + g.name : '최강반을 가려라';
    $('board').classList.toggle('lobbyMode', S.phase === 'lobby' || !g && S.phase !== 'rank');
    $('board').classList.toggle('centerMode', ['ready', 'over', 'rank'].includes(S.phase));      // 안내·점수 확정: 오른쪽 칸 없이 화면 가운데
    $('bTimer').textContent = S.phase === 'play' && S.gameEnd ? (S.paused ? '일시정지' : fmtTime(S.gameEnd - hostNow())) : '';
    const main = $('bMain'), side = $('bSide');
    const key = S.phase + ':' + S.game + ':' + S.run;
    if (S.phase !== 'rank') { main.classList.remove('rankStage'); rankMem.step = undefined; rankMem.k = ''; }
    $('board').classList.toggle('guideMode', S.phase === 'guide');
    if (S.phase === 'guide') { $('board').classList.remove('lobbyMode', 'centerMode', 'wide'); $('bGame').textContent = '1교시 · 게임 설명'; $('bTimer').textContent = ''; $('bFoot').innerHTML = ''; side.innerHTML = ''; guideBoard(main, cls, guideMem); mounted = 'guide'; solvedOverlay(); return; }
    totalFoot($('bFoot'), cls);
    $('board').classList.toggle('wide', S.game === 'motion' && S.phase === 'play');
    if (S.phase === 'rank') {
      const rk = S.rankKind + ':' + (S.rankStep || 0) + ':' + JSON.stringify(standings(S).tot);
      if (rankMem.k !== rk) { if (!rankMem.k || rankMem.k.split(':')[0] !== S.rankKind) rankMem.step = undefined; rankScreen(main, rankMem); rankMem.k = rk; }
      mounted = 'rank'; side.innerHTML = ''; solvedOverlay(); return;
    }
    if (S.phase === 'lobby' || !g) { if (mounted !== 'lobby') { main.innerHTML = '<div class="lobby hero"><img src="../assets/title.jpg" alt="DSY : THE GAME"><div class="heroSub">최강반을 가려라 · 곧 다음 게임이 시작돼요</div></div>'; mounted = 'lobby'; } side.innerHTML = ''; barMem.g = null; solvedOverlay(); return; }
    if (S.phase === 'ready') {
      if (mounted !== key) { main.innerHTML = '';
        const card = typeof guideRuleCard === 'function' ? guideRuleCard(S.game) : null;   // 게임 직전 규칙 다시 보기
        if (card) main.append(h('div', { class: 'readyRules' }, h('div', { class: 'rrHead' }, h('span', {}, g.area), h('b', {}, g.name), h('em', {}, '시작 전에 규칙을 다시 확인해요')), card,
          h('p', { class: 'warn' }, P && P.noLogin ? '대표가 아닌 학생은 자리에 앉아 응원해요 · 팔을 벌리지 않아요!' : '대표는 크롬북에서 규칙을 읽고 [규칙 확인했어요]를 눌러요 · 대표가 아닌 학생이 답을 말하면 감점!')));
        else main.append(h('div', { class: 'lobby' }, h('div', { class: 'sub' }, g.area), h('div', { class: 'logo' }, g.name), h('p', {}, P && P.noLogin ? '전자칠판 카메라 앞에서 대표가 한 명씩(2인 게임은 두 명) 나와서 진행해요' : '대표는 크롬북에 학번과 이름을 입력하고 기다려 주세요'), h('p', { class: 'warn' }, '대표가 아닌 학생이 답을 소리 내어 말하면 감점이에요!')));
        mounted = key; }
    } else if (S.phase === 'over') {
      if (mounted !== key) { confirmScreen(main, cls); mounted = key; }
    } else if (P && P.board) {
      if (mounted !== key) { main.innerHTML = ''; P.board.mount(main, cls); mounted = key; }
      P.board.update(main, cls);
    }
    if (S.phase === 'over' || S.phase === 'ready') { side.innerHTML = ''; barMem.g = null; } else liveBars(side, cls, barMem);
    raceToasts(toastMem);
    countdownOverlay(cdMem);
    if (S.phase === 'ready' && !(P && P.noLogin)) {             // 우리 반 대표 입장 현황: 안내문 아래 가운데
      const lob = main.querySelector('.lobby, .readyRules'); let seats = main.querySelector('.seats');
      if (lob && !seats) { seats = h('div', { class: 'seats' }); lob.append(seats); }
      if (seats) { seats.innerHTML = '';
        for (let n = 1; n <= EV.SEATS; n++) { const r = S.reps[repId(cls, n)], in_ = r && r.run === S.run;
          seats.append(h('div', { class: 'seat' + (in_ ? ' in' : '') }, h('small', {}, n + '번 자리' + (in_ && r.ruleOk === S.run ? ' · 규칙 ✓' : '')), in_ ? h('b', {}, r.sid + ' ' + r.name) : h('span', {}, '입장 전'))); } }
    }
    solvedOverlay(cls, null);
  }
  onState(draw); setInterval(draw, 250);
}

// =====================================================================
//  대표 크롬북
// =====================================================================
function runRep(cls, seat) {
  document.body.classList.add('role-rep');
  const id = repId(cls, seat);
  $('rep').classList.remove('hide');
  $('rSeat').textContent = `${cls}반 · ${seat}번 자리`;
  connBadge($('rConn'));
  T.send({ k: 'hello', id }); T.heartbeat(id); setInterval(() => T.heartbeat(id), 4000);
  let mounted = '', sentLogin = 0;
  $('loginGo').onclick = () => {
    const sid = $('loginSid').value.trim(), name = $('loginName').value.trim();
    if (!/^\d{4,6}$/.test(sid)) { $('loginMsg').textContent = '학번을 숫자로 입력해 주세요 (예: 20315)'; return; }
    if (!name) { $('loginMsg').textContent = '이름을 입력해 주세요'; return; }
    T.send({ k: 'login', id, sid, name }); sentLogin = Date.now(); $('loginMsg').textContent = '입장하는 중…';
  };
  ['loginSid', 'loginName'].forEach(k => $(k).addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) $('loginGo').click(); }));
  const auto = params.has('auto'), myRun = +params.get('run') || 0;
  function draw() {
    if (!S) return;
    if (auto && S.run !== myRun) { goJoin(); return; }          // 다음 게임: 다시 학번 입력 화면으로
    const g = GAME(S.game), P = PLUGINS[S.game], me = S.reps[id];
    const inRun = me && me.run === S.run;
    $('rGame').textContent = g ? g.area + ' · ' + g.name : 'DSY : THE GAME';
    $('rWho').textContent = inRun ? `${me.sid} ${me.name}` : '';
    $('rTimer').textContent = S.phase === 'play' && S.gameEnd ? (S.paused ? '일시정지' : fmtTime(S.gameEnd - hostNow())) : '';
    const needLogin = g && (S.phase === 'ready' || S.phase === 'play') && !inRun && !(P && P.noLogin);
    $('login').classList.toggle('hide', !needLogin);
    if (needLogin) { $('loginGame').textContent = g.name; if (Date.now() - sentLogin > 4000 && $('loginMsg').textContent === '입장하는 중…') $('loginMsg').textContent = '연결을 확인하고 다시 눌러 주세요'; }
    const main = $('rMain');
    const key = S.phase + ':' + S.game + ':' + S.run + ':' + (inRun ? 1 : 0);
    if (needLogin) { main.innerHTML = ''; mounted = ''; }
    else if (!g || S.phase === 'lobby' || S.phase === 'rank') { if (mounted !== 'wait') { main.innerHTML = '<div class="lobby"><div class="logo">대기 중</div><p>진행자가 게임을 시작하면 화면이 바뀌어요</p></div>'; mounted = 'wait'; } }
    else if (S.phase === 'ready') {
      const okd = me.ruleOk === S.run, k2 = key + ':' + (okd ? 1 : 0);
      if (mounted !== k2) { main.innerHTML = '';
        const rules = typeof guideRules === 'function' ? guideRules(S.game) : [];
        const btn = h('button', { class: 'gold ruleBtn' }, okd ? '✅ 확인 완료 · 곧 시작해요' : '규칙 확인했어요');
        btn.disabled = okd; btn.onclick = () => { btn.disabled = true; btn.textContent = '확인하는 중…'; T.send({ k: 'ruleOk', id }); };
        const ol = h('ol', { class: 'ruleList' }); rules.forEach(r => { const li = h('li'); li.innerHTML = r; ol.append(li); });
        main.append(h('div', { class: 'ruleCard' }, h('div', { class: 'sub' }, `${me.sid} ${me.name} · 입장 완료`), h('h2', {}, g.name + ' 규칙'), ol, btn, h('p', { class: 'warn' }, '답은 소리 내지 말고 화면에만 입력해요')));
        mounted = k2; } }
    else if (S.phase === 'over') { if (mounted !== key) { main.innerHTML = '<div class="lobby"><div class="logo">게임 끝!</div><p>수고했어요</p></div>'; mounted = key; } }
    else if (P && P.rep) {
      if (mounted !== key) { main.innerHTML = ''; P.rep.mount(main, id, cls); mounted = key; }
      P.rep.update(main, id, cls);
    }
    solvedOverlay(cls, id);
    countdownOverlay(null);
    // 맞힌 뒤 다른 반을 기다리는 동안
    let ok = $('repOk'); const R = S.race;
    const show = S.phase === 'play' && R && R.wins && me && me.ok && !R.revealUntil;
    if (!show) { if (ok) ok.remove(); }
    else {
      if (!ok) { ok = h('div', { id: 'repOk' }); document.body.append(ok); }
      const w = R.wins.find(x => x.id === id), x = R.extra.find(e => e.id === id), cw = R.wins.find(e => e.cls === cls), multi = (R.places || 1) > 1;
      ok.textContent = w ? `정답! ${multi ? MEDAL[w.place - 1] + ' ' : ''}우리 반 +${w.pts}점` : x && cw ? `정답! 우리 반은 이미 ${cw.place}등으로 점수를 받았어요 👍` : '정답!';
    }
  }
  onState(draw); setInterval(draw, 250);
}

// =====================================================================
//  대표 입장 (링크 하나): 학번 4자리 + 이름 → 진행자가 반·자리를 정해 준다
// =====================================================================
const keepParams = () => { const q = new URLSearchParams(); ['local', 'fast', 'db'].forEach(k => { if (params.has(k)) q.set(k, params.get(k)); }); return q; };
function goJoin() { const q = keepParams(); q.set('role', 'rep'); location.replace('?' + q.toString()); }
function runJoin() {
  document.body.classList.add('role-rep');
  $('rep').classList.remove('hide');
  $('rSeat').textContent = '대표 입장'; connBadge($('rConn'));
  let dev; try { dev = sessionStorage.getItem('dsy-dev'); } catch (e) {}
  if (!dev) { dev = 'd-' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('dsy-dev', dev); } catch (e) {} }
  T.send({ k: 'hello', id: dev }); T.heartbeat(dev); setInterval(() => T.heartbeat(dev), 4000);
  $('loginSid').placeholder = '학번 4자리 (예: 2301)'; $('loginSid').maxLength = 4;
  let sentAt = 0;
  $('loginGo').onclick = () => {
    const sid = $('loginSid').value.trim(), name = $('loginName').value.trim();
    if (!/^\d{4}$/.test(sid)) { $('loginMsg').textContent = '학번 4자리를 숫자로 입력해 주세요 (예: 2301)'; return; }
    if (!name) { $('loginMsg').textContent = '이름을 입력해 주세요'; return; }
    T.send({ k: 'join', id: dev, sid, name }); sentAt = Date.now(); $('loginMsg').textContent = '입장하는 중…';
  };
  ['loginSid', 'loginName'].forEach(k => $(k).addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) $('loginGo').click(); }));
  function draw() {
    if (!S) return;
    const g = GAME(S.game), P = PLUGINS[S.game];
    $('rGame').textContent = g && S.phase !== 'lobby' ? g.area + ' · ' + g.name : 'DSY : THE GAME';
    if (S.phase === 'guide') { $('login').classList.add('hide'); guideJoin($('rMain'), dev); return; }
    const open = g && ['ready', 'play'].includes(S.phase) && !(P && P.noLogin);
    $('login').classList.toggle('hide', !open);
    if (open) $('loginGame').textContent = g.name;
    const main = $('rMain');
    if (!open) { const t = g && P && P.noLogin && ['ready', 'play'].includes(S.phase) ? ['신체영역', '신체영역은 전자칠판 카메라 앞에서 진행돼요. 크롬북은 쉬어요!'] : ['대기 중', '진행자가 게임을 고르면 학번과 이름을 넣고 입장해요'];
      if (main.dataset.t !== t[0]) { main.innerHTML = `<div class="lobby"><div class="logo">${t[0]}</div><p>${t[1]}</p></div>`; main.dataset.t = t[0]; } }
    else { main.innerHTML = ''; main.dataset.t = ''; }
    const j = (S.joins || {})[dev];
    if (j && j.run === S.run && j.t >= sentAt - 2000 && sentAt) {
      if (j.err) { $('loginMsg').textContent = j.err; sentAt = 0; }
      else { const q = keepParams(); q.set('role', 'rep'); q.set('cls', j.cls); q.set('seat', j.seat); q.set('auto', '1'); q.set('run', S.run); location.replace('?' + q.toString()); }
    } else if (sentAt && Date.now() - sentAt > 5000) { $('loginMsg').textContent = '연결을 확인하고 다시 눌러 주세요'; sentAt = 0; }
  }
  onState(draw); setInterval(draw, 300);
}

// =====================================================================
//  선착순 게임 공통 엔진 (문제 → 단계(외우기/풀기/힌트) → 정답 공개 → 다음 문제)
//  게임 코드는 cfg로 문제 수, 단계, 기회, 대기 시간, 판정, 점수를 알려준다.
// =====================================================================
function raceHost(cfg) {
  // cfg: { count(S), steps(idx) → [{ms, accept, reset}], tries, lockMs, judge(idx, val), points(R), answer(idx),
  //        places(1등만=1, 큐브·머토쿠=3), placePts([3,2,1]), score/fallback(가장 많이 맞힌 대표), revealMs }
  const PLACES = cfg.places || 1;
  const ptsFor = (R, i) => PLACES > 1 ? cfg.placePts[i] : cfg.points(R);
  const R0 = () => ({ idx: -1, step: 0, stepEnd: 0, solved: null, wins: [], extra: [], places: PLACES, revealUntil: 0, answer: '', pts: 0 });
  function enterStep(ctx) {
    const { S } = ctx, R = S.race, st = cfg.steps(R.idx)[R.step];
    R.stepEnd = ctx.now() + st.ms;
    if (st.reset) for (const id in S.reps) { S.reps[id].used = 0; S.reps[id].lock = 0; }
  }
  function openQ(ctx, i) {
    const { S } = ctx;
    if (i >= cfg.count(S) || (S.gameEnd && ctx.now() >= S.gameEnd)) { S.race.idx = i; S.race.over = true; return; }
    Object.assign(S.race, { idx: i, step: 0, solved: null, wins: [], extra: [], partial: 0, revealUntil: 0, answer: '', pts: 0, countUntil: 0 });
    for (const id in S.reps) Object.assign(S.reps[id], { used: 0, lock: 0, best: 0, bestAt: 0, ok: false, fb: null });
    enterStep(ctx);
    const cdMs = typeof cfg.countdownMs === 'function' ? cfg.countdownMs(i) : cfg.countdownMs;
    if (cdMs && (i > 0 || cfg.firstCountdown)) { S.race.countUntil = ctx.now() + cdMs; S.race.stepEnd += cdMs; }   // 다음 문제 3·2·1 (그동안 문제는 가리고 시간은 멈춤)
  }
  const tag = r => ({ id: r.id, cls: r.cls, sid: r.sid, name: r.name });
  function win(ctx, r, partial) {                         // 한 반이 등수 안에 들었을 때
    const R = ctx.S.race, i = R.wins.length, w = { ...tag(r), pts: ptsFor(R, i), place: i + 1 };
    R.wins.push(w); ctx.award(w.cls, w.pts); ctx.mvp(w);
    ctx.feed(`${R.idx + 1}번 · ${PLACES > 1 ? MEDAL[i] + ' ' : ''}${who(w)} ${partial ? partial + '개로 1등' : '정답'} (+${w.pts})`);
  }
  function finish(ctx) {                                  // 문제 끝 → 정답 공개
    const { S } = ctx, R = S.race;
    R.solved = R.wins[0] || null; R.pts = R.solved ? R.solved.pts : 0;
    if (cfg.partialPts) {                                 // 등수에 못 든 반: 가장 많이 맞힌 대표의 개수만큼 부분 점수
      R.partials = [];
      for (const c of CLS()) {
        if (R.wins.some(w => w.cls === c)) continue;
        let best = null;
        for (const id in S.reps) { const r = S.reps[id]; if (r.run === S.run && r.cls === c && (r.best || 0) > 0 && (!best || r.best > best.best)) best = { ...r, id }; }
        if (!best) continue;
        const pts = cfg.partialPts(best.best); if (!pts) continue;
        ctx.award(c, pts); R.partials.push({ ...tag(best), best: best.best, pts });
        ctx.feed(`${R.idx + 1}번 · ${who(best)} ${best.best}개 찾음 (+${pts})`);
      }
    }
    if (!R.wins.length) ctx.feed(`${R.idx + 1}번 · 아무도 못 맞힘`);
    R.answer = cfg.answer(R.idx);
    R.revealUntil = ctx.now() + (cfg.revealMs || EV.REVEAL_MS);
    ctx.question();                                       // 진행한 문제 수 (환산 점수의 분모)
  }
  return {
    start(ctx) { ctx.S.race = R0(); openQ(ctx, 0); },
    end(ctx) {                                            // 시간이 끝나 중간에 멈춘 문제: 이미 점수를 받은 반이 있으면 문제 수에 넣는다
      const R = ctx.S.race; if (R && !R.over && !R.revealUntil && R.wins.length) ctx.question();
    },
    tick(ctx) {
      const { S } = ctx, R = S.race; if (!R || R.over) return;
      const t = ctx.now();
      if (R.revealUntil) { if (t >= R.revealUntil) openQ(ctx, R.idx + 1); if (R.over) ctx.publish(); return; }
      const steps = cfg.steps(R.idx), st = steps[R.step];
      const ids = ctx.repsOnline();
      const allUsed = st.accept && ids.length > 0 && ids.every(id => (S.reps[id].used || 0) >= cfg.tries);
      if (t >= R.stepEnd || allUsed) {
        if (R.step < steps.length - 1 && R.wins.length < PLACES) { R.step++; enterStep(ctx); }   // 등수가 다 차지 않았으면 다음 단계(힌트)로
        else {
          if (!R.wins.length && cfg.fallback) {           // 아무도 완전히 못 맞히면: 가장 많이 맞힌 대표(동점이면 먼저 낸 대표)
            let best = null;
            for (const id in S.reps) { const r = S.reps[id]; if (r.run === S.run && r.best > 0 && (!best || r.best > best.best || (r.best === best.best && r.bestAt < best.bestAt))) best = { ...r, id }; }
            if (best) { R.partial = best.best; win(ctx, best, best.best); }
          }
          finish(ctx);
        }
        ctx.publish();
      }
    },
    onMsg(ctx, m) {
      const { S } = ctx, R = S.race; if (!R || R.over || R.revealUntil || ctx.now() < (R.countUntil || 0)) return;
      const rep = S.reps[m.id]; if (!rep || rep.run !== S.run || rep.ok) return;
      if (m.q !== R.idx || m.step !== R.step) return;                 // 지난 문제·단계에 보낸 답은 무시
      const st = cfg.steps(R.idx)[R.step]; if (!st.accept) return;
      if ((rep.used || 0) >= cfg.tries) return;
      if (m.k === 'pass') { rep.used = cfg.tries; rep.last = 'pass'; ctx.publish(); return; }
      if (m.k !== 'answer' || ctx.now() < (rep.lock || 0)) return;
      const ok = cfg.judge(R.idx, m.val, S);
      rep.last = ok ? 'ok' : 'wrong';
      if (!ok && cfg.score) { const sc = cfg.score(R.idx, m.val); if (sc > (rep.best || 0)) { rep.best = sc; rep.bestAt = ctx.now(); } }
      if (ok) {
        rep.ok = true; rep.used = cfg.tries; rep.lock = 0;
        const r = { ...rep, id: m.id };
        if (R.wins.some(w => w.cls === rep.cls)) {        // 이미 등수에 든 반: 점수는 없지만 정답자로 이름을 띄운다
          R.extra.push(tag(r)); ctx.mvp(r); ctx.feed(`${R.idx + 1}번 · ${who(r)} 정답 (같은 반 이미 점수)`);
        } else win(ctx, r);
        if (R.wins.length >= PLACES) finish(ctx);
        ctx.publish(); return;
      }
      rep.used = (rep.used || 0) + 1;
      rep.lock = rep.used < cfg.tries ? ctx.now() + cfg.lockMs : 0;
      if (cfg.feedback) rep.fb = { q: R.idx, n: rep.used, marks: cfg.feedback(R.idx, m.val) };   // 틀린 답: 어떤 표시가 맞았는지 알려 준다
      ctx.publish();
    },
    skip(ctx) {
      const R = ctx.S.race; if (!R || R.over) return;
      if (R.revealUntil) openQ(ctx, R.idx + 1); else finish(ctx);
    }
  };
}
// 대표 화면 공통: 지금 내 기회·대기 상태
function raceMe(id, tries, lockMs) {
  const R = S.race || {}, me = S.reps[id] || {};
  const lockLeft = Math.max(0, (me.lock || 0) - hostNow());
  return { R, me, used: me.used || 0, lockLeft, done: (me.used || 0) >= tries, ok: !!me.ok, lockPct: lockLeft / lockMs * 100 };
}

// =====================================================================
//  시작
// =====================================================================
// 화면이 꺼지거나 절전되지 않게 (진행자 노트북·전자칠판)
function keepAwake() {
  if (!('wakeLock' in navigator)) return; let lock = null;
  const get = () => { if (document.visibilityState === 'visible' && !lock) navigator.wakeLock.request('screen').then(l => { lock = l; l.addEventListener('release', () => { lock = null; }); }).catch(() => {}); };
  get(); document.addEventListener('visibilitychange', get); addEventListener('click', get);
}
function boot() {
  const role = params.get('role');
  if (!role) { $('setup').classList.remove('hide'); return setupScreen(); }
  if (role === 'host' || role === 'board') keepAwake();
  if (role === 'host') loadHostState().then(runHost);
  else if (role === 'board') {
    if (params.has('view')) {                     // 진행자용 미리보기: 화면만 보고, 아무것도 보내지 않는다 (접속 현황·점수에 영향 없음)
      T.send = () => {}; T.heartbeat = () => {}; T.publishState = () => {};
      addEventListener('load', () => { const b = document.createElement('div'); b.textContent = '👀 진행자용 미리보기'; b.style.cssText = 'position:fixed;right:12px;bottom:10px;z-index:9999;background:#1a4d2e;color:#bff5cf;font:800 14px sans-serif;padding:6px 12px;border-radius:999px;opacity:.9'; document.body.append(b); });
    }
    runBoard(+params.get('cls') || 1);
  }
  else if (role === 'rep' && !params.get('cls')) runJoin();
  else if (role === 'rep') runRep(+params.get('cls') || 1, +params.get('seat') || 1);
}
function setupScreen() {
  for (let c = 1; c <= EV.CLASSES; c++) { $('sCls').add(new Option(c + '반', c)); $('sBoard').add(new Option(c + '반', c)); }
  for (let n = 1; n <= EV.SEATS; n++) $('sSeat').add(new Option(n + '번 자리', n));
  try { const last = JSON.parse(localStorage.getItem('devilsplan-seat') || 'null'); if (last) { $('sCls').value = last.cls; $('sSeat').value = last.seat; } } catch (e) {}
  $('dbUrl').value = dbUrl; connBadge($('sConn'));
  { const q = keepParams(); q.set('role', 'rep'); $('joinLink').href = '?' + q.toString(); }
  $('saveDb').onclick = () => { try { localStorage.setItem(DB_KEY, $('dbUrl').value.trim()); } catch (e) {} location.reload(); };
  const go = (role, extra) => { location.search = new URLSearchParams({ role, ...extra }).toString(); };
  $('goHost').onclick = () => go('host');
  $('goBoard').onclick = () => go('board', { cls: $('sBoard').value });
  $('goRep').onclick = () => { try { localStorage.setItem('devilsplan-seat', JSON.stringify({ cls: $('sCls').value, seat: $('sSeat').value })); } catch (e) {} go('rep', { cls: $('sCls').value, seat: $('sSeat').value }); };
}
