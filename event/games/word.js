// =====================================================================
//  언어영역 · 히든 워드 (선착순)
//  힌트 7개를 하나씩 연다(40초마다). 힌트마다 1인 2번, 틀리면 5초 대기.
//  먼저 맞힌 세 반이 30·20·10점. 세 반이 나오거나 7번째 힌트가 끝나면 정답 공개.
// =====================================================================
(() => {
const WORDS = [
  { answer: '급식',     hints: ['줄', '4교시', '잔반', '영양사', '배식', '식판', '점심밥'] },
  { answer: '그림자',   hints: ['정오', '따라쟁이', '흐린 날', '해시계', '피터팬', '실루엣', '그늘'] },
  { answer: '체육대회', hints: ['함성', '바통', '반티', '응원전', '줄다리기', '계주', '운동회'] },
  { answer: '비밀',     hints: ['무게', '금고', '번호', '일기장', '귓속말', '쉿', '털어놓기'] },
  { answer: '방학',     hints: ['늦잠', '계획표', '여행', '일기', '개학', '여름·겨울', '휴가'] },
  { answer: '메아리',   hints: ['흉내', '한 박자', '벽', '박쥐', '동굴', '야호', '소리 반사'] },
  { answer: '수행평가', hints: ['마감', '모둠', '보고서', '발표', '과제', '채점기준표', '실기'] },
  { answer: '추억',     hints: ['보물', '타임머신', '사진첩', '졸업식', '동창회', '그때 그 시절', '회상'] },
  { answer: '수학여행', hints: ['버스', '중2', '기념품', '숙소', '장기자랑', '2박 3일', '현장체험학습'] },
  { answer: '소문',     hints: ['출처', '눈덩이', '꼬리', '카더라', '단톡방', '발 없는 말', '가짜뉴스'] },
  { answer: '시험',     hints: ['시간표', '벼락치기', '감독', '사인펜', 'OMR', '중간·기말', '고사'] },
  { answer: '용기',     hints: ['그릇', '사자', '첫걸음', '고백', '발표', '파이팅', '씩씩함'] }
];
const TRIES = 2, LOCK_MS = 5000, HINT_MS = 40000;
const STEPS = Array.from({ length: 7 }, () => ({ ms: HINT_MS, accept: true, reset: true }));

const host = raceHost({
  count: () => WORDS.length,
  steps: () => STEPS,
  tries: TRIES, lockMs: LOCK_MS,
  judge: (i, val) => norm(val) === norm(WORDS[i].answer),
  places: 3, placePts: [30, 20, 10],                 // 먼저 맞힌 세 반 30·20·10점 (등수가 다 차지 않으면 다음 힌트가 계속 열림)
  answer: i => WORDS[i].answer
});

const shownHints = R => R.revealUntil ? 7 : R.step + 1;
function hintCards(box, R, fresh) {
  const w = WORDS[R.idx] || WORDS[0], n = shownHints(R);
  box.innerHTML = '';
  for (let i = 0; i < 7; i++) {
    const open = i < n;
    box.append(h('div', { class: 'hint' + (open ? '' : ' closed') + (open && fresh && i === n - 1 ? ' new' : '') },
      h('span', { class: 'no' }, String(i + 1)), h('span', { class: 'w' }, open ? w.hints[i] : '? ? ?')));
  }
}
const LEN_FROM = 3;                         // 글자 수 칸은 4번째 힌트부터 (앞 힌트에서는 자유롭게 떠올리도록)
function slots(box, R) {
  const w = WORDS[R.idx] || WORDS[0], chars = [...norm(w.answer)], show = !!R.revealUntil;
  box.innerHTML = ''; box.classList.toggle('open', show);
  if (!show && R.step < LEN_FROM) { box.append(h('em', { class: 'lenNote' }, '글자 수는 4번째 힌트부터 공개돼요')); return; }
  chars.forEach(ch => box.append(h('span', { class: !show && R.step === LEN_FROM ? 'appear' : '' }, show ? ch : '')));
}

PLUGINS.word = {
  host,
  maxTries: () => TRIES,
  hostView(el, S) {
    const R = S.race; if (!R) return;
    const w = WORDS[R.idx];
    if (!w) { el.append(h('div', {}, '모든 단어 끝')); return; }
    el.append(h('div', { class: 'nowline' }, h('span', { class: 'mono' }, `단어 ${R.idx + 1}/${WORDS.length}`), h('b', { class: 'ans' }, w.answer),
      h('span', {}, R.revealUntil ? '정답 공개 중' : `힌트 ${R.step + 1}/7 · 다음 힌트까지 ${Math.max(0, Math.ceil((R.stepEnd - Date.now()) / 1000))}초`)));
    el.append(h('div', { class: 'hintline' }, ...w.hints.map((x, i) => h('span', { class: i < shownHints(R) ? 'on' : '' }, (i + 1) + '. ' + x))));
  },
  board: {
    mount(el) {
      el.append(h('div', { class: 'wordBoard' },
        h('div', { class: 'wb-left' }, h('div', { class: 'wordno mono', id: 'wNo' }), h('div', { class: 'slots', id: 'wSlots' }), h('div', { class: 'hints', id: 'wHints' })),
        h('div', { class: 'wb-right' }, h('div', { class: 'big' }, h('h3', {}, '다음 힌트까지'), h('div', { class: 'timer mono', id: 'wTimer' }), h('div', { id: 'wLeft' }), h('div', { class: 'meter' }, h('div', { id: 'wMeter' }))),
          h('div', { class: 'big' }, h('h3', {}, '맞힌 사람'), h('div', { class: 'feed', id: 'wFeed' })))));
      this.key = '';
    },
    update(el) {
      const R = S.race; if (!R || R.idx < 0 || !WORDS[R.idx]) return;
      const key = R.idx + ':' + shownHints(R);
      $('wNo').textContent = `WORD ${R.idx + 1} / ${WORDS.length} · 힌트 ${shownHints(R)} / 7`;
      if (key !== this.key) { hintCards($('wHints'), R, true); slots($('wSlots'), R); this.key = key; }
      $('wTimer').textContent = R.revealUntil ? '--' : (S.paused ? '일시정지' : Math.max(0, Math.ceil((R.stepEnd - hostNow()) / 1000)) + '초');
      const ids = (S.online || []).filter(id => /^\d+-\d+$/.test(id) && S.reps[id] && S.reps[id].run === S.run);
      const remain = ids.filter(id => (S.reps[id].used || 0) < TRIES).length;
      $('wLeft').textContent = `답할 기회가 남은 대표 ${remain}명 / ${ids.length}명`;
      $('wMeter').style.width = (ids.length ? (1 - remain / ids.length) * 100 : 0) + '%';
      $('wFeed').innerHTML = S.feed.filter(f => f.text.includes('정답') || f.text.includes('못 맞힘')).slice(0, 6).map(f => esc(f.text)).join('<br>') || '아직 없어요';
    }
  },
  rep: {
    mount(el, id) {
      el.append(h('div', { class: 'wordRep' },
        h('div', { class: 'wr-left' }, h('div', { class: 'wordno mono', id: 'wNo' }), h('div', { class: 'slots', id: 'wSlots' }), h('div', { class: 'hints', id: 'wHints' })),
        h('div', { class: 'panel' },
          h('div', { class: 'chances', id: 'wCh' }),
          h('input', { id: 'wIn', class: 'ansbox', maxlength: '20', placeholder: '정답 단어', autocomplete: 'off' }),
          h('div', { class: 'btns' }, h('button', { class: 'pri', id: 'wSend' }, '제출'), h('button', { id: 'wPass' }, '패스')),
          h('div', { class: 'lockbar' }, h('div', { id: 'wLock' })),
          h('div', { class: 'stat', id: 'wStat' }))));
      this.key = ''; this.pending = 0; this.lastUsed = -1; this.lastQ = '';
      const send = k => {
        const R = S.race; if (!R || R.revealUntil || S.paused) return;
        const v = $('wIn').value.trim(); if (k === 'answer' && !v) return;
        T.send({ k, id, q: R.idx, step: R.step, val: v }); this.pending = Date.now() + 4000;
        if (k === 'answer') $('wIn').value = '';
        this.update(el, id);
      };
      $('wSend').onclick = () => send('answer');
      $('wPass').onclick = () => send('pass');
      $('wIn').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) send('answer'); });
    },
    update(el, id) {
      const R = S.race; if (!R || R.idx < 0 || !WORDS[R.idx]) return;
      const m = raceMe(id, TRIES, LOCK_MS), qk = R.idx + ':' + R.step;
      if (qk !== this.lastQ || m.used !== this.lastUsed) this.pending = 0;       // 진행자가 받아 줬으면 대기 풀기
      this.lastQ = qk; this.lastUsed = m.used;
      const key = R.idx + ':' + shownHints(R);
      $('wNo').textContent = `단어 ${R.idx + 1} / ${WORDS.length} · 힌트 ${shownHints(R)} / 7 · 정답 반 ${(R.wins || []).length} / 3`;
      if (key !== this.key) { hintCards($('wHints'), R, true); slots($('wSlots'), R); this.key = key; }
      const ch = $('wCh'); ch.innerHTML = '<span>이번 힌트 기회</span>';
      for (let i = 0; i < TRIES; i++) ch.append(h('i', { class: i < m.used ? 'used' : '' }));
      const waiting = Date.now() < this.pending;
      const can = !R.revealUntil && !S.paused && !m.done && !m.ok && m.lockLeft <= 0 && !waiting;
      $('wIn').disabled = !can; $('wSend').disabled = !can;
      $('wPass').disabled = !(!R.revealUntil && !S.paused && !m.done && !m.ok && !waiting);
      $('wLock').style.width = m.lockPct + '%';
      let st;
      if (R.revealUntil) st = '정답 공개 중… 곧 다음 단어가 나와요.';
      else if (S.paused) st = '잠시 멈췄어요.';
      else if (m.ok) st = '🎉 정답! 다른 반이 맞힐 때까지 기다려요.';
      else if (waiting) st = '답을 보냈어요. 확인 중…';
      else if (m.done) st = m.me.last === 'pass' ? '패스했어요. <b>다음 힌트</b>를 기다려요.' : '이번 힌트의 기회를 다 썼어요. <b>다음 힌트</b>를 기다려요.';
      else if (m.lockLeft > 0) st = `아쉽지만 정답이 아니에요. <b>${Math.ceil(m.lockLeft / 1000)}초</b> 뒤에 다시 쓸 수 있어요.`;
      else st = m.used === 1 ? '기회가 <b>1번</b> 남았어요. 신중하게!' : '정답 단어를 써요. 틀리면 5초 동안 다시 못 써요.';
      $('wStat').innerHTML = st;
      if (can && document.activeElement !== $('wIn')) $('wIn').focus();
    }
  }
};
})();
