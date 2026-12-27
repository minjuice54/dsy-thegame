// =====================================================================
//  수리영역 · 큐브 세기 (선착순)
//  28명이 같은 큐브 더미를 보고 개수를 낸다. 문제당 90초, 2번 기회, 틀리면 10초 대기.
//  문제마다 먼저 맞힌 세 반이 30·20·10점, 세 번째 반이 맞히면 바로 다음 문제.
// =====================================================================
(() => {
const SEED = 20261215, TRIES = 2, LOCK_MS = 10000, Q_MS = 90000;
// 쉬운 것부터 어려운 순서 (10분 안에 다 못 쓸 만큼)
const LEVELS = [
  { n: 3, h: 2, total: 9 }, { n: 3, h: 3, total: 12 }, { n: 3, h: 3, total: 14 }, { n: 4, h: 3, total: 16 },
  { n: 4, h: 3, total: 18 }, { n: 4, h: 4, total: 21 }, { n: 4, h: 4, total: 23 }, { n: 5, h: 4, total: 26 },
  { n: 5, h: 4, total: 28 }, { n: 5, h: 5, total: 31 }, { n: 5, h: 5, total: 33 }, { n: 5, h: 5, total: 35 },
  { n: 6, h: 5, total: 38 }, { n: 6, h: 5, total: 41 }, { n: 6, h: 6, total: 44 }
];
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeProblem(seed, lv) {
  const r = rng(seed), { n, h } = lv;
  const H = Array.from({ length: n }, () => Array(n).fill(0));
  const target = lv.total + Math.floor(r() * 5) - 2;
  let count = 0, guard = 0;
  while (count < target && guard++ < 8000) {
    const x = Math.floor(r() * n), z = Math.floor(r() * n);
    const center = 1 - (Math.abs(x - (n - 1) / 2) + Math.abs(z - (n - 1) / 2)) / n;
    const cap = Math.max(1, Math.round(h * (0.45 + 0.55 * center)));
    if (H[x][z] < cap && r() < 0.35 + 0.65 * center) { H[x][z]++; count++; }
  }
  let empty = 0; for (const row of H) for (const v of row) if (!v) empty++;
  if (!empty) { const cx = r() < 0.5 ? 0 : n - 1, cz = r() < 0.5 ? 0 : n - 1; count -= H[cx][cz]; H[cx][cz] = 0; }
  return { H, n, total: count };
}
const PROBS = LEVELS.map((lv, i) => makeProblem(SEED + i * 7, lv));

const host = raceHost({
  count: () => PROBS.length,
  steps: () => [{ ms: Q_MS, accept: true, reset: true }],
  tries: TRIES, lockMs: LOCK_MS,
  judge: (i, val) => String(val).trim() !== '' && Number(val) === PROBS[i].total,
  places: 3, placePts: [30, 20, 10], revealMs: params.has('fast') ? 3000 : 7000, countdownMs: 3000,   // 정답 공개 7초 → 다음 문제 3·2·1
  answer: i => PROBS[i].total + '개'
});

// ---------- 3D 화면 (three.js는 사이트 안 vendor 폴더에서) ----------
let THREE = null, Orbit = null, loading = null;
function loadThree() {
  if (!loading) loading = Promise.all([import('three'), import(new URL('../vendor/OrbitControls.js', location.href).href)])
    .then(([t, o]) => { THREE = t; Orbit = o.OrbitControls; });
  return loading;
}
function cubeView(box, interactive) {
  const v = { prob: -1, alive: true };
  loadThree().then(() => {
    if (!v.alive) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    box.append(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0907);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xfff1d6, 0x1a140a, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(6, 12, 8); scene.add(sun);
    const floor = new THREE.GridHelper(30, 30, 0x8a6a2f, 0x33281a); floor.position.y = -0.001; scene.add(floor);
    const controls = new Orbit(camera, renderer.domElement);
    controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true; controls.enableRotate = interactive;
    controls.minPolarAngle = 0.55; controls.maxPolarAngle = 1.15; controls.autoRotate = true; controls.autoRotateSpeed = 3.0;
    let idle = 0;
    controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idle); });
    controls.addEventListener('end', () => { idle = setTimeout(() => controls.autoRotate = true, 2000); });
    const COLORS = [0xd9a441, 0x5b8def, 0xf0e2c0, 0x8f6a3a, 0x7fc8a9];   // 층마다 다른 색(세기 쉽게)
    const geo = new THREE.BoxGeometry(1, 1, 1), edges = new THREE.EdgesGeometry(geo), edgeMat = new THREE.LineBasicMaterial({ color: 0xfff6e0 });
    let group = null;
    v.show = i => {
      if (v.prob === i) return; v.prob = i;
      if (group) scene.remove(group);
      const p = PROBS[i]; if (!p) return;
      group = new THREE.Group(); const off = (p.n - 1) / 2;
      for (let x = 0; x < p.n; x++) for (let z = 0; z < p.n; z++) for (let y = 0; y < p.H[x][z]; y++) {
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COLORS[y % COLORS.length], roughness: 0.45, metalness: 0.15 }));
        m.position.set(x - off, y + 0.5, z - off); m.add(new THREE.LineSegments(edges, edgeMat)); group.add(m);
      }
      scene.add(group);
      const d = 4.2 + p.n * 1.55; camera.position.set(d * 0.75, d * 0.62, d * 0.75); controls.target.set(0, 1.2, 0); controls.update();
    };
    const fit = () => { const w = box.clientWidth, hh = box.clientHeight; if (!w || !hh) return; renderer.setSize(w, hh, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = hh + 'px'; camera.aspect = w / hh; camera.updateProjectionMatrix(); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(box);
    renderer.setAnimationLoop(() => { if (!v.alive || !box.isConnected) { renderer.setAnimationLoop(null); renderer.dispose(); ro.disconnect(); return; } controls.update(); renderer.render(scene, camera); });
    if (v.want != null) v.show(v.want);
  });
  v.set = i => { if (v.show) v.show(i); else v.want = i; };
  return v;
}

