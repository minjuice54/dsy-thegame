// =====================================================================
//  신체영역 · 모션 게임 6종 (반별 합산)
//  각 반 전자칠판에서 모션 게임 화면(games/motion.html)을 직접 진행한다(10분 제한 없음).
//  게임 하나(2라운드)가 끝날 때마다 점수가 진행자에게 올라간다. 2인 게임은 2배.
// =====================================================================
(() => {
const GAMES = [['heart', '마음 바구니'], ['mole', '두더지 잡기'], ['dodge', '장애물 피하기'], ['fruit', '나쁜 말 자르기'], ['wall', '벽 통과하기'], ['coopwall', '협동 벽 통과하기(×2)']];
const host = {
  start(ctx) { ctx.S.motion = {}; },
  onMsg(ctx, m) {
    if (m.k !== 'motion' || !/^board-\d+$/.test(m.id)) return;
    const cls = +m.id.split('-')[1], S = ctx.S;
    S.motion = S.motion || {}; S.motion[cls] = S.motion[cls] || {};
    S.motion[cls][m.game] = Math.max(0, Math.round(+m.score || 0));                       // 같은 게임을 다시 하면 마지막 기록으로
    S.raw.motion = S.raw.motion || {};
    S.raw.motion[cls] = Object.values(S.motion[cls]).reduce((a, b) => a + b, 0);
    ctx.feed(`${cls}반 · ${m.name} ${S.motion[cls][m.game]}점`);
    ctx.publish();
  }
};
PLUGINS.motion = {
  host,
  noLogin: true,                                           // 대표 크롬북은 쓰지 않음
  hostView(el, S) {
    const t = h('table', { class: 'mtab' }, h('tr', {}, h('th', {}, '반'), ...GAMES.map(g => h('th', {}, g[1]))));
    for (let c = 1; c <= EV.CLASSES; c++) t.append(h('tr', {}, h('td', {}, c + '반'), ...GAMES.map(g => h('td', {}, String(((S.motion || {})[c] || {})[g[0]] ?? '-')))));
    el.append(t);
  },
  board: {
    mount(el, cls) {
      const f = h('iframe', { src: '../games/motion.html?event=1', class: 'mtFrame', allow: 'camera; fullscreen' });
      el.append(f);
      this.onMsg = e => {
        if (!el.isConnected) return removeEventListener('message', this.onMsg);
        const d = e.data || {}; if (d.type !== 'motion-result' || e.source !== f.contentWindow) return;
        const r = d.result; T.send({ k: 'motion', id: 'board-' + cls, game: r.id, name: r.name, score: r.classScore });
      };
      addEventListener('message', this.onMsg);
    },
    update() {}
  },
  rep: { mount(el) { el.append(h('div', { class: 'lobby' }, h('div', { class: 'logo' }, '신체영역'), h('p', {}, '신체영역은 전자칠판 카메라 앞에서 진행돼요. 크롬북은 쉬어요!'))); }, update() {} }
};
})();
