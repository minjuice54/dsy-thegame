// =====================================================================
//  데블스플랜 행사 앱 — 공통 뼈대
//  진행자 화면 한 곳이 모든 판정을 맡고(state), 전자칠판·대표 화면은 그 state를 그린다.
// =====================================================================
'use strict';
const EV = {
  CLASSES: 7, SEATS: 4,
  GAME_MS: 10 * 60 * 1000,     // 게임당 10분 (신체 제외)
  REVEAL_MS: 5000,             // 정답 공개 화면
  ONLINE_MS: 10000,            // 이 시간 안에 신호가 온 기기만 '접속 중'
  POINTS: [7, 6, 5, 4, 3, 2, 1]
};
// 행사 진행 순서 (2교시 3개 → 3교시 2개 → 4교시 1개)
const GAME_LIST = [
  { id: 'flags', name: '만국기', area: '인지영역', type: 'sum' },
  { id: 'spot', name: '달라진 그림 찾기', area: '관찰영역', type: 'race' },
  { id: 'cube', name: '큐브 세기', area: '수리영역', type: 'race' },
  { id: 'motion', name: '모션 게임 6종', area: '신체영역', type: 'sum', untimed: true },
  { id: 'word', name: '히든 워드', area: '언어영역', type: 'race' },
  { id: 'murdoku', name: '머토쿠', area: '추리영역', type: 'race' }
];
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

