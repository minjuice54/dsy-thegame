// =====================================================================
//  추리영역 · 머토쿠 (선착순)
//  머토쿠 화면(games/murdoku.html)을 선착순 모드로 불러 쓴다.
//  인물·증거물 위치와 범인이 모두 맞아야 정답. 2번 기회, 틀리면 10초 대기. 일반 사건 2분, 보스 사건 3분.
//  사건마다 먼저 맞힌 세 반이 30·20·10점, 세 번째 반이 맞히면 바로 다음 사건.
// =====================================================================
(() => {
const FAST = params.has('fast');
const N_CASES = 6, TRIES = 2, LOCK_MS = FAST ? 3000 : 10000;
const isBoss = k => k >= 4;                    // 5번(1부 끝)·6번(최종장)이 9×9 보스
const PZ = [0, 1, 2, 3, 4, 9];                 // 경기 사건 → 퍼즐 번호 (1~4번 일반, 5번 보스, 최종장은 두 번째 보스 퍼즐)
const caseMs = k => FAST ? 20000 : (isBoss(k) ? 180000 : 120000);
const SRC = '../games/murdoku.html?race=1';
// 사건 이야기 (퍼즐의 증거물·범인과 맞춘 초안 — '머토쿠 사건 이야기 초안' 문서에서 검토)
const STORY = [
  { t: '사라진 가지무침', item: '버려진 식판', who: '급식왕', s: '점심시간이 끝난 1시 10분, 2층 복도 쓰레기통 옆에서 반찬이 그대로 남은 식판이 발견됐다. 오늘 반찬은 모두가 싫어하는 가지무침… 누군가 어느 방에서 몰래 들고 나와 버렸을까?', r: '"다 먹을 수 있었는데… 가지만은 도저히…"', l: '먹을 만큼만 받고, 남기지 않아요.' },
  { t: '굴러다니는 농구공', item: '굴러다니는 공', who: '방송부원', s: '체육 수업이 끝나고, 복도 끝 계단 아래로 농구공 하나가 데굴데굴 굴러 내려왔다. 정리 당번은 분명 다 넣었다고 하는데… 공은 어느 방에서 굴러 나왔을까?', r: '공 튀는 소리를 녹음하려다 그만 놓쳐 버렸다.', l: '쓴 물건은 제자리에 돌려놓아요.' },
  { t: '밤 9시의 불빛', item: '켜진 전등 스위치', who: '반장', s: '밤 9시, 운동장을 순찰하던 선생님이 학교 건물에 불이 켜진 창문 하나를 발견했다. 오늘 마지막으로 그 방을 나간 사람은 누구일까?', r: '실험 보고서를 마무리하다 불 끄는 걸 깜빡했다.', l: '마지막에 나가는 사람이 불을 꺼요.' },
  { t: '낙서투성이 책', item: '낙서된 책', who: '도서부원', s: '아침, 중앙 현관 분실물 상자에서 책 한 권이 발견됐다. 여백마다 낙서가 가득… 그런데 이 책은 대출 기록조차 없다. 누가 어느 방에서 이런 짓을 했을까?', r: '반납 정리를 하다 몰래 들고 와 악보를 그렸다.', l: '모두가 함께 쓰는 물건은 소중히 다뤄요.' },
  { t: '축제 전날 밤', item: '켜진 전등 스위치', who: '체육부장', boss: true, s: '축제 전날 밤, 모두 돌아간 학교에서 불 켜진 창문 하나가 밤새 꺼지지 않았다. 그날 저녁 학교에 남아 있던 용의자는 무려 8명. 지금까지 사건 현장마다 보이던 그림자가 이번에도…?', r: '응원 도구를 몰래 만들다 불 끄는 걸 잊었다. 그런데 도서관 창밖에서 누군가 녹음기를 들고 지켜보고 있었다…', l: '마지막에 나가는 사람이 불을 꺼요.' },
  { t: '최종장: 모든 사건의 배후', item: '켜진 전등 스위치', who: '방송부원', boss: true, s: '행사날, 모두 빠져나간 학교. 정문 게시판에 쪽지 한 장이 붙어 있다. "동수영 미스터리 특집, 마지막 화"… 지금까지 사건을 지켜본 그림자의 정체를 밝혀라!', r: '모든 사건을 몰래 녹음해 〈동수영 미스터리 특집〉 방송을 만들고 있었다. 마지막 장면을 찍느라 불 끄는 것도 잊은 채…', l: '마지막에 나가는 사람이 불을 꺼요. 그리고 촬영 전에는 허락 받기!' }
];
const INTRO_MS = FAST ? 3000 : 9000;           // 사건 브리핑 (그동안 판은 가리고 시간은 멈춤)


const host = raceHost({
  count: () => N_CASES,
  steps: k => [{ ms: caseMs(k), accept: true, reset: true }],
  tries: TRIES, lockMs: LOCK_MS,
  judge: (i, val) => val === 'ok',
  places: 3, placePts: [30, 20, 10], revealMs: FAST ? 3000 : 10000, countdownMs: i => (!FAST && BRIEF_VID[i]) ? BRIEF_VID[i].ms : INTRO_MS, firstCountdown: true,
  answer: i => `범인은 ${(STORY[i] || {}).who || '?'}!`
});

function frame(box, view) {
  const f = h('iframe', { src: SRC + (view ? '&view=1' : ''), class: 'mdFrame', allow: 'fullscreen' });
  box.append(f); return f;
}
const send = (f, msg) => { try { f.contentWindow.postMessage(msg, '*'); } catch (e) {} };

// 사건 브리핑 영상 (전자칠판에서만 재생, 대표 크롬북은 아래 글 카드). 영상이 없는 사건은 글 카드
const BRIEF_VID = { 0: { src: 'brief-case01.html', ms: 19400 }, 1: { src: 'brief-case02.html', ms: 18000 }, 2: { src: 'brief-case03.html', ms: 19400 }, 3: { src: 'brief-case04.html', ms: 18400 }, 4: { src: 'brief-case05.html', ms: 22400 }, 5: { src: 'brief-case06.html', ms: 24400 } };
const ON_BOARD = new URLSearchParams(location.search).get('role') === 'board';
// 사건 브리핑 화면 (전자칠판·대표 크롬북 공통, 다음 문제 3·2·1 자리에)
function intro(ov, R, left) {
  const st = STORY[R.idx] || {}, k = 'md' + R.idx, vid = !FAST && ON_BOARD && BRIEF_VID[R.idx];
  if (vid) {
    if (ov.dataset.k !== k) {
      ov.dataset.k = k; ov.innerHTML = '';
      ov.append(h('div', { class: 'brief vid' }, h('iframe', { src: vid.src + '?auto', allow: 'autoplay', title: '사건 브리핑' })));
    }
    return;
  }
  if (ov.dataset.k !== k) {
    ov.dataset.k = k; ov.innerHTML = '';
    ov.append(h('div', { class: 'brief' + (st.boss ? ' boss' : '') },
      h('div', { class: 'bfTop mono' }, `CASE ${String(R.idx + 1).padStart(2, '0')}${R.idx === N_CASES - 1 ? ' · ★ 최종장' : st.boss ? ' · ★ 보스 사건' : ''}`),
      h('div', { class: 'bfTitle' }, st.t || '사건'),
      h('div', { class: 'bfStory' }), h('div', { class: 'bfItem' }, '현장에 남은 증거 · ', h('b', {}, st.item || '')),
      h('div', { class: 'bfStamp' }, '수사 개시')));
    const box = ov.querySelector('.bfStory'), text = st.s || '', t0 = performance.now(), dur = Math.min(INTRO_MS - 2500, text.length * 45);
    const type = t => { if (!box.isConnected || ov.dataset.k !== k) return; const n = Math.min(text.length, Math.round(text.length * (t - t0) / dur)); box.textContent = text.slice(0, n); if (n < text.length) requestAnimationFrame(type); };
    requestAnimationFrame(type);
  }
  ov.querySelector('.bfStamp').classList.toggle('on', left < 1600);
}
PLUGINS.murdoku = {
  host,
  intro,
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
      send(this.f, { type: 'md-load', case: PZ[R.idx], no: R.idx + 1, title: (STORY[R.idx] || {}).t, reveal: !!R.revealUntil, lock: true });
      $('mNo').textContent = `사건 ${R.idx + 1}${isBoss(R.idx) ? ' · ★★ 보스' : ''}`;
      $('mTimer').textContent = R.revealUntil ? '--' : (S.paused ? '일시정지' : fmtTime(R.stepEnd - hostNow()));
      const ids = (S.online || []).filter(id => /^\d+-\d+$/.test(id) && S.reps[id] && S.reps[id].run === S.run);
      $('mLeft').textContent = `기회가 남은 대표 ${ids.filter(id => (S.reps[id].used || 0) < TRIES).length}명 / ${ids.length}명`;
      $('mFeed').innerHTML = S.feed.slice(0, 6).map(f => esc(f.text)).join('<br>') || '아직 없어요';
      // 범인 공개 카드 (정답 공개 동안 판 아래쪽에)
      let card = $('mCulprit'); const st = STORY[R.idx] || {};
      if (R.revealUntil) {
        if (!card) { card = h('div', { id: 'mCulprit', class: 'culprit' }); $('mStage').append(card); }
        if (card.dataset.k !== String(R.idx)) { card.dataset.k = R.idx; card.innerHTML = '';
          card.append(h('div', { class: 'cpStamp' }, '범인 검거'), h('div', { class: 'cpBody' }, h('div', { class: 'cpWho' }, '범인은 ', h('b', {}, st.who || '?'), '!'), h('div', { class: 'cpLine' }, st.r || ''), h('div', { class: 'cpLesson' }, '💡 ' + (st.l || '')))); }
      } else if (card) card.remove();
    }
  },
  rep: {
    mount(el, id) {
      el.append(h('div', { class: 'mdRep' }, h('div', { class: 'mdStage', id: 'mStage' }), h('div', { class: 'mdBar' }, h('span', { class: 'mono', id: 'mNo' }), h('span', { class: 'chances', id: 'mCh' }), h('span', { class: 'stat', id: 'mStat' }))));
      this.f = frame($('mStage'), false); this.pending = 0; this.lastUsed = -1; this.lastQ = -1;
      this.onMsg = e => {
        if (!el.isConnected) return removeEventListener('message', this.onMsg);
        const d = e.data || {}, R = S.race; if (d.type !== 'md-submit' || !R || d.case !== PZ[R.idx]) return;
        T.send({ k: 'answer', id, q: R.idx, step: 0, val: d.ok ? 'ok' : 'no' }); this.pending = Date.now() + 4000; this.update(el, id);
      };
      addEventListener('message', this.onMsg);
    },
    update(el, id) {
      const R = S.race; if (!R || R.idx >= N_CASES) return;
      const m = raceMe(id, TRIES, LOCK_MS);
      if (R.idx !== this.lastQ || m.used !== this.lastUsed) this.pending = 0;
      this.lastQ = R.idx; this.lastUsed = m.used;
      const waiting = Date.now() < this.pending, briefing = (R.countUntil || 0) > hostNow(), can = !R.revealUntil && !S.paused && !m.done && m.lockLeft <= 0 && !waiting && !briefing;
      const note = can ? `범인 지목 (기회 ${TRIES - m.used}번)` : briefing ? '사건 브리핑 중' : m.ok ? '정답! ✔' : m.done ? '기회를 다 썼어요' : m.lockLeft > 0 ? `${Math.ceil(m.lockLeft / 1000)}초 뒤 다시` : waiting ? '확인 중…' : '잠시만요';
      send(this.f, { type: 'md-load', case: PZ[R.idx], no: R.idx + 1, title: (STORY[R.idx] || {}).t, reveal: !!R.revealUntil, lock: !can, note });
      $('mNo').textContent = `사건 ${R.idx + 1} / ${N_CASES}${isBoss(R.idx) ? ' · ★★ 보스' : ''} · ${R.revealUntil ? '-' : fmtTime(R.stepEnd - hostNow())}`;
      const ch = $('mCh'); ch.innerHTML = '<span>기회</span>'; for (let i = 0; i < TRIES; i++) ch.append(h('i', { class: i < m.used ? 'used' : '' }));
      $('mStat').innerHTML = R.revealUntil ? '판에 정답 배치와 범인이 나와요. 내 추리와 비교해 보세요!' : m.ok ? '<b>정답!</b> 다른 반이 맞힐 때까지 기다려요.' : m.done ? '이 사건의 기회를 다 썼어요. 다음 사건을 기다려요.'
        : m.lockLeft > 0 ? `아직 아니에요! 배치를 다시 확인해 보세요. <b>${Math.ceil(m.lockLeft / 1000)}초</b> 뒤에 다시 지목할 수 있어요.`
        : '인물·증거물을 모두 놓고 범인을 지목해요. 위치와 범인이 모두 맞아야 정답!';
    }
  }
};
})();