PLUGINS.cube = {
  host,
  maxTries: () => TRIES,
  hostView(el, S) {
    const R = S.race; if (!R || !PROBS[R.idx]) return;
    el.append(h('div', { class: 'nowline' }, h('span', { class: 'mono' }, `문제 ${R.idx + 1}/${PROBS.length}`), h('b', { class: 'ans' }, PROBS[R.idx].total + '개'),
      h('span', {}, R.revealUntil ? '정답 공개 중' : `남은 시간 ${Math.max(0, Math.ceil((R.stepEnd - Date.now()) / 1000))}초`)));
  },
  board: {
    mount(el) {
      el.append(h('div', { class: 'cubeBoard' }, h('div', { class: 'cubeStage', id: 'cStage' }),
        h('div', { class: 'cubeInfo' }, h('div', { class: 'big' }, h('h3', {}, '큐브는 모두 몇 개일까요?'), h('div', { class: 'qno mono', id: 'cNo' }), h('div', { class: 'timer mono', id: 'cTimer' }), h('div', { id: 'cLeft' })),
          h('div', { class: 'big' }, h('h3', {}, '맞힌 사람'), h('div', { class: 'feed', id: 'cFeed' })))));
      this.view = cubeView($('cStage'), false);
    },
    update() {
      const R = S.race; if (!R || !PROBS[R.idx]) return;
      this.view.set(R.idx);
      $('cNo').textContent = `문제 ${R.idx + 1} / ${PROBS.length}`;
      $('cTimer').textContent = R.revealUntil ? '--' : (S.paused ? '일시정지' : Math.max(0, Math.ceil((R.stepEnd - hostNow()) / 1000)) + '초');
      const ids = (S.online || []).filter(id => /^\d+-\d+$/.test(id) && S.reps[id] && S.reps[id].run === S.run);
      $('cLeft').textContent = `기회가 남은 대표 ${ids.filter(id => (S.reps[id].used || 0) < TRIES).length}명 / ${ids.length}명`;
      $('cFeed').innerHTML = S.feed.slice(0, 6).map(f => esc(f.text)).join('<br>') || '아직 없어요';
    }
  },
  rep: {
    mount(el, id) {
      el.append(h('div', { class: 'cubeRep' }, h('div', { class: 'cubeStage', id: 'cStage' }),
        h('div', { class: 'panel' }, h('div', { class: 'mono mute', id: 'cNo' }), h('div', { class: 'chances', id: 'cCh' }),
          h('div', { class: 'disp mono', id: 'cDisp' }), h('div', { class: 'keys', id: 'cKeys' }),
          h('button', { class: 'pri big-btn', id: 'cSend' }, '제출'),
          h('div', { class: 'lockbar' }, h('div', { id: 'cLock' })), h('div', { class: 'stat', id: 'cStat' }))));
      this.view = cubeView($('cStage'), true);
      this.input = ''; this.pending = 0; this.lastUsed = -1; this.lastQ = -1;
      const press = k => { if (k === '지우기') this.input = ''; else if (k === '⌫') this.input = this.input.slice(0, -1); else if (this.input.length < 3) this.input += k; $('cDisp').textContent = this.input; };
      for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '지우기', '0', '⌫']) $('cKeys').append(h('button', { onclick: () => press(k) }, k));
      const send = () => {
        const R = S.race; if (!R || R.revealUntil || S.paused || !this.input || (R.countUntil || 0) > hostNow()) return;
        T.send({ k: 'answer', id, q: R.idx, step: 0, val: this.input }); this.pending = Date.now() + 4000;
        this.input = ''; $('cDisp').textContent = ''; this.update(el, id);
      };
      $('cSend').onclick = send;
      this.onKey = e => { if (!el.isConnected) return removeEventListener('keydown', this.onKey); if ((S.race && (S.race.countUntil || 0) > hostNow()) || $('cSend').disabled) return; if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter') send(); };
      addEventListener('keydown', this.onKey);
    },
    update(el, id) {
      const R = S.race; if (!R || !PROBS[R.idx]) return;
      this.view.set(R.idx);
      const m = raceMe(id, TRIES, LOCK_MS);
      if (R.idx !== this.lastQ || m.used !== this.lastUsed) this.pending = 0;
      if (R.idx !== this.lastQ) { this.input = ''; $('cDisp').textContent = ''; }
      this.lastQ = R.idx; this.lastUsed = m.used;
      $('cNo').textContent = `문제 ${R.idx + 1} / ${PROBS.length} · 남은 시간 ${R.revealUntil ? '-' : Math.max(0, Math.ceil((R.stepEnd - hostNow()) / 1000)) + '초'}`;
      const ch = $('cCh'); ch.innerHTML = '<span>이 문제 기회</span>';
      for (let i = 0; i < TRIES; i++) ch.append(h('i', { class: i < m.used ? 'used' : '' }));
      const waiting = Date.now() < this.pending;
      const can = !R.revealUntil && !S.paused && !m.done && m.lockLeft <= 0 && !waiting && !((R.countUntil || 0) > hostNow());
      $('cKeys').querySelectorAll('button').forEach(b => b.disabled = !can); $('cSend').disabled = !can;
      $('cLock').style.width = m.lockPct + '%';
      let st;
      if (R.revealUntil) st = '정답 공개 중… 곧 다음 문제가 나와요.';
      else if (S.paused) st = '잠시 멈췄어요.';
      else if (waiting) st = '답을 보냈어요. 확인 중…';
      else if (m.ok) st = '<b>정답!</b> 다른 반이 맞힐 때까지 기다려요.';
      else if (m.done) st = '이 문제의 기회를 다 썼어요. 다음 문제를 기다려요.';
      else if (m.lockLeft > 0) st = `아쉽지만 정답이 아니에요. <b>${Math.ceil(m.lockLeft / 1000)}초</b> 뒤에 한 번 더 낼 수 있어요.`;
      else st = m.used === 1 ? '기회가 <b>1번</b> 남았어요. 꼼꼼히 세어 봐요!' : '끌어서 돌려 보며 세어요. 틀리면 10초 동안 못 내요.';
      $('cStat').innerHTML = st;
    }
  }
};
})();
