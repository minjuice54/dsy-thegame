// =====================================================================
//  인지영역 · 만국기 (반별 합산, 동시 진행)
//  국기가 전자칠판과 대표 크롬북에 동시에 지나가고, 28명이 같은 라운드를 각자 푼다.
//  라운드 점수 = 맞힌 비율 × 100 + (다 맞히면) 속도 보너스 최대 25. 반 점수 = 대표 4명 합계.
// =====================================================================
(() => {
const GROUPS = [
  ['it', 'ie', 'mx', 'ci'], ['id', 'mc', 'pl'], ['ro', 'td', 'md'], ['nl', 'lu', 'ru', 'fr'],
  ['no', 'is', 'dk', 'se', 'fi'], ['de', 'be'], ['au', 'nz'], ['jp', 'bd', 'pw'],
  ['co', 'ec', 've'], ['in', 'ne'], ['gh', 'bo', 'lt', 'et'], ['at', 'lv'],
  ['us', 'lr', 'my'], ['gr', 'uy', 'ar'], ['tr', 'tn'], ['ye', 'eg', 'sy', 'iq'],
  ['ee', 'bg', 'hu'], ['sn', 'ml', 'cm', 'gn']
];
const SINGLES = ['kr', 'ca', 'br', 'cn', 'vn', 'ch', 'gb', 'za', 'jm', 'ke', 'pk', 'sa', 'ua'];
const ALL = [...GROUPS.flat(), ...SINGLES];
const groupOf = c => GROUPS.find(g => g.includes(c));


function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// 문제 만들기: 외울 국기, 그중 보기에 넣을 정답, 함정, 나머지
function makeRound(seed, lv) {
  const r = rng(seed);
  // 정답은 함정 짝이 있는 국기 위주로 (함정이 성립하도록)
  const grouped = shuffle(GROUPS.filter(g => g.length >= 2), r);
  const answers = [];
  for (const g of grouped) { if (answers.length >= lv.need) break; answers.push(shuffle(g, r)[0]); }
  const usedGroups = new Set(answers.map(groupOf));
  // 외우는 국기 = 정답 + 보기에 안 나오는 국기 (서로 다른 묶음에서)
  const restPool = shuffle(ALL.filter(c => !answers.includes(c) && !usedGroups.has(groupOf(c))), r);
  const shownOnly = [];
  for (const c of restPool) {
    if (shownOnly.length >= lv.show - lv.need) break;
    const g = groupOf(c);
    if (g && shownOnly.some(x => groupOf(x) === g)) continue;
    shownOnly.push(c);
  }
  const shown = shuffle([...answers, ...shownOnly], r);
  // 함정: 정답과 같은 묶음의 다른 국기
  const traps = [];
  for (const a of shuffle(answers, r)) for (const c of shuffle(groupOf(a), r)) {
    if (traps.length >= lv.traps) break;
    if (c !== a && !shown.includes(c) && !traps.includes(c)) traps.push(c);
  }
  // 나머지 보기: 외운 적 없는 국기로 채우기
  const fill = shuffle(ALL.filter(c => !shown.includes(c) && !traps.includes(c) && !usedGroups.has(groupOf(c))), r).slice(0, lv.opts - lv.need - traps.length);
  const options = shuffle([...answers, ...traps, ...fill], r);
  return { shown, answers, options, lv };
}

const FAST = params.has('fast');
const SEED = 20261216, PICK_MS = FAST ? 6000 : 30000, FLAG_MS = FAST ? 300 : 1500, COUNT_MS = FAST ? 600 : 1800, END_MS = 900, RESULT_MS = FAST ? 1500 : 4000, BASE = 100, SPEED = 25;
// 10분 동안 이어서 하는 라운드 (점점 어렵게). 한 라운드 약 45초
const LV = [
  { show: 4, need: 4, opts: 12, traps: 1 }, { show: 4, need: 4, opts: 16, traps: 2 }, { show: 5, need: 5, opts: 16, traps: 2 },
  { show: 5, need: 4, opts: 16, traps: 3 }, { show: 6, need: 4, opts: 16, traps: 3 }, { show: 6, need: 5, opts: 16, traps: 3 },
  { show: 6, need: 5, opts: 20, traps: 3 }, { show: 7, need: 5, opts: 20, traps: 3 }, { show: 7, need: 5, opts: 20, traps: 4 },
  { show: 7, need: 6, opts: 20, traps: 4 }, { show: 8, need: 5, opts: 20, traps: 4 }, { show: 8, need: 6, opts: 20, traps: 4 },
  { show: 8, need: 6, opts: 20, traps: 5 }, { show: 9, need: 6, opts: 20, traps: 5 }, { show: 9, need: 6, opts: 20, traps: 5 }
];
const ROUNDS = LV.map((lv, i) => makeRound(SEED + i * 13, lv));
const showMs = R => COUNT_MS + R.shown.length * FLAG_MS + END_MS;
const FLAG = c => window.FLAG_DATA[c];

// ---------- 진행자: 라운드 = 보기(국기 지나감) → 고르기(30초) → 결과 ----------
const host = {
  start(ctx) { ctx.S.race = { idx: -1, step: 0, stepEnd: 0, revealUntil: 0, hold: true, subs: {} }; this.open(ctx, 0); },
  open(ctx, i) {
    const F = ctx.S.race;
    if (i >= ROUNDS.length || (ctx.S.gameEnd && ctx.now() >= ctx.S.gameEnd)) { F.over = true; F.hold = false; return; }
    Object.assign(F, { idx: i, step: 0, stepEnd: ctx.now() + showMs(ROUNDS[i]), subs: {}, hold: true });
  },
  tick(ctx) {
    const F = ctx.S.race; if (!F || F.over || ctx.now() < F.stepEnd) return;
    if (F.step === 0) { F.step = 1; F.stepEnd = ctx.now() + PICK_MS + 1200; }        // 1.2초는 늦게 도착한 답 받아 주기
    else if (F.step === 1) { F.step = 2; F.stepEnd = ctx.now() + RESULT_MS; ctx.feed(`${F.idx + 1}라운드 끝 · 제출 ${Object.keys(F.subs).length}명`); }
    else this.open(ctx, F.idx + 1);
    ctx.publish();
  },
  onMsg(ctx, m) {
    const F = ctx.S.race, S = ctx.S; if (!F || F.step !== 1 || m.k !== 'answer' || m.q !== F.idx) return;
    const rep = S.reps[m.id]; if (!rep || rep.run !== S.run || F.subs[m.id] != null) return;
    let picks = []; try { picks = JSON.parse(m.val); } catch (e) {}
    const R = ROUNDS[F.idx], hits = picks.filter(c => R.answers.includes(c)).length;
    const left = Math.max(0, F.stepEnd - 1200 - ctx.now());
    const score = Math.round(hits / R.lv.need * BASE) + (hits === R.lv.need ? Math.round(SPEED * left / PICK_MS) : 0);
    F.subs[m.id] = score; ctx.award(rep.cls, score);
    ctx.publish();
  },
  skip(ctx) { const F = ctx.S.race; if (F && !F.over) { F.stepEnd = ctx.now(); this.tick(ctx); } }
};

// ---------- 화면 ----------
function bigFlag(el) {                          // 보기 단계: 지금 지나가는 국기
  const F = S.race, R = ROUNDS[F.idx], t = showMs(R) - (F.stepEnd - hostNow());
  const k = Math.floor((t - COUNT_MS) / FLAG_MS);
  const img = el.querySelector('img'), msg = el.querySelector('.flapMsg'), dots = el.querySelector('.dots');
  let txt = '';
  if (t < COUNT_MS) txt = String(3 - Math.floor(t / (COUNT_MS / 3)));
  else if (k >= R.shown.length) txt = '끝';
  if (txt) { img.classList.add('hide'); msg.classList.remove('hide'); msg.textContent = txt; }
  else { const src = FLAG(R.shown[k]); if (img.getAttribute('src') !== src) img.src = src; img.classList.remove('hide'); msg.classList.add('hide'); }
  dots.innerHTML = R.shown.map((_, i) => `<b class="${i <= k ? 'on' : ''}"></b>`).join('');
}
function flagGrid(el, R, sel, reveal, onPick) {
  const cols = R.lv.opts <= 12 ? 4 : R.lv.opts <= 16 ? 4 : 5;
  el.style.gridTemplateColumns = `repeat(${cols}, 1fr)`; el.innerHTML = '';
  for (const c of R.options) {
    const b = h('button', { class: 'fl' + (sel.has(c) ? ' sel' : '') + (reveal && R.answers.includes(c) ? ' ok' : '') + (reveal && sel.has(c) && !R.answers.includes(c) ? ' no' : '') }, h('img', { src: FLAG(c), alt: '' }));
    if (onPick) b.onclick = () => onPick(c, b);
    el.append(b);
  }
}
const phaseName = F => ['① 잘 보고 외우세요!', '② 앞에서 본 국기 찾기', '③ 라운드 결과'][F.step];

PLUGINS.flags = {
  host,
  hostView(el, S) {
    const F = S.race; if (!F || F.idx < 0 || !ROUNDS[F.idx]) return;
    el.append(h('div', { class: 'nowline' }, h('span', { class: 'mono' }, `라운드 ${F.idx + 1}/${ROUNDS.length}`), h('b', { class: 'ans' }, phaseName(F)),
      h('span', {}, `제출 ${Object.keys(F.subs || {}).length}명 · ${Math.max(0, Math.ceil((F.stepEnd - Date.now()) / 1000))}초`)));
  },
  board: {
    mount(el) {
      el.append(h('div', { class: 'flBoard' },
        h('div', { class: 'flStage' }, h('div', { class: 'flPhase', id: 'fPhase' }),
          h('div', { class: 'flBig', id: 'fBig' }, h('img', { class: 'hide', alt: '' }), h('div', { class: 'flapMsg' }), h('div', { class: 'dots' })),
          h('div', { class: 'flGrid hide', id: 'fGrid' })),
        h('div', { class: 'flInfo' }, h('div', { class: 'big' }, h('div', { class: 'qno mono', id: 'fNo' }), h('div', { class: 'timer mono', id: 'fTimer' }), h('div', { id: 'fSub' })))));
      this.key = '';
    },
    update(el, cls) {
      const F = S.race; if (!F || F.idx < 0 || !ROUNDS[F.idx]) return;
      const R = ROUNDS[F.idx], key = F.idx + ':' + F.step;
      $('fPhase').textContent = phaseName(F); $('fNo').textContent = `라운드 ${F.idx + 1} / ${ROUNDS.length}`;
      $('fBig').classList.toggle('hide', F.step !== 0); $('fGrid').classList.toggle('hide', F.step === 0);
      if (F.step === 0) bigFlag($('fBig'));
      else if (key !== this.key) flagGrid($('fGrid'), R, new Set(), F.step === 2);
      this.key = key;
      $('fTimer').textContent = F.step === 1 ? Math.max(0, Math.ceil((F.stepEnd - 1200 - hostNow()) / 1000)) + '초' : '';
      const mine = Object.keys(F.subs || {}).filter(id => id.startsWith(cls + '-')).length;
      const inRun = [1, 2, 3, 4].filter(n => S.reps[repId(cls, n)] && S.reps[repId(cls, n)].run === S.run).length;
      $('fSub').textContent = F.step === 0 ? `${R.shown.length}개 국기 중 ${R.lv.need}개가 보기에 나와요` : `우리 반 제출 ${mine} / ${inRun}명`;
    }
  },
  rep: {
    mount(el, id) {
      el.append(h('div', { class: 'flRep' },
        h('div', { class: 'flStage' }, h('div', { class: 'flPhase', id: 'fPhase' }),
          h('div', { class: 'flBig', id: 'fBig' }, h('img', { class: 'hide', alt: '' }), h('div', { class: 'flapMsg' }), h('div', { class: 'dots' })),
          h('div', { class: 'flGrid hide', id: 'fGrid' })),
        h('div', { class: 'panel' }, h('div', { class: 'mono mute', id: 'fNo' }), h('div', { class: 'cnt', id: 'fCnt' }), h('div', { class: 'timer mono', id: 'fTimer' }),
          h('button', { class: 'pri big-btn', id: 'fSend' }, '제출'), h('div', { class: 'stat', id: 'fStat' }))));
      this.key = ''; this.sel = new Set(); this.sent = -1;
      const submit = auto => {                        // 직접 제출은 고를 개수를 다 채워야만 (시간이 끝나면 고른 만큼 자동 제출)
        const F = S.race; if (!F || F.step !== 1 || this.sent === F.idx) return;
        if (!auto && this.sel.size !== ROUNDS[F.idx].lv.need) return;
        T.send({ k: 'answer', id, q: F.idx, step: 1, val: JSON.stringify([...this.sel]) }); this.sent = F.idx; this.update(el, id);
      };
      this.submit = submit;
      $('fSend').onclick = () => submit(false);
    },
    update(el, id) {
      const F = S.race; if (!F || F.idx < 0 || !ROUNDS[F.idx]) return;
      const R = ROUNDS[F.idx], key = F.idx + ':' + F.step;
      if (key !== this.key) {
        if (F.step === 0) this.sel = new Set();
        if (F.step >= 1) flagGrid($('fGrid'), R, this.sel, false, F.step === 1 ? (c, b) => {
          if (this.sent === F.idx || S.race.step !== 1) return;
          if (this.sel.has(c)) this.sel.delete(c); else if (this.sel.size < R.lv.need) this.sel.add(c);
          b.classList.toggle('sel', this.sel.has(c)); this.update(el, id);
        } : null);
        this.key = key;
      }
      $('fPhase').textContent = phaseName(F); $('fNo').textContent = `라운드 ${F.idx + 1} / ${ROUNDS.length}`;
      $('fBig').classList.toggle('hide', F.step !== 0); $('fGrid').classList.toggle('hide', F.step === 0);
      if (F.step === 0) bigFlag($('fBig'));
      const left = F.stepEnd - 1200 - hostNow();
      if (F.step === 1 && left <= 0 && this.sent !== F.idx) this.submit(true);          // 시간이 끝나면 고른 만큼 자동 제출
      $('fTimer').textContent = F.step === 1 ? Math.max(0, Math.ceil(left / 1000)) + '초' : '';
      $('fCnt').textContent = F.step === 1 ? `고른 국기 ${this.sel.size} / ${R.lv.need}` : '';
      const sent = this.sent === F.idx;
      $('fSend').disabled = F.step !== 1 || sent || this.sel.size !== R.lv.need;
      $('fGrid').classList.toggle('locked', sent);
      $('fStat').innerHTML = F.step === 0 ? '국기를 잘 보고 외워요!' : F.step === 2 ? '제출 완료! 다음 라운드를 준비해요.' : sent ? '<b>제출 완료!</b> 다른 대표를 기다려요.' : this.sel.size < R.lv.need ? `본 국기를 <b>${R.lv.need}개</b> 다 골라야 제출할 수 있어요. (<b>${R.lv.need - this.sel.size}개</b> 더)` : '다 골랐어요! <b>제출</b>을 눌러요. 빨리 다 맞히면 보너스!';
    }
  }
};
})();
