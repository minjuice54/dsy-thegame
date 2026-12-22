// =====================================================================
//  추리영역 · 머토쿠 (선착순)
//  머토쿠 화면(games/murdoku.html)을 선착순 모드로 불러 쓴다.
//  인물·증거물 위치와 범인이 모두 맞아야 정답. 2번 기회, 틀리면 20초 대기. 일반 사건 2분, 보스 사건 3분.
//  사건마다 먼저 맞힌 세 반이 3·2·1점, 세 번째 반이 맞히면 바로 다음 사건.
// =====================================================================
(() => {
const FAST = params.has('fast');
const N_CASES = 10, TRIES = 2, LOCK_MS = FAST ? 3000 : 20000;
const isBoss = k => k % 5 === 4;
const caseMs = k => FAST ? 20000 : (isBoss(k) ? 180000 : 120000);
const SRC = '../games/murdoku.html?race=1';

const host = raceHost({
  count: () => N_CASES,
  steps: k => [{ ms: caseMs(k), accept: true, reset: true }],
  tries: TRIES, lockMs: LOCK_MS,
  judge: (i, val) => val === 'ok',
  places: 3, placePts: [3, 2, 1], revealMs: FAST ? 3000 : 10000,
  answer: () => '정답 공개'
});

function frame(box, view) {
  const f = h('iframe', { src: SRC + (view ? '&view=1' : ''), class: 'mdFrame', allow: 'fullscreen' });
  box.append(f); return f;
}
const send = (f, msg) => { try { f.contentWindow.postMessage(msg, '*'); } catch (e) {} };

PLUGINS.murdoku = {
  host,
  banner: true,                                  // 정답 공개 때 판(범인·배치)이 보이도록 위쪽 띠로
  maxTries: () => TRIES,
  hostView(el, S) {
    const R = S.race; if (!R || R.idx >= N_CASES) return;
    el.append(h('div', { class: 'nowline' }, h('span', { class: 'mono' }, `사건 ${R.idx + 1}/${N_CASES}${isBoss(R.idx) ? ' · 보스' : ''}`),
      h('span', {}, R.revealUntil ? '정답 공개 중' : `남은 시간 ${Math.max(0, Math.ceil((R.stepEnd - Date.now()) / 1000))}초`)));
  },
  board: {
    mount(el) {
      el.append(h('div', { class: 'mdBoard' }, h('div', { class: 'mdStage', id: 'mStage' }),
        h('div', { class: 'mdInfo' }, h('div', { class: 'big' }, h('div', { class: 'qno mono', id: 'mNo' }), h('div', { class: 'timer mono', id: 'mTimer' }), h('div', { id: 'mLeft' })),
          h('div', { class: 'big' }, h('h3', {}, '해결한 탐정'), h('div', { class: 'feed', id: 'mFeed' })))));
      this.f = frame($('mStage'), true);
    },
    update() {
      const R = S.race; if (!R || R.idx >= N_CASES) return;
      send(this.f, { type: 'md-load', case: R.idx, reveal: !!R.revealUntil, lock: true });
      $('mNo').textContent = `사건 ${R.idx + 1}${isBoss(R.idx) ? ' · ★★ 보스' : ''}`;
      $('mTimer').textContent = R.revealUntil ? '--' : (S.paused ? '일시정지' : fmtTime(R.stepEnd - hostNow()));
      const ids = (S.online || []).filter(id => /^\d+-\d+$/.test(id) && S.reps[id] && S.reps[id].run === S.run);
      $('mLeft').textContent = `기회가 남은 대표 ${ids.filter(id => (S.reps[id].used || 0) < TRIES).length}명 / ${ids.length}명`;
      $('mFeed').innerHTML = S.feed.slice(0, 6).map(f => esc(f.text)).join('<br>') || '아직 없어요';
    }
  },
  rep: {
    mount(el, id) {
      el.append(h('div', { class: 'mdRep' }, h('div', { class: 'mdStage', id: 'mStage' }), h('div', { class: 'mdBar' }, h('span', { class: 'mono', id: 'mNo' }), h('span', { class: 'chances', id: 'mCh' }), h('span', { class: 'stat', id: 'mStat' }))));
      this.f = frame($('mStage'), false); this.pending = 0; this.lastUsed = -1; this.lastQ = -1;
      this.onMsg = e => {
        if (!el.isConnected) return removeEventListener('message', this.onMsg);
        const d = e.data || {}, R = S.race; if (d.type !== 'md-submit' || !R || d.case !== R.idx) return;
        T.send({ k: 'answer', id, q: R.idx, step: 0, val: d.ok ? 'ok' : 'no' }); this.pending = Date.now() + 4000; this.update(el, id);
      };
      addEventListener('message', this.onMsg);
    },
    update(el, id) {
      const R = S.race; if (!R || R.idx >= N_CASES) return;
      const m = raceMe(id, TRIES, LOCK_MS);
      if (R.idx !== this.lastQ || m.used !== this.lastUsed) this.pending = 0;
      this.lastQ = R.idx; this.lastUsed = m.used;
      const waiting = Date.now() < this.pending, can = !R.revealUntil && !S.paused && !m.done && m.lockLeft <= 0 && !waiting;
      const note = can ? `범인 지목 (기회 ${TRIES - m.used}번)` : m.ok ? '정답! ✔' : m.done ? '기회를 다 썼어요' : m.lockLeft > 0 ? `${Math.ceil(m.lockLeft / 1000)}초 뒤 다시` : waiting ? '확인 중…' : '잠시만요';
      send(this.f, { type: 'md-load', case: R.idx, reveal: !!R.revealUntil, lock: !can, note });
      $('mNo').textContent = `사건 ${R.idx + 1} / ${N_CASES}${isBoss(R.idx) ? ' · ★★ 보스' : ''} · ${R.revealUntil ? '-' : fmtTime(R.stepEnd - hostNow())}`;
      const ch = $('mCh'); ch.innerHTML = '<span>기회</span>'; for (let i = 0; i < TRIES; i++) ch.append(h('i', { class: i < m.used ? 'used' : '' }));
      $('mStat').innerHTML = R.revealUntil ? '판에 정답 배치와 범인이 나와요. 내 추리와 비교해 보세요!' : m.ok ? '<b>정답!</b> 다른 반이 맞힐 때까지 기다려요.' : m.done ? '이 사건의 기회를 다 썼어요. 다음 사건을 기다려요.'
        : m.lockLeft > 0 ? `아직 아니에요! 배치를 다시 확인해 보세요. <b>${Math.ceil(m.lockLeft / 1000)}초</b> 뒤에 다시 지목할 수 있어요.`
        : '인물·증거물을 모두 놓고 범인을 지목해요. 위치와 범인이 모두 맞아야 정답!';
    }
  }
};
})();
