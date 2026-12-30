// =====================================================================
//  신체영역 · 모션 게임 6종 (반별 합산)
//  각 반 전자칠판에서 모션 게임 화면(games/motion.html)을 직접 진행한다(10분 제한 없음).
//  게임 하나(2라운드)가 끝날 때마다 점수가 진행자에게 올라간다. 2인 게임은 2배.
// =====================================================================
(() => {
const GAMES = [['heart', '마음 바구니'], ['mole', '두더지 잡기'], ['dodge', '장애물 피하기'], ['fruit', '나쁜 말 자르기'], ['wall', '벽 통과하기'], ['coopwall', '협동 벽 통과하기(×2)']];
const host = {
  start(ctx) { ctx.S.motion = {}; ctx.S.mstate = {}; ctx.S.motionCmd = { seq: 0, game: null, round: 0 }; },
  onMsg(ctx, m) {
    if (m.k === 'motionState' && /^board-\d+$/.test(m.id)) { const S = ctx.S; S.mstate = S.mstate || {}; S.mstate[m.id.split('-')[1]] = m.text; ctx.publish(); return; }
    if (m.k !== 'motion' || !/^board-\d+$/.test(m.id)) return;
    const cls = +m.id.split('-')[1], S = ctx.S;
    S.motion = S.motion || {}; S.motion[cls] = S.motion[cls] || {};
    S.motion[cls][m.game] = Math.max(0, Math.round(+m.score || 0));                       // 같은 게임을 다시 하면 마지막 기록으로
    S.raw.motion = S.raw.motion || {};
    S.raw.motion[cls] = Object.values(S.motion[cls]).reduce((a, b) => a + b, 0);
    ctx.feed(`${cls}반 · ${m.name} ${S.motion[cls][m.game]}점 (합계 ${S.raw.motion[cls]}점)`);
    ctx.publish();
  }
};
PLUGINS.motion = {
  host,
  noLogin: true,                                           // 대표 크롬북은 쓰지 않음
  hostView(el, S, ctx) {
    // 진행자가 7개 반 전자칠판의 모션 게임을 한꺼번에 시작한다 (게임 → 1라운드 → 2라운드)
    if (S.phase === 'ready' || S.phase === 'play') {
      const live = S.phase === 'play';
      const cmd = S.motionCmd || {}, go = (game, round) => { if (!live) return; S.motionCmd = { seq: (cmd.seq || 0) + 1, game, round }; ctx.publish(); };
      const box = h('div', { class: 'mctl' }, h('div', { class: 'mnow' }, !live ? '먼저 위의 [게임 시작]을 누르면 아래 버튼이 켜져요' : cmd.game ? `지금: ${(GAMES.find(g => g[0] === cmd.game) || [])[1]} · ${cmd.round}라운드` : '지금: 대기 화면 · 아래에서 게임을 시작하세요'));
      for (const [id, name] of GAMES) {
        const done = CLS().filter(c => ((S.motion || {})[c] || {})[id] != null).length;
        const b1 = h('button', { class: cmd.game === id && cmd.round === 1 ? 'on' : '' }, '1라운드 시작'), b2 = h('button', { class: cmd.game === id && cmd.round === 2 ? 'on' : '' }, '2라운드 시작'); b1.disabled = b2.disabled = !live;
        b1.addEventListener('pointerdown', () => go(id, 1)); b2.addEventListener('pointerdown', () => go(id, 2));
        box.append(h('div', { class: 'mrow' }, h('b', {}, name.replace('(×2)', '')), b1, b2, h('span', { class: 'mute' }, done ? `점수 ${done}/${EV.CLASSES}반` : '')));
      }
      const stop = h('button', { class: 'danger' }, '모든 전자칠판 대기 화면으로'); stop.disabled = !live; stop.addEventListener('pointerdown', () => go(null, 0));
      box.append(stop);
      const st = h('div', { class: 'mst' }); for (const c of CLS()) st.append(h('span', {}, `${c}반 ${(S.mstate || {})[c] || '-'}`));
      box.append(st); el.append(box);
    }
    const t = h('table', { class: 'mtab' }, h('tr', {}, h('th', {}, '반'), ...GAMES.map(g => h('th', {}, g[1]))));
    for (let c = 1; c <= EV.CLASSES; c++) t.append(h('tr', {}, h('td', {}, c + '반'), ...GAMES.map(g => {
      const td = h('td', { title: '두 번 눌러 점수 직접 넣기', style: 'cursor:pointer' }, String(((S.motion || {})[c] || {})[g[0]] ?? '-'));
      td.ondblclick = () => {                              // 인식 문제 등으로 점수를 못 받은 반: 진행자가 직접 넣는다 (2인 게임은 2배 한 반 점수로)
        const cur = ((S.motion || {})[c] || {})[g[0]];
        const v = prompt(`${c}반 · ${g[1]} 점수를 직접 넣어요 (1·2라운드 합계${g[0] === 'coopwall' ? ', 2배 한 점수' : ''}).\n비워 두고 확인하면 이 게임 기록을 지워요.`, cur == null ? '' : String(cur));
        if (v == null) return;
        S.motion = S.motion || {}; S.motion[c] = S.motion[c] || {};
        if (v.trim() === '') delete S.motion[c][g[0]]; else S.motion[c][g[0]] = Math.max(0, Math.round(+v) || 0);
        S.raw.motion = S.raw.motion || {}; S.raw.motion[c] = Object.values(S.motion[c]).reduce((a, b) => a + b, 0);
        ctx.feed(`${c}반 · ${g[1]} 점수를 직접 ${v.trim() === '' ? '지움' : '넣음 → ' + S.motion[c][g[0]] + '점'} (합계 ${S.raw.motion[c]}점)`); ctx.publish();
      };
      return td; })));
    el.append(h('p', { class: 'mute', style: 'margin:6px 0' }, '칸을 두 번 누르면 그 반의 게임 점수를 직접 넣을 수 있어요 (인식이 안 된 반 등).'), t);
  },
  board: {
    mount(el, cls) {
      if (new URLSearchParams(location.search).has('view')) { el.append(h('div', { class: 'mtFrame', style: 'display:flex;align-items:center;justify-content:center;font-size:4vh;color:#d9cba6;text-align:center' }, '👀 진행자용 미리보기\n모션 게임은 각 반 전자칠판 카메라로 진행돼요')); this.frame = null; return; }
      const f = h('iframe', { src: '../games/motion.html?event=1', class: 'mtFrame', allow: 'camera; fullscreen; autoplay' });
      el.append(f);
      this.frame = f; this.ready = false; this.seq = ((S && S.motionCmd) || {}).seq || 0;   // 새로 열었을 때 지난 명령은 다시 하지 않음
      f.addEventListener('load', () => { this.ready = true; });
      this.lastText = '';
      this.onMsg = e => {
        if (!el.isConnected) return removeEventListener('message', this.onMsg);
        const d = e.data || {}; if (e.source !== f.contentWindow) return;
        if (d.type === 'motion-state') { if (d.text !== this.lastText) { this.lastText = d.text; T.send({ k: 'motionState', id: 'board-' + cls, text: d.text }); } return; }
        if (d.type !== 'motion-result') return;
        const r = d.result; T.send({ k: 'motion', id: 'board-' + cls, game: r.id, name: r.name, score: r.classScore });
      };
      addEventListener('message', this.onMsg);
    },
    update() {
      const cmd = (S && S.motionCmd) || {};
      if (this.ready && cmd.seq && cmd.seq !== this.seq) { this.seq = cmd.seq; try { this.frame.contentWindow.postMessage({ type: 'motion-cmd', game: cmd.game, round: cmd.round }, '*'); } catch (e) {} }
    }
  },
  rep: { mount(el) { el.append(h('div', { class: 'lobby' }, h('div', { class: 'logo' }, '신체영역'), h('p', {}, '신체영역은 전자칠판 카메라 앞에서 진행돼요. 크롬북은 쉬어요!'))); }, update() {} }
};
})();
