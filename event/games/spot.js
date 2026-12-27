// =====================================================================
//  관찰영역 · 달라진 그림 찾기 (선착순)
//  60초 외우기 → 암실 6.9초(커튼 닫힘 0.8 + 닫힌 채 5 + 걷힘 1.1) → 120초 찾기. 5군데를 모두 맞게 표시해 먼저 제출한 세 반이 30·20·10점.
//  2번 기회, 틀리면 맞은 표시는 초록 ✓로 남고 틀린 표시는 지워짐, 10초 대기. 등수에 못 든 반은 찾은 개수 × 2점.
// =====================================================================
(() => {
const SPOT_SCENES = ["03_rep1_round1_classroom_front", "04_rep1_round2_cafeteria", "05_rep1_round3_science_lab", "06_rep2_round1_library", "07_rep2_round2_music_room", "08_rep2_round3_art_room", "09_rep3_round1_nurse_office", "10_rep3_round2_sports_storage", "11_rep3_round3_broadcast_room", "12_rep4_round1_faculty_office", "13_rep4_round2_hallway", "14_rep4_round3_school_garden"];
const SPOT_HITS = {"03_rep1_round1_classroom_front": [{"x": 0.6459, "y": 0.101, "r": 0.0467, "what": "스피커 사라짐"}, {"x": 0.3289, "y": 0.7524, "r": 0.0586, "what": "노란 가방 → 하늘색"}, {"x": 0.148, "y": 0.635, "r": 0.0434, "what": "빨간 북 → 파란 북"}, {"x": 0.7416, "y": 0.7577, "r": 0.0478, "what": "물뿌리개 방향 바뀜"}, {"x": 0.4148, "y": 0.602, "r": 0.0338, "what": "머그컵 사라짐"}], "04_rep1_round2_cafeteria": [{"x": 0.7733, "y": 0.1456, "r": 0.0508, "what": "조리모 사라짐"}, {"x": 0.2653, "y": 0.2922, "r": 0.0688, "what": "노란 앞치마 → 파랑"}, {"x": 0.1435, "y": 0.5367, "r": 0.0419, "what": "빨간 주전자 → 초록"}, {"x": 0.7294, "y": 0.4373, "r": 0.032, "what": "비누통 사라짐"}, {"x": 0.7557, "y": 0.8289, "r": 0.049, "what": "파란 우유팩 → 빨강"}], "05_rep1_round3_science_lab": [{"x": 0.1376, "y": 0.1461, "r": 0.0434, "what": "빨간 자석 → 초록"}, {"x": 0.9569, "y": 0.0786, "r": 0.0467, "what": "모래시계 사라짐"}, {"x": 0.631, "y": 0.4166, "r": 0.0365, "what": "물고기 방향 바뀜"}, {"x": 0.2377, "y": 0.6615, "r": 0.0374, "what": "분홍 플라스크 → 초록"}, {"x": 0.6788, "y": 0.7662, "r": 0.0413, "what": "깔때기 사라짐"}], "06_rep2_round1_library": [{"x": 0.3185, "y": 0.1089, "r": 0.0505, "what": "돛단배 사라짐"}, {"x": 0.561, "y": 0.0978, "r": 0.0586, "what": "망원경 방향 바뀜"}, {"x": 0.1555, "y": 0.7306, "r": 0.1136, "what": "파란 소파 → 분홍"}, {"x": 0.7506, "y": 0.7359, "r": 0.0763, "what": "파란 반납함 → 빨강"}, {"x": 0.8541, "y": 0.0925, "r": 0.0562, "what": "벽시계 사라짐"}], "07_rep2_round2_music_room": [{"x": 0.6184, "y": 0.314, "r": 0.0392, "what": "토끼 인형 사라짐"}, {"x": 0.5422, "y": 0.5967, "r": 0.0786, "what": "빨간 의자 → 초록"}, {"x": 0.7497, "y": 0.5473, "r": 0.0469, "what": "빨간 작은북 → 파랑"}, {"x": 0.6992, "y": 0.9102, "r": 0.0532, "what": "노란 카주 → 빨강"}, {"x": 0.5263, "y": 0.9139, "r": 0.0407, "what": "소리굽쇠 사라짐"}], "08_rep2_round3_art_room": [{"x": 0.4713, "y": 0.4458, "r": 0.0763, "what": "관절 인형 사라짐"}, {"x": 0.7192, "y": 0.5234, "r": 0.1151, "what": "파란 앞치마 → 빨강"}, {"x": 0.244, "y": 0.4309, "r": 0.0846, "what": "석고상 방향 바뀜"}, {"x": 0.8119, "y": 0.3847, "r": 0.0359, "what": "빨간 물감통 → 초록"}, {"x": 0.5616, "y": 0.9208, "r": 0.0329, "what": "연필깎이 사라짐"}], "09_rep3_round1_nurse_office": [{"x": 0.2183, "y": 0.0946, "r": 0.0556, "what": "벽시계 사라짐"}, {"x": 0.7022, "y": 0.0956, "r": 0.0562, "what": "빨간 구급함 → 파랑"}, {"x": 0.2931, "y": 0.8571, "r": 0.0526, "what": "체온계 방향 바뀜"}, {"x": 0.1779, "y": 0.8491, "r": 0.0374, "what": "분홍 컵 → 초록"}, {"x": 0.503, "y": 0.8342, "r": 0.0359, "what": "붕대 사라짐"}], "10_rep3_round2_sports_storage": [{"x": 0.2796, "y": 0.3863, "r": 0.0511, "what": "트로피 사라짐"}, {"x": 0.4895, "y": 0.2019, "r": 0.0718, "what": "초록 줄넘기 → 보라"}, {"x": 0.3562, "y": 0.4107, "r": 0.0434, "what": "호루라기 방향 바뀜"}, {"x": 0.2796, "y": 0.6589, "r": 0.0568, "what": "빨간 콘 → 초록"}, {"x": 0.6525, "y": 0.2577, "r": 0.0374, "what": "셔틀콕 사라짐"}], "11_rep3_round3_broadcast_room": [{"x": 0.1519, "y": 0.1132, "r": 0.0514, "what": "라디오 사라짐"}, {"x": 0.6702, "y": 0.602, "r": 0.0344, "what": "노란 머그컵 → 파랑"}, {"x": 0.1549, "y": 0.5313, "r": 0.0472, "what": "확성기 방향 바뀜"}, {"x": 0.2952, "y": 0.8634, "r": 0.0733, "what": "파란 가방 → 분홍"}, {"x": 0.9614, "y": 0.0829, "r": 0.0407, "what": "별 조명 사라짐"}], "12_rep4_round1_faculty_office": [{"x": 0.945, "y": 0.2843, "r": 0.0493, "what": "곰 인형 사라짐"}, {"x": 0.3002, "y": 0.8486, "r": 0.0538, "what": "스테이플러 방향 바뀜"}, {"x": 0.2321, "y": 0.9368, "r": 0.038, "what": "풀 사라짐"}, {"x": 0.2258, "y": 0.6695, "r": 0.0703, "what": "파란 책 → 빨강"}, {"x": 0.5508, "y": 0.8847, "r": 0.0425, "what": "분홍 메모지 → 초록"}], "13_rep4_round2_hallway": [{"x": 0.1214, "y": 0.2205, "r": 0.0344, "what": "비상벨 사라짐"}, {"x": 0.2563, "y": 0.7375, "r": 0.0577, "what": "파란 가방 → 분홍"}, {"x": 0.6645, "y": 0.8927, "r": 0.0724, "what": "스케이트보드 방향 바뀜"}, {"x": 0.4803, "y": 0.3023, "r": 0.0475, "what": "토끼 인형 사라짐"}, {"x": 0.8762, "y": 0.5802, "r": 0.0622, "what": "초록 분리수거함 → 보라"}], "14_rep4_round3_school_garden": [{"x": 0.1414, "y": 0.3815, "r": 0.0469, "what": "새집 빨간 지붕 → 파랑"}, {"x": 0.5891, "y": 0.6392, "r": 0.0517, "what": "바람개비 방향 바뀜"}, {"x": 0.8592, "y": 0.8491, "r": 0.0428, "what": "축구공 사라짐"}, {"x": 0.378, "y": 0.4979, "r": 0.0499, "what": "노란 쓰레기통 → 초록"}, {"x": 0.9629, "y": 0.6536, "r": 0.0478, "what": "주황 콘 → 파랑"}]};
// 장면 순서: 쉬운 것부터 섞어서 (반별·대표별 구분 없이 28명이 같은 장면)
const ORDER = [0, 3, 6, 9, 1, 4, 7, 10, 2, 5, 8, 11].map(i => SPOT_SCENES[i]);
const FAST = params.has('fast');                        // 시험용: 시간 짧게
const TRIES = 2, LOCK_MS = FAST ? 3000 : 10000, MEM_MS = FAST ? 3000 : 60000, DARK_MS = FAST ? 2400 : 6900, FIND_MS = FAST ? 30000 : 120000, MAX_MARKS = 5, AR = 941 / 1672;
const CURTAIN_MS = 800, OPEN_MS = 1100, GRACE_MS = 1500, REVEAL_MS = FAST ? 3000 : 10000;   // 커튼 닫힘·열림 0.8초, 시간 끝난 뒤 자동 제출 받아 주기, 정답 공개 10초
const IMG = (name, ab) => `assets/spot/${name}_${ab}.webp`;
const STEPS = [{ ms: MEM_MS, accept: false, label: '외우기' }, { ms: DARK_MS, accept: false, label: '암실' }, { ms: FIND_MS + GRACE_MS, accept: true, reset: true, label: '찾기' }];

// 채점: 표시 하나는 정답 하나에만 (가장 가까운 정답부터). 5군데 모두 찾아야 정답
function score(i, val) { try { const m = JSON.parse(val); return Array.isArray(m) && m.length <= MAX_MARKS ? grade(ORDER[i], m.map(p => ({ x: +p.x, y: +p.y }))) : 0; } catch (e) { return 0; } }
function grade(name, marks) { return matchMarks(name, marks).size; }
function matchMarks(name, marks) {   // 정답과 짝지어진 표시 번호들
  const hs = SPOT_HITS[name], pairs = [];
  marks.forEach((m, mi) => hs.forEach((hh, hi) => { const d = Math.hypot(m.x - hh.x, (m.y - hh.y) * AR); if (d <= hh.r) pairs.push({ mi, hi, d }); }));
  pairs.sort((a, b) => a.d - b.d);
  const used = new Set(), mUsed = new Set();
  pairs.forEach(p => { if (!used.has(p.hi) && !mUsed.has(p.mi)) { used.add(p.hi); mUsed.add(p.mi); } });
  return mUsed;
}
function feedback(i, val) { try { const m = JSON.parse(val); const ok = matchMarks(ORDER[i], m.map(p => ({ x: +p.x, y: +p.y }))); return m.map((_, k) => ok.has(k)); } catch (e) { return []; } }
const host = raceHost({
  count: () => ORDER.length,
  steps: () => STEPS,
  tries: TRIES, lockMs: LOCK_MS,
  judge: (i, val) => score(i, val) === 5,
  score: (i, val) => score(i, val),                  // 대표마다 가장 많이 찾은 개수를 기억
  places: 3, placePts: [30, 20, 10], revealMs: REVEAL_MS,
  partialPts: n => n * 2,                            // 등수에 못 든 반: 찾은 개수 × 2점 (최대 4곳 8점)
  feedback,
  answer: () => '정답 공개'
});

// 사진 한 장 + 표시/정답 원을 그리는 틀
function picBox(box) {
  const wrap = h('div', { class: 'spotPic' }, h('img', { alt: '' }),
    h('div', { class: 'curtain' }, h('div', { class: 'cL' }), h('div', { class: 'cR' }), h('div', { class: 'cTxt' }, h('b', {}, '암 실'), h('span', {}, '커튼이 열리면 달라진 그림!'))));
  box.append(wrap);
  const img = wrap.querySelector('img');
  const fit = () => { const W = box.clientWidth, H = box.clientHeight; const w = Math.floor(Math.min(W, H / AR)); wrap.style.width = w + 'px'; wrap.style.height = Math.floor(w * AR) + 'px'; };
  fit(); new ResizeObserver(fit).observe(box);
  return {
    wrap, img,
    src(s) { if (!img.src.endsWith(s)) img.src = s; },
    curtain(shut) { wrap.classList.toggle('shut', shut); },
    marks(list, bad) { wrap.querySelectorAll('.mark').forEach(n => n.remove()); const put = (m, cl) => { const d = h('div', { class: 'mark' + cl }); d.style.left = (m.x * 100) + '%'; d.style.top = (m.y * 100) + '%'; wrap.append(d); }; list.forEach(m => put(m, m.ok ? ' ok' : '')); (bad || []).forEach(m => put(m, ' bad')); },
    answers(name, on) {
      wrap.querySelectorAll('.ans').forEach(n => n.remove()); if (!on) return;
      SPOT_HITS[name].forEach(hh => { const c = h('div', { class: 'ans' }, h('span', {}, hh.what)); c.style.left = ((hh.x - hh.r) * 100) + '%'; c.style.top = ((hh.y - hh.r / AR) * 100) + '%'; c.style.width = (hh.r * 200) + '%'; c.style.height = (hh.r / AR * 200) + '%'; wrap.append(c); });
    }
  };
}
function sceneState(R) {                  // 지금 보여줄 사진과 커튼
  const name = ORDER[R.idx];
  if (R.revealUntil) return { name, ab: 'B', shut: false, ans: true };
  if (R.step === 0) return { name, ab: 'A', shut: false, ans: false };
  if (R.step === 1) {                       // 0.8초 동안 커튼이 닫히고, 닫힌 뒤 그림을 바꾸고, 끝나기 0.8초 전에 열린다
    const left = R.stepEnd - hostNow(), gone = DARK_MS - left;
    return { name, ab: gone < CURTAIN_MS ? 'A' : 'B', shut: left > OPEN_MS, ans: false };      // 끝나기 1.1초 전부터 커튼이 양옆으로 걷힌다
  }
  return { name, ab: 'B', shut: false, ans: false };
}
const findLeft = R => R.stepEnd - GRACE_MS - hostNow();
const stepLabel = R => R.revealUntil ? '정답 공개' : STEPS[R.step].label;
const preload = () => ORDER.forEach(n => ['A', 'B'].forEach(ab => { const i = new Image(); i.src = IMG(n, ab); }));

PLUGINS.spot = {
  host,
  banner: true,
  maxTries: () => TRIES,
  hostView(el, S) {
    const R = S.race; if (!R || !ORDER[R.idx]) return;
    el.append(h('div', { class: 'nowline' }, h('span', { class: 'mono' }, `장면 ${R.idx + 1}/${ORDER.length}`), h('b', { class: 'ans' }, stepLabel(R)),
      h('span', {}, R.revealUntil ? '' : `남은 시간 ${Math.max(0, Math.ceil((R.stepEnd - Date.now()) / 1000))}초`)));
    el.append(h('div', { class: 'hintline' }, ...SPOT_HITS[ORDER[R.idx]].map(x => h('span', { class: 'on' }, x.what))));
  },
  board: {
    mount(el) {
      preload();
      el.append(h('div', { class: 'spotBoard' }, h('div', { class: 'spotStage', id: 'sStage' }),
        h('div', { class: 'spotInfo' }, h('div', { class: 'big' }, h('div', { class: 'phase', id: 'sPhase' }), h('div', { class: 'qno mono', id: 'sNo' }), h('div', { class: 'timer mono', id: 'sTimer' }), h('div', { id: 'sLeft' })),
          h('div', { class: 'big' }, h('h3', {}, '맞힌 사람'), h('div', { class: 'feed', id: 'sFeed' })))));
      this.pic = picBox($('sStage')); this.key = '';
    },
    update() {
      const R = S.race; if (!R || !ORDER[R.idx]) return;
      const st = sceneState(R), key = R.idx + ':' + R.step + ':' + st.ab + ':' + !!R.revealUntil;
      this.pic.curtain(st.shut);
      if (key !== this.key) { this.pic.src(IMG(st.name, st.ab)); this.pic.answers(st.name, st.ans); this.key = key; }
      $('sPhase').textContent = { 0: '① 잘 보고 외우세요', 1: '② 암실', 2: '③ 달라진 곳 찾기' }[R.revealUntil ? -1 : R.step] || '정답 공개';
      $('sNo').textContent = `장면 ${R.idx + 1} / ${ORDER.length}`;
      $('sTimer').textContent = R.revealUntil ? '--' : (S.paused ? '일시정지' : Math.max(0, Math.ceil((R.step === 2 ? findLeft(R) : R.stepEnd - hostNow()) / 1000)) + '초');
      const ids = (S.online || []).filter(id => /^\d+-\d+$/.test(id) && S.reps[id] && S.reps[id].run === S.run);
      $('sLeft').textContent = R.step === 2 && !R.revealUntil ? `기회가 남은 대표 ${ids.filter(id => (S.reps[id].used || 0) < TRIES).length}명 / ${ids.length}명` : '';
      $('sFeed').innerHTML = S.feed.slice(0, 6).map(f => esc(f.text)).join('<br>') || '아직 없어요';
    }
  },
  rep: {
    mount(el, id) {
      preload();
      el.append(h('div', { class: 'spotRep' }, h('div', { class: 'spotStage', id: 'sStage' }),
        h('div', { class: 'panel' }, h('div', { class: 'phase', id: 'sPhase' }), h('div', { class: 'mono mute', id: 'sNo' }), h('div', { class: 'chances', id: 'sCh' }),
          h('div', { class: 'markcnt', id: 'sCnt' }),
          h('button', { class: 'pri big-btn', id: 'sSend' }, '제출하기 (5군데)'), h('button', { id: 'sClear' }, '표시 모두 지우기'),
          h('div', { class: 'lockbar' }, h('div', { id: 'sLock' })), h('div', { class: 'stat', id: 'sStat' }))));
      this.pic = picBox($('sStage')); this.key = ''; this.marks = []; this.pending = 0; this.lastUsed = -1; this.lastQ = -1;
      this.pic.wrap.addEventListener('pointerdown', e => {
        const R = S.race; if (!R || R.step !== 2 || R.revealUntil) return;
        const r = this.pic.wrap.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        const near = this.marks.findIndex(m => Math.hypot((m.x - x) * r.width, (m.y - y) * r.height) < 26);
        if (near >= 0) { if (!this.marks[near].ok) this.marks.splice(near, 1); } else if (this.marks.length < MAX_MARKS) this.marks.push({ x: +x.toFixed(4), y: +y.toFixed(4) });
        this.pic.marks(this.marks); this.update(el, id);
      });
      $('sClear').onclick = () => { this.marks = this.marks.filter(m => m.ok); this.pic.marks(this.marks); this.update(el, id); };
      $('sSend').onclick = () => {
        const R = S.race; if (!R || R.step !== 2 || R.revealUntil || S.paused || this.marks.length < MAX_MARKS) return;
        this.sent = this.marks.slice(); T.send({ k: 'answer', id, q: R.idx, step: 2, val: JSON.stringify(this.marks.map(m => ({ x: m.x, y: m.y }))) }); this.pending = Date.now() + 4000; this.update(el, id);
      };
    },
    update(el, id) {
      const R = S.race; if (!R || !ORDER[R.idx]) return;
      const st = sceneState(R), key = R.idx + ':' + R.step + ':' + st.ab + ':' + !!R.revealUntil;
      if (R.idx !== this.lastQ) { this.marks = []; this.fbN = 0; }
      const fb = (S.reps[id] || {}).fb;                   // 틀린 제출 결과: 맞은 표시는 초록 ✓로 고정, 틀린 표시는 빨갛게 깜빡이고 지움
      if (fb && fb.q === R.idx && fb.n !== this.fbN && this.sent) {
        this.fbN = fb.n; const sent = this.sent;
        const bad = sent.filter((m, k) => !fb.marks[k]);
        this.marks = sent.filter((m, k) => fb.marks[k]).map(m => ({ x: m.x, y: m.y, ok: true }));
        this.lastFb = { good: this.marks.length, bad: bad.length };
        this.pic.marks(this.marks, bad);
      }
      this.pic.curtain(st.shut);
      if (key !== this.key) { this.pic.src(IMG(st.name, st.ab)); this.pic.answers(st.name, st.ans); this.pic.marks(R.step === 2 || R.revealUntil ? this.marks : []); this.key = key; }
      const m = raceMe(id, TRIES, LOCK_MS);
      if (R.idx !== this.lastQ || m.used !== this.lastUsed) this.pending = 0;
      this.lastQ = R.idx; this.lastUsed = m.used;
      $('sPhase').textContent = R.revealUntil ? '정답 공개' : { 0: '① 잘 보고 외우세요', 1: '② 암실', 2: '③ 달라진 곳 찾기' }[R.step];
      $('sNo').textContent = `장면 ${R.idx + 1} / ${ORDER.length} · ${R.revealUntil ? '' : Math.max(0, Math.ceil((R.step === 2 ? findLeft(R) : R.stepEnd - hostNow()) / 1000)) + '초'}`;
      // 찾기 시간이 끝나면 표시한 만큼 자동 제출 (아무도 다 못 찾으면 많이 찾은 순으로 1등)
      if (R.step === 2 && !R.revealUntil && findLeft(R) <= 0 && this.autoQ !== R.idx && this.marks.length && !m.done && m.lockLeft <= 0) {
        this.autoQ = R.idx; this.sent = this.marks.slice(); T.send({ k: 'answer', id, q: R.idx, step: 2, val: JSON.stringify(this.marks.map(m => ({ x: m.x, y: m.y }))), auto: true });
      }
      const ch = $('sCh'); ch.innerHTML = '<span>제출 기회</span>';
      for (let i = 0; i < TRIES; i++) ch.append(h('i', { class: i < m.used ? 'used' : '' }));
      $('sCnt').innerHTML = '표시 ' + this.marks.length + ' / 5 ' + Array.from({ length: 5 }, (_, i) => `<i class="${i < this.marks.length ? 'on' : ''}"></i>`).join('');
      const waiting = Date.now() < this.pending, finding = R.step === 2 && !R.revealUntil && findLeft(R) > 0;
      const can = finding && !S.paused && !m.done && m.lockLeft <= 0 && !waiting;
      $('sSend').disabled = !can || this.marks.length < MAX_MARKS; $('sClear').disabled = !finding;
      this.pic.wrap.classList.toggle('find', finding);
      $('sLock').style.width = m.lockPct + '%';
      let s;
      if (R.revealUntil) s = '노란 동그라미가 정답이에요. 내가 표시한 ✓와 비교해 보세요!';
      else if (R.step === 0) s = '물건의 색, 위치, 방향을 잘 기억해요.';
      else if (R.step === 1) s = '암실! 커튼이 열리면 달라진 곳을 찾아요.';
      else if (findLeft(R) <= 0) s = '시간 끝! 표시한 만큼 자동으로 제출했어요.';
      else if (S.paused) s = '잠시 멈췄어요.';
      else if (waiting) s = '제출했어요. 확인 중…';
      else if (m.ok) s = '🎉 정답! 다른 반이 맞힐 때까지 기다려요.';
      else if (m.done) s = '이 장면의 기회를 다 썼어요. 다음 장면을 기다려요.';
      else if (m.lockLeft > 0) s = `${this.lastFb ? `<b style="color:#2ecc71">${this.lastFb.good}곳 맞음</b> · <b style="color:#ff6b81">${this.lastFb.bad}곳 틀림</b><br>` : ''}초록 ✓는 그대로 두고, 나머지를 다시 찾아요. <b>${Math.ceil(m.lockLeft / 1000)}초</b> 뒤에 다시 제출할 수 있어요.`;
      else s = this.marks.length < 5 ? '달라진 곳을 눌러 ✓ 표시 (다시 누르면 지워져요). 5개를 다 표시하면 제출할 수 있어요.' : (m.used === 1 ? '마지막 기회예요. 확실할 때 제출해요!' : '5군데 다 표시했어요. 제출해요!');
      $('sStat').innerHTML = s;
    }
  }
};
})();