// 순위 → 7~1점 (동점은 공동 등수, 다음 등수는 건너뜀)
function rankPoints(values) {                // values: {cls: number|null}
  const out = {};
  for (let c = 1; c <= EV.CLASSES; c++) {
    const v = values[c];
    if (v == null) { out[c] = { rank: null, pts: 0 }; continue; }
    let better = 0; for (let d = 1; d <= EV.CLASSES; d++) if (values[d] != null && values[d] > v) better++;
    out[c] = { rank: better + 1, pts: EV.POINTS[better] };
  }
  return out;
}
// 종합: 끝난 게임들의 순위 점수 합 − 감점
function standings(S) {
  const tot = {}, per = {};
  for (let c = 1; c <= EV.CLASSES; c++) tot[c] = 0;
  for (const g of GAME_LIST) {
    if (!S.done || !S.done[g.id]) continue;
    const vals = {}; for (let c = 1; c <= EV.CLASSES; c++) vals[c] = +((S.raw[g.id] || {})[c] || 0);   // 끝난 게임은 못 맞힌 반도 0점으로 순위에 넣는다
    per[g.id] = rankPoints(vals);
    for (let c = 1; c <= EV.CLASSES; c++) tot[c] += per[g.id][c].pts;
  }
  for (let c = 1; c <= EV.CLASSES; c++) tot[c] -= +(S.ded && S.ded[c] || 0);
  return { tot, per, rank: rankPoints(tot) };
}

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
      publishState: s => ch.postMessage({ t: 'state', s }),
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
function runHost() {
  document.body.classList.add('role-host');
  const now = () => Date.now();
  const lastSeen = {};
  const SAVE = 'devilsplan-host-state';
  let S;
  try { S = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch (e) { S = null; }   // 진행자 화면을 새로고침해도 점수 유지
  if (!S || S.ver !== 1) S = { ver: 1, v: 0, phase: 'lobby', game: null, run: 0, raw: {}, done: {}, ded: {}, reps: {}, boards: {}, race: null, feed: [] };
  S.paused = S.paused || false;
  const online = id => now() - (lastSeen[id] || 0) < EV.ONLINE_MS;
  const repsOnline = () => Object.keys(S.reps).filter(id => online(id) && S.reps[id].run === S.run);
  const ctx = {                                         // 게임 코드가 쓰는 도구
    S, now, repsOnline,
    publish: () => publish(),
    award(cls, pts) { const g = S.game; S.raw[g] = S.raw[g] || {}; S.raw[g][cls] = (S.raw[g][cls] || 0) + pts; },
    feed(text) { S.feed.unshift({ t: now(), text }); S.feed = S.feed.slice(0, 30); }
  };
  function publish() {
    S.v++; S.hostNow = now();
    S.online = Object.keys(lastSeen).filter(online);
    T.publishState(S);
    try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {}
    renderHost();
  }

  // ---- 경기 흐름 ----
  function selectGame(id) {
    S.game = id; S.run++; S.phase = 'ready'; S.paused = false; S.race = null; S.gameEnd = 0; S.feed = [];
    S.raw[id] = {};                                      // 다시 하면 그 게임 점수는 새로
    delete S.done[id];
    for (const rid in S.reps) if (S.reps[rid].run !== S.run) { S.reps[rid].used = 0; S.reps[rid].lock = 0; }
    publish();
  }
  function startGame() {
    if (S.phase !== 'ready') return;
    const g = GAME(S.game), P = PLUGINS[S.game];
    S.phase = 'play'; S.gameStart = now(); S.gameEnd = g.untimed ? 0 : now() + EV.GAME_MS;
    if (P && P.host && P.host.start) P.host.start(ctx);
    publish();
  }
  function endGame() {
    if (S.phase !== 'play') return;
    const P = PLUGINS[S.game];
    if (P && P.host && P.host.end) P.host.end(ctx);
    S.phase = 'over'; S.done[S.game] = true; S.paused = false; publish();
  }
  function pause() {
    if (S.phase !== 'play') return;
    if (!S.paused) { S.paused = true; S.pausedAt = now(); }
    else {
      const d = now() - S.pausedAt; S.paused = false;
      if (S.gameEnd) S.gameEnd += d;
      if (S.race) { S.race.stepEnd += d; if (S.race.revealUntil) S.race.revealUntil += d; }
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
    if (m.k === 'login') {
      const [cls] = m.id.split('-');
      const r = S.reps[m.id] = S.reps[m.id] || {};
      Object.assign(r, { cls: +cls, sid: String(m.sid || '').slice(0, 10), name: String(m.name || '').slice(0, 12), run: S.run, used: 0, lock: 0 });
      publish(); return;
    }
    const P = PLUGINS[S.game];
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
  GAME_LIST.forEach((g, i) => gl.append(h('button', { 'data-g': g.id, onclick: () => { if (S.phase === 'play' && !confirm('지금 게임을 끝내지 않고 바꿀까요?')) return; selectGame(g.id); } },
    h('small', {}, (i + 1) + '. ' + g.area), h('b', {}, g.name))));
  $('hStart').onclick = startGame;
  $('hPause').onclick = pause;
  $('hEnd').onclick = () => { if (confirm('이 게임을 지금 끝낼까요?')) endGame(); };
  $('hSkip').onclick = () => { const P = PLUGINS[S.game]; if (S.phase === 'play' && P && P.host && P.host.skip) { P.host.skip(ctx); publish(); } };
  $('hLobby').onclick = () => { S.phase = 'lobby'; publish(); };
  $('hRankMid').onclick = () => { S.phase = 'rank'; S.rankKind = 'mid'; publish(); };
  $('hRankFinal').onclick = () => { S.phase = 'rank'; S.rankKind = 'final'; publish(); };
  $('hReset').onclick = () => { if (confirm('모든 점수와 기록을 지울까요? (행사 전 리허설 뒤에만)')) { localStorage.removeItem(SAVE); location.reload(); } };

  function renderHost() {
    const g = GAME(S.game), st = standings(S);
    $('hPhase').textContent = { lobby: '대기 화면', ready: '게임 안내 · 대표 입장 중', play: S.paused ? '일시정지' : '게임 중', over: '게임 끝 · 결과', rank: S.rankKind === 'final' ? '최종 순위 발표 중' : '중간 순위 발표 중' }[S.phase];
    $('hGame').textContent = g ? g.area + ' · ' + g.name : '게임을 고르세요';
    $('hTimer').textContent = S.phase === 'play' && S.gameEnd ? fmtTime((S.paused ? S.gameEnd - S.pausedAt : S.gameEnd - now())) : (S.phase === 'play' ? '시간 제한 없음' : '');
    $('hStart').disabled = S.phase !== 'ready';
    $('hPause').disabled = S.phase !== 'play'; $('hPause').textContent = S.paused ? '다시 시작' : '일시정지';
    $('hEnd').disabled = S.phase !== 'play';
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
        if (on && cur && S.phase === 'play' && S.race) { if (r.lock > now()) { txt += ` · ${Math.ceil((r.lock - now()) / 1000)}초`; cl = 'lock'; } else if (P && P.maxTries && r.used >= P.maxTries(S)) { txt += ' · 기회 끝'; cl = 'done'; } }
        grid.append(h('div', { class: 'gc ' + cl }, txt));
      }
    }
    // 점수
    const sc = $('hScore'); sc.innerHTML = '';
    const head = h('tr', {}, h('th', {}, '반'), ...GAME_LIST.map(gg => h('th', {}, gg.name)), h('th', {}, '감점'), h('th', {}, '합계'), h('th', {}, '순위'));
    sc.append(head);
    for (let c = 1; c <= EV.CLASSES; c++) {
      const row = h('tr', {}, h('td', {}, c + '반'));
      for (const gg of GAME_LIST) {
        const raw = (S.raw[gg.id] || {})[c];
        const pr = st.per[gg.id] && st.per[gg.id][c];
        row.append(h('td', { class: gg.id === S.game ? 'cur' : '' }, raw == null ? '-' : String(Math.round(raw * 10) / 10), pr ? h('small', {}, ` (${pr.rank}등 ${pr.pts}점)`) : ''));
      }
      const inp = h('input', { type: 'number', min: '0', step: '1', value: String(S.ded[c] || 0), class: 'ded' });
      inp.onchange = () => { S.ded[c] = Math.max(0, +inp.value || 0); publish(); };
      row.append(h('td', {}, inp), h('td', { class: 'tot' }, String(st.tot[c])), h('td', {}, st.rank[c].rank + '등'));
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
function onState(f) { T.onState(s => { if (S && s.v < S.v && s.hostNow <= S.hostNow) return; offset = Date.now() - s.hostNow; S = s; f(); }); }

function rankScreen(el) {
  const st = standings(S), order = Array.from({ length: EV.CLASSES }, (_, i) => i + 1).sort((a, b) => st.tot[b] - st.tot[a] || a - b);
  const doneN = GAME_LIST.filter(g => S.done[g.id]).length;
  el.innerHTML = ''; el.classList.add('rankStage');
  el.append(h('div', { class: 'crown' }, '♛'), h('div', { class: 'rankTitle' }, S.rankKind === 'final' ? '최종 순위' : '중간 순위', h('small', {}, `DSY : THE GAME · ${doneN}개 게임 결과`)));
  const list = h('div', { class: 'rankList' });
  order.forEach((c, i) => list.append(h('div', { class: 'rankRow r' + st.rank[c].rank, style: `animation-delay:${(EV.CLASSES - i) * 0.35}s` },
    h('span', { class: 'rk' }, st.rank[c].rank + '등'), h('span', { class: 'cl' }, c + '반'), h('span', { class: 'pt' }, st.tot[c] + '점'))));
  el.append(list);
}
function scoreStrip(el, myCls) {                      // 지금 게임의 반별 점수
  const g = GAME(S.game); el.innerHTML = '';
  if (!g) return;
  const raw = S.raw[g.id] || {};
  el.append(h('h3', {}, g.name + ' 점수'));
  const wrap = h('div', { class: 'strip' });
  for (let c = 1; c <= EV.CLASSES; c++) wrap.append(h('div', { class: c === myCls ? 'me' : '' }, c + '반', h('b', {}, raw[c] == null ? '0' : String(Math.round(raw[c] * 10) / 10))));
  el.append(wrap);
}
function solvedOverlay(myCls, myId) {                  // 1등 알림 / 정답 공개
  const ov = $('reveal'), R = S.race;
  if (!(S.phase === 'play' && R && R.revealUntil)) { ov.classList.add('hide'); return; }
  ov.classList.remove('hide');
  const r = R.solved;
  $('rvStamp').textContent = r ? '정답!' : '공개'; $('rvStamp').className = 'stamp' + (r ? '' : ' none');
  $('rvAns').textContent = R.answer || '';
  const P = PLUGINS[S.game];
  ov.classList.toggle('banner', !!(P && P.banner));           // 위쪽 띠로: 정답 그림·배치가 가려지지 않게
  $('rvBy').innerHTML = r ? (R.partial ? `아무도 다 찾지 못했어요 · <b>${esc(who(r))}</b> ${R.partial}개로 1등! <span>(+${R.pts}점)</span>` : `🎉 <b>${esc(who(r))}</b> 1등! <span>(+${R.pts}점)</span>`) : '아무도 맞히지 못했어요';
  $('rvMe').textContent = myId && r && r.id === myId ? '내가 맞혔어요!' : (myCls && r && r.cls === myCls ? '우리 반이 맞혔어요!' : '');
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
  function draw() {
    if (!S) return;
    const g = GAME(S.game), P = PLUGINS[S.game];
    $('bGame').textContent = g ? g.area + ' · ' + g.name : 'DSY : THE GAME';
    $('bTimer').textContent = S.phase === 'play' && S.gameEnd ? (S.paused ? '일시정지' : fmtTime(S.gameEnd - hostNow())) : '';
    const main = $('bMain'), side = $('bSide');
    const key = S.phase + ':' + S.game + ':' + S.run + (S.phase === 'rank' ? ':' + S.rankKind + ':' + S.v : '');
    if (S.phase !== 'rank') main.classList.remove('rankStage');
    if (S.phase === 'rank') { if (mounted !== key.split(':').slice(0, 4).join(':')) { rankScreen(main); mounted = key.split(':').slice(0, 4).join(':'); } side.innerHTML = ''; solvedOverlay(); return; }
    if (S.phase === 'lobby' || !g) { if (mounted !== 'lobby') { main.innerHTML = '<div class="lobby hero"><img src="../assets/title.jpg" alt="DSY : THE GAME"><div class="heroSub">최강반을 가려라 · 곧 다음 게임이 시작돼요</div></div>'; mounted = 'lobby'; } side.innerHTML = ''; solvedOverlay(); return; }
    if (S.phase === 'ready') {
      if (mounted !== key) { main.innerHTML = ''; main.append(h('div', { class: 'lobby' }, h('div', { class: 'sub' }, g.area), h('div', { class: 'logo' }, g.name), h('p', {}, P && P.noLogin ? '전자칠판 카메라 앞에서 대표가 한 명씩(2인 게임은 두 명) 나와서 진행해요' : '대표는 크롬북에 학번과 이름을 입력하고 기다려 주세요'), h('p', { class: 'warn' }, '대표가 아닌 학생이 답을 소리 내어 말하면 감점이에요!'))); mounted = key; }
    } else if (S.phase === 'over') {
      if (mounted !== key) { main.innerHTML = ''; main.append(h('div', { class: 'lobby' }, h('div', { class: 'sub' }, g.name), h('div', { class: 'logo' }, '게임 끝!'), h('p', {}, '진행자가 결과를 발표할 거예요'))); mounted = key; }
    } else if (P && P.board) {
      if (mounted !== key) { main.innerHTML = ''; P.board.mount(main, cls); mounted = key; }
      P.board.update(main, cls);
    }
    $('board').classList.toggle('wide', S.game === 'motion' && S.phase === 'play');
    scoreStrip(side, cls);
    if (S.phase === 'ready') {
      const seats = h('div', { class: 'seats' }, h('h3', {}, '우리 반 대표'));
      for (let n = 1; n <= EV.SEATS; n++) { const r = S.reps[repId(cls, n)]; seats.append(h('div', {}, `${n}번 자리 · `, r && r.run === S.run ? h('b', {}, r.sid + ' ' + r.name) : h('span', { class: 'mute' }, '입장 전'))); }
      side.append(seats);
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
  function draw() {
    if (!S) return;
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
    else if (S.phase === 'ready') { if (mounted !== key) { main.innerHTML = ''; main.append(h('div', { class: 'lobby' }, h('div', { class: 'logo' }, '입장 완료!'), h('p', {}, `${me.sid} ${me.name} · 곧 시작해요`), h('p', { class: 'warn' }, '답은 소리 내지 말고 화면에만 입력해요'))); mounted = key; } }
    else if (S.phase === 'over') { if (mounted !== key) { main.innerHTML = '<div class="lobby"><div class="logo">게임 끝!</div><p>수고했어요</p></div>'; mounted = key; } }
    else if (P && P.rep) {
      if (mounted !== key) { main.innerHTML = ''; P.rep.mount(main, id, cls); mounted = key; }
      P.rep.update(main, id, cls);
    }
    solvedOverlay(cls, id);
  }
  onState(draw); setInterval(draw, 250);
}

// =====================================================================
//  선착순 게임 공통 엔진 (문제 → 단계(외우기/풀기/힌트) → 정답 공개 → 다음 문제)
//  게임 코드는 cfg로 문제 수, 단계, 기회, 대기 시간, 판정, 점수를 알려준다.
// =====================================================================
function raceHost(cfg) {
  // cfg: { count(S), steps(idx) → [{ms, accept, reset}], tries, lockMs, judge(idx, val), points(R), answer(idx) }
  const R0 = () => ({ idx: -1, step: 0, stepEnd: 0, solved: null, revealUntil: 0, answer: '', pts: 0 });
  function enterStep(ctx) {
    const { S } = ctx, R = S.race, st = cfg.steps(R.idx)[R.step];
    R.stepEnd = ctx.now() + st.ms;
    if (st.reset) for (const id in S.reps) { S.reps[id].used = 0; S.reps[id].lock = 0; }
  }
  function openQ(ctx, i) {
    const { S } = ctx;
    if (i >= cfg.count(S) || (S.gameEnd && ctx.now() >= S.gameEnd)) { S.race.idx = i; S.race.over = true; return; }
    Object.assign(S.race, { idx: i, step: 0, solved: null, revealUntil: 0, answer: '', pts: 0 });
    for (const id in S.reps) { S.reps[id].used = 0; S.reps[id].lock = 0; S.reps[id].best = 0; S.reps[id].bestAt = 0; }
    enterStep(ctx);
  }
  function reveal(ctx, rep, partial) {
    const { S } = ctx, R = S.race;
    R.partial = partial || 0;
    R.solved = rep ? { id: rep.id, cls: rep.cls, sid: rep.sid, name: rep.name } : null;
    R.pts = rep ? cfg.points(R) : 0;
    if (rep) { ctx.award(rep.cls, R.pts); ctx.feed(`${R.idx + 1}번 문제 · ${who(rep)} ${partial ? partial + '개로 1등' : '정답'} (+${R.pts})`); }
    else ctx.feed(`${R.idx + 1}번 문제 · 아무도 못 맞힘`);
    R.answer = cfg.answer(R.idx);
    R.revealUntil = ctx.now() + (cfg.revealMs || EV.REVEAL_MS);
  }
  return {
    start(ctx) { ctx.S.race = R0(); openQ(ctx, 0); },
    tick(ctx) {
      const { S } = ctx, R = S.race; if (!R || R.over) return;
      const t = ctx.now();
      if (R.revealUntil) { if (t >= R.revealUntil) openQ(ctx, R.idx + 1); if (R.over) ctx.publish(); return; }
      const steps = cfg.steps(R.idx), st = steps[R.step];
      const ids = ctx.repsOnline();
      const allUsed = st.accept && ids.length > 0 && ids.every(id => (S.reps[id].used || 0) >= cfg.tries);
      if (t >= R.stepEnd || allUsed) {
        if (R.step < steps.length - 1) { R.step++; enterStep(ctx); }
        else if (cfg.fallback) {                      // 아무도 완전히 못 맞히면: 가장 많이 맞힌 대표(동점이면 먼저 낸 대표)
          let best = null;
          for (const id in S.reps) { const r = S.reps[id]; if (r.run === S.run && r.best > 0 && (!best || r.best > best.best || (r.best === best.best && r.bestAt < best.bestAt))) best = { ...r, id }; }
          reveal(ctx, best, best ? best.best : 0);
        } else reveal(ctx, null);
        ctx.publish();
      }
    },
    onMsg(ctx, m) {
      const { S } = ctx, R = S.race; if (!R || R.over || R.revealUntil) return;
      const rep = S.reps[m.id]; if (!rep || rep.run !== S.run) return;
      if (m.q !== R.idx || m.step !== R.step) return;                 // 지난 문제·단계에 보낸 답은 무시
      const st = cfg.steps(R.idx)[R.step]; if (!st.accept) return;
      if ((rep.used || 0) >= cfg.tries) return;
      if (m.k === 'pass') { rep.used = cfg.tries; rep.last = 'pass'; ctx.publish(); return; }
      if (m.k !== 'answer' || ctx.now() < (rep.lock || 0)) return;
      const ok = cfg.judge(R.idx, m.val, S);
      rep.last = ok ? 'ok' : 'wrong';
      if (!ok && cfg.score) { const sc = cfg.score(R.idx, m.val); if (sc > (rep.best || 0)) { rep.best = sc; rep.bestAt = ctx.now(); } }
      if (ok) { reveal(ctx, { ...rep, id: m.id }); ctx.publish(); return; }
      rep.used = (rep.used || 0) + 1;
      rep.lock = rep.used < cfg.tries ? ctx.now() + cfg.lockMs : 0;
      ctx.publish();
    },
    skip(ctx) {
      const R = ctx.S.race; if (!R || R.over) return;
      if (R.revealUntil) openQ(ctx, R.idx + 1); else reveal(ctx, null);
    }
  };
}
// 대표 화면 공통: 지금 내 기회·대기 상태
function raceMe(id, tries, lockMs) {
  const R = S.race || {}, me = S.reps[id] || {};
  const lockLeft = Math.max(0, (me.lock || 0) - hostNow());
  return { R, me, used: me.used || 0, lockLeft, done: (me.used || 0) >= tries, lockPct: lockLeft / lockMs * 100 };
}

// =====================================================================
//  시작
// =====================================================================
function boot() {
  const role = params.get('role');
  if (!role) { $('setup').classList.remove('hide'); return setupScreen(); }
  if (role === 'host') runHost();
  else if (role === 'board') runBoard(+params.get('cls') || 1);
  else if (role === 'rep') runRep(+params.get('cls') || 1, +params.get('seat') || 1);
}
function setupScreen() {
  for (let c = 1; c <= EV.CLASSES; c++) { $('sCls').add(new Option(c + '반', c)); $('sBoard').add(new Option(c + '반', c)); }
  for (let n = 1; n <= EV.SEATS; n++) $('sSeat').add(new Option(n + '번 자리', n));
  try { const last = JSON.parse(localStorage.getItem('devilsplan-seat') || 'null'); if (last) { $('sCls').value = last.cls; $('sSeat').value = last.seat; } } catch (e) {}
  $('dbUrl').value = dbUrl; connBadge($('sConn'));
  $('saveDb').onclick = () => { try { localStorage.setItem(DB_KEY, $('dbUrl').value.trim()); } catch (e) {} location.reload(); };
  const go = (role, extra) => { location.search = new URLSearchParams({ role, ...extra }).toString(); };
  $('goHost').onclick = () => go('host');
  $('goBoard').onclick = () => go('board', { cls: $('sBoard').value });
  $('goRep').onclick = () => { try { localStorage.setItem('devilsplan-seat', JSON.stringify({ cls: $('sCls').value, seat: $('sSeat').value })); } catch (e) {} go('rep', { cls: $('sCls').value, seat: $('sSeat').value }); };
}
