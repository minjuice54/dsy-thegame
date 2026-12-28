// =====================================================================
//  1교시 설명 모드 — 진행자가 [다음]을 누르면 7개 반 전자칠판이 같은 설명 화면으로 넘어간다
// =====================================================================
'use strict';
const PRACTICE_URL = 'https://숏.한국/dsy/연습게임/';
const PRACTICE_MS = 10 * 60 * 1000;
const REP_URL_TEXT = 'minjuice54.github.io/dsy-thegame/event/?role=rep';
const GIMG = n => 'assets/guide/' + n;

const GUIDE = [
  { id: 'pre', name: '연습게임 접속 (방송 전)',
    note: '방송 전 대기 화면이에요. 크롬북을 꺼내 연습게임에 접속해 보게 하고, 일찍 온 반은 미리 해 봐도 돼요. 방송을 시작할 때 "크롬북을 덮어 주세요" 하고 [다음 ▶]을 누르면 로고 화면이 나와요.' },
  { id: 'open', name: '오프닝 (로고)',
    note: '"크롬북을 덮고 화면을 봐 주세요. DSY : THE GAME, 최강반을 가려라!"' },
  { id: 'areas', name: '6개 영역 소개',
    note: '여러분은 6개의 영역에서 대결을 펼칩니다! 기억력의 인지, 눈썰미의 관찰, 계산의 수리, 몸으로 하는 신체, 말의 언어, 머리를 쓰는 추리. 반에서 잘하는 친구가 다 다르니까 모두가 주인공이에요.' },
  { id: 'score', name: '점수 방식',
    note: '게임마다 점수를 만점 기준으로 바꿔 더해요. 신체 200점, 나머지 100점, 모두 700점. 게임이 끝날 때마다 이번 게임 순위와 종합 순위가 나와요.' },
  { id: 'game', g: 'flags', name: '만국기', area: '인지영역', tags: ['대표 4명', '반별 합산', '100점'],
    rules: ['국기가 한 장씩 빠르게 지나가요. 잘 보고 외워요.', '국기 판에서 방금 본 국기를 <b>정해진 개수만큼</b> 골라 제출해요. (30초)', '비슷하게 생긴 <b>함정 국기</b>를 조심!', '맞힌 만큼 점수, 다 맞히면 빠를수록 보너스. 대표 4명 점수를 더해요.'],
    shots: [['flags1.webp', '① 지나가는 국기를 외워요'], ['flags2.webp', '② 본 국기를 개수에 맞춰 골라요'], ['flags3.webp', '전자칠판에서도 같은 화면을 함께 봐요']],
    note: '만국기는 대표 4명이 모두 각자 풀고 점수를 더해요. 개수를 딱 맞춰야 제출돼요.' },
  { id: 'game', g: 'spot', name: '달라진 그림 찾기', area: '관찰영역', tags: ['대표 4명', '선착순 1·2·3등', '100점'],
    rules: ['그림을 <b>50초</b> 동안 외워요. 커튼이 닫혔다 열리면 <b>5곳</b>이 달라져 있어요.', '달라진 곳을 눌러 <b>✓ 표시</b>하고 제출! 기회 2번, 틀리면 10초 기다려요.', '틀려도 <b>맞은 곳은 초록 ✓로 남아요.</b> 나머지만 다시 찾으면 돼요.', '먼저 다 찾은 세 반 <b>30·20·10점</b>, 다 못 찾아도 <b>1곳당 2점!</b>'],
    shots: [['spot1.webp', '① 50초 동안 그림 외우기'], ['spot2.webp', '② 커튼이 닫히는 암실'], ['spot3.webp', '③ 달라진 곳을 눌러 표시']],
    note: '7개 반 대표 28명이 같은 그림을 동시에 풀어요. 먼저 다 찾은 세 반이 30·20·10점, 나머지 반도 찾은 개수만큼 점수를 받아요.' },
  { id: 'game', g: 'cube', name: '큐브 세기', area: '수리영역', tags: ['대표 4명', '선착순 1·2·3등', '100점'],
    rules: ['쌓인 큐브를 <b>돌려 보며</b> 모두 몇 개인지 세요.', '숫자를 넣고 제출! 기회 2번, 틀리면 10초 기다려요.', '먼저 맞힌 세 반이 <b>30·20·10점</b>을 받아요.', '3등이 나오면 정답 공개 → 다음 문제 3·2·1!'],
    shots: [['cube1.webp', '① 큐브를 끌어서 돌려 보기'], ['cube2.webp', '② 개수를 넣고 제출'], ['cube3.webp', '③ 정답 공개'], ['cube4.webp', '④ 다음 문제 카운트다운']],
    note: '뒤에 숨은 큐브까지 세야 해요. 찍으면 기회만 날아가요.' },
  { id: 'game', g: 'motion', name: '모션 게임 6종', area: '신체영역', tags: ['대표 14명', '반별 합산', '200점', '3교시 · 오늘은 설명만'],
    rules: ['전자칠판 <b>카메라 앞에서 몸으로</b> 하는 게임 6가지예요.', '게임마다 <b>2라운드</b>, 라운드마다 다른 대표가 나와요. (협동 벽은 2명씩)', '마음 바구니 → 두더지 잡기 → 장애물 피하기 → 나쁜 말 자르기 → 벽 통과하기 → 협동 벽 통과하기', '게임마다 점수가 자동으로 올라가요. 6게임 모두 합쳐 200점 만점!'],
    shots: [['motion1.webp', '① 마음 바구니 · 좋은 말 하트만 담기'], ['motion2.webp', '② 두더지 잡기 · 손발로 터치'], ['motion3.webp', '③ 장애물 피하기 · 점프! 숙이기!'], ['motion4.webp', '④ 나쁜 말 자르기 · 하트는 남기기'], ['motion5.webp', '⑤ 벽 통과하기 · 구멍 모양대로 자세'], ['motion6.webp', '⑥ 협동 벽 통과하기 · 두 명 합체 자세']],
    note: '신체영역은 3교시에 전자칠판 카메라 앞에서 해요. 오늘은 화면만 보고 연습은 하지 않아요. 화면 속 막대 사람이 바로 대표 학생의 몸이에요.' },
  { id: 'game', g: 'calib', name: '모션 게임 시작 자세', area: '신체영역', tags: ['가장 중요!', '양팔 벌리고 가만히'],
    rules: ['칠판에서 <b>2m 앞 바닥 테이프</b> 위에 서요.', '<b>양팔을 옆으로 쭉 벌리고 가만히!</b> 카메라가 자동으로 확대돼 윤곽선에 맞춰져요.', '초록 막대가 다 찰 때까지(<b>약 2초</b>) 그대로 → 3·2·1 시작!', '발이 잘려 보여도 <b>뒤로 가지 마세요.</b> 다른 학생은 팔을 벌리지 말고 앉아 있어요.'],
    shots: [['calib1.webp', '① 양팔을 벌리면 화면이 윤곽선에 맞춰져요'], ['calib2.webp', '② 몸 크기 재는 중 · 그대로 있어요'], ['calib3.webp', '③ 3·2·1 시작!']],
    note: '카메라가 양팔을 벌린 사람을 대표로 알아보고 화면을 자동으로 확대해요. 대표가 움직이거나 다른 학생이 팔을 벌리면 처음부터 다시 맞춰요. 가만히 서 있는 게 가장 중요해요.' },
  { id: 'game', g: 'word', name: '히든 워드', area: '언어영역', tags: ['대표 4명', '선착순 1·2·3등', '100점'],
    rules: ['숨은 단어 하나를 맞혀요. 힌트 단어가 <b>40초마다 하나씩</b>, 최대 7개 열려요.', '글자 수 칸은 <b>4번째 힌트부터</b> 보여요.', '힌트마다 기회 2번, 틀리면 5초 기다려요.', '먼저 맞힌 세 반이 <b>30·20·10점</b>! 세 반이 나오면 다음 단어로.'],
    shots: [['word1.webp', '① 첫 번째 힌트'], ['word2.webp', '② 힌트가 하나씩 더 열려요'], ['word3.webp', '③ 정답 공개']],
    note: '띄어쓰기는 상관없어요. 모르겠으면 패스하고 다음 힌트를 기다려도 돼요.' },
  { id: 'game', g: 'murdoku', name: '머토쿠', area: '추리영역', tags: ['대표 4명', '선착순 1·2·3등', '100점', '20분'],
    rules: ['사건 브리핑을 보고, 용의자들의 <b>단서</b>를 읽어요.', '가로줄·세로줄마다 사람(또는 증거물)이 <b>딱 하나씩</b>!', '<b>의자·러그·침대 칸에는 사람이 있을 수 있어요!</b> (책상·화분 칸은 안 돼요)', '<b>증거물과 같은 방</b>에 있던 사람이 범인! 먼저 맞힌 세 반 <b>30·20·10점</b>.'],
    shots: [['murdoku1.webp', '① 사건 브리핑'], ['murdoku2.webp', '② 단서를 읽고 사건 보드에 표시'], ['murdoku3.webp', '③ 다 놓으면 범인 지목']],
    note: '머토쿠는 가장 어려워서 다음 화면에서 예시 사건을 함께 풀어 볼게요. 머토쿠를 하는 동안은 종합 순위가 비밀이에요.' },
  { id: 'mdex', name: '머토쿠 예시', steps: 13,
    note: '[다음]을 누를 때마다 한 단계씩 풀려요. 화면의 설명을 읽어 주며 반 전체가 함께 답을 말해 보게 하세요.' },
  { id: 'common', name: '공통 규칙',
    note: '대표가 아닌 학생이 답을 말하면 감점이에요. 응원은 마음껏 해도 돼요.' },
  { id: 'practice', name: '연습 시간',
    note: '이제 크롬북을 열고 연습 페이지로 들어가세요. 10분 동안 관심 있는 게임 2~3개를 해 보고, 맡고 싶은 게임을 생각해 두세요.' },
  { id: 'pick', name: '대표 정하기',
    note: '반별로 담임 선생님과 대표를 정해요. 전자칠판 표를 눌러 이름을 써 넣을 수 있어요.' },
  { id: 'seat', name: '대표석 준비',
    note: '대표석 크롬북 4대에서 대표 입장 링크를 열고, 우리 반 번호를 눌러 주세요. 학번은 게임이 시작되기 직전에 그 게임 대표가 입력해요.' }
];
const AREAS6 = [
  ['인지영역', '만국기', '스쳐 가는 국기를 외워서 골라라!', 'flags1.webp', '2교시'],
  ['관찰영역', '달라진 그림 찾기', '커튼이 열리면 달라진 5곳을 찾아라!', 'spot1.webp', '2교시'],
  ['수리영역', '큐브 세기', '숨은 큐브까지 몇 개인지 세어라!', 'cube1.webp', '2교시'],
  ['신체영역', '모션 게임 6종', '카메라 앞에서 몸으로 대결하라!', 'motion6.webp', '3교시'],
  ['언어영역', '히든 워드', '하나씩 열리는 힌트로 숨은 단어를 맞혀라!', 'word1.webp', '3교시'],
  ['추리영역', '머토쿠', '단서를 모아 범인을 지목하라!', 'murdoku1.webp', '4교시']
];
const QUIZ = {"flags": {"q": "국기는 몇 개를 골라도 제출할 수 있다?", "a": "X", "why": "정해진 개수를 딱 맞춰야 제출돼요. (시간이 끝나면 고른 만큼 자동 제출)"}, "spot": {"q": "틀리게 제출하면 내가 한 표시가 모두 지워진다?", "a": "X", "why": "맞은 곳은 초록 체크로 남아요! 나머지만 다시 찾으면 돼요."}, "cube": {"q": "틀리면 바로 다시 답을 낼 수 있다?", "a": "X", "why": "10초 기다려야 해요. 기회는 문제마다 2번! 찍으면 손해예요."}, "calib": {"q": "모션 게임을 시작할 때는 양팔을 벌리고 가만히 서 있어야 한다?", "a": "O", "why": "카메라가 양팔 벌린 사람을 대표로 알아보고 화면을 맞춰요. 다른 친구는 팔을 벌리면 안 돼요!"}, "word": {"q": "한 반이 정답을 맞히면 바로 다음 단어로 넘어간다?", "a": "X", "why": "세 반이 맞힐 때까지 힌트가 계속 열려요. 먼저 맞힌 세 반이 30·20·10점!"}, "murdoku": {"q": "의자·러그·침대 칸에는 사람이 있을 수 있다?", "a": "O", "why": "앉거나 누워 있을 수 있어요! 책상·화분·사물함 칸에는 설 수 없어요."}};
const QUIZ_ON = ['murdoku'];   // 시간 때문에 머토쿠 + 공통 규칙 퀴즈만 (나머지는 QUIZ에 남겨 둠)
// 게임 설명 뒤 OX 퀴즈 (다음을 누르면 정답 공개). 신체는 시작 자세 화면 뒤
for (let k = GUIDE.length - 1; k >= 0; k--) {
  const sl = GUIDE[k], key = sl.g === 'motion' ? null : sl.g;
  if (sl.id === 'game' && key && QUIZ[key] && QUIZ_ON.includes(key)) GUIDE.splice(k + 1, 0, { id: 'quiz', name: 'OX 퀴즈 · ' + (key === 'calib' ? '신체' : sl.name), steps: 2, ...QUIZ[key],
    note: '반 전체가 머리 위로 두 팔로 O 또는 X를 만들어 보게 하세요. [다음]을 누르면 정답이 나와요.' });
}
GUIDE.splice(GUIDE.findIndex(x => x.id === 'common') + 1, 0, { id: 'quiz', name: 'OX 퀴즈 · 공통 규칙', steps: 2, q: '대표가 아닌 친구가 답을 크게 말해 줘도 된다?', a: 'X', why: '감점이에요! 응원과 박수만 마음껏 해요.', note: '반 전체가 O·X를 만들어 보게 하세요.' });
const RULE_KEY = { motion: 'calib' };   // 게임 직전 규칙 카드: 신체영역은 시작 자세 설명을 보여 준다
function guideEntry(gid) { const k = RULE_KEY[gid] || gid; return GUIDE.find(x => x.id === 'game' && x.g === k); }
function guideRules(gid) { const e = guideEntry(gid); return e ? e.rules : []; }
function guideRuleCard(gid) {
  const e = guideEntry(gid); if (!e) return null;
  const show = h('div', { class: 'gdShow' }), cap = h('div', { class: 'cap' });
  e.shots.forEach(([src], k) => show.append(h('img', { src: GIMG(src), alt: '', class: k ? '' : 'on' })));
  show.append(cap); cap.textContent = e.shots[0][1];
  let k = 0; const iv = setInterval(() => { if (!show.isConnected) return clearInterval(iv); k = (k + 1) % e.shots.length;
    show.querySelectorAll('img').forEach((im, j) => im.classList.toggle('on', j === k)); cap.textContent = e.shots[k][1]; }, 3400);
  const ol = h('ol'); e.rules.forEach(r => { const li = h('li'); li.innerHTML = r; ol.append(li); });
  return h('div', { class: 'gdGame rr' }, show, h('div', { class: 'gdRules' }, ol));
}
const MOTION6 = [
  ['마음 바구니', '두 손으로 바구니를 들고 좋은 말(하트)만 담기', '#ffc2d1'],
  ['두더지 잡기', '나타난 두더지를 손발로 빠르게 터치', '#caffbf'],
  ['장애물 피하기', '점프·숙이기·옆으로 한 걸음!', '#ffd6a5'],
  ['나쁜 말 자르기', '가시 구름은 자르고 하트는 남기기', '#d0b8ff'],
  ['벽 통과하기', '다가오는 벽 구멍에 몸 모양 맞추기', '#a0c4ff'],
  ['협동 벽 통과하기', '두 명이 함께 합체 자세로 통과 (2인)', '#cdb4db']
];

// ---------- 스타일 ----------
(() => { const st = document.createElement('style'); st.textContent = `
#board.guideMode .bbody { grid-template-columns: 1fr; padding: 0; } #board.guideMode #bSide { display: none; }
.gd { position: absolute; inset: 0; padding: 3vh 3.4vw 2.6vh; display: flex; flex-direction: column; gap: 2vh; animation: gdIn .45s ease-out; }
@keyframes gdIn { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.gdHead { display: flex; align-items: baseline; gap: 1.2vw; }
.gdHead .k { font-size: 1.7vh; letter-spacing: .4em; color: var(--violet); font-family: "Courier New", monospace; }
.gdHead h2 { margin: 0; font-size: 5.4vh; color: var(--gold); }
.gdHead .pg { margin-left: auto; font-size: 1.8vh; color: var(--mute); }
.gdTags { display: flex; gap: .6vw; flex-wrap: wrap; }
.gdTags span { background: #2a2214; border: 1px solid #5b4a2a; color: var(--gold); border-radius: 99px; padding: .5vh 1vw; font-size: 2vh; font-weight: 800; }
.gdGame { flex: 1; min-height: 0; display: grid; grid-template-columns: 1.9fr 1fr; gap: 2vw; }
.gdShow { position: relative; border-radius: 16px; overflow: hidden; border: 1px solid var(--line); background: #000; }
.gdShow img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0; transition: opacity .8s; }
.gdShow img.on { opacity: 1; }
.gdShow .cap { position: absolute; left: 0; right: 0; bottom: 0; padding: 1.4vh 1.4vw; background: linear-gradient(transparent, rgba(0,0,0,.85)); font-size: 2.6vh; font-weight: 800; color: #fff; }
.gdShow .dots { position: absolute; top: 1.2vh; right: 1.2vw; display: flex; gap: .4vw; }
.gdShow .dots i { width: 1vh; height: 1vh; border-radius: 50%; background: rgba(255,255,255,.35); } .gdShow .dots i.on { background: var(--gold); }
.gdRules { display: flex; flex-direction: column; gap: 1.6vh; justify-content: center; }
.gdRules ol { margin: 0; padding: 0; list-style: none; counter-reset: r; display: flex; flex-direction: column; gap: 1.8vh; }
.gdRules li { counter-increment: r; position: relative; padding-left: 4.4vh; font-size: 2.6vh; line-height: 1.45; }
.gdRules li::before { content: counter(r); position: absolute; left: 0; top: .2vh; width: 3.3vh; height: 3.3vh; border-radius: 50%; background: var(--gold); color: #1d1408; font-weight: 900; font-size: 2vh; display: grid; place-items: center; }
.gdRules b, .gdBig b { color: var(--gold); }
.gdCenter { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2.4vh; text-align: center; }
.gd.gdTitle { align-items: center; justify-content: center; gap: 3vh; padding: 0; }
.gd.gdTitle img { max-width: 92vw; max-height: 74vh; border-radius: 10px; animation: gdZoom 1.2s ease-out; }
.gd.gdTitle .heroSub { font-size: 4.6vh; letter-spacing: .5em; color: var(--gold); font-weight: 900; }
.gd.gdTitle { gap: 2vh; } .gd.gdTitle > img { max-height: 68vh; }
.gd.gdPreSlide { gap: 4vh; justify-content: center; align-items: center; text-align: center; } .gdPreSlide .k { color: var(--gold); letter-spacing: .4em; font-size: 2.4vh; }
.gdPreSlide .p1 { font-size: 6vh; font-weight: 900; } .gdPreSlide .p1 b { color: var(--gold); }
.gdPreSlide .gdPre { animation: none; } .gdPreSlide .gdPre .gdQR img { width: 30vh; height: 30vh; } .gdPreSlide .gdPre .gdUrl { font-size: 6vh; }
.gdPreSlide .gdPre .p2 { font-size: 3.2vh; line-height: 1.5; text-align: left; } .gdPreSlide .p3 { font-size: 3.4vh; color: #d9cba6; } .gdPreSlide .p3 b { color: #fff; }
.gdPre { display: flex; align-items: center; gap: 2.4vw; background: rgba(14,12,8,.85); border: 1px solid var(--line); border-radius: 16px; padding: 1.8vh 2.4vw; animation: rise .6s .6s both; }
.gdPre .gdQR img { width: 19vh; height: 19vh; } .gdPre .pTxt { display: flex; flex-direction: column; gap: 1.4vh; align-items: flex-start; }
.gdPre .p1 { font-size: 3.4vh; font-weight: 800; } .gdPre .p1 b { color: var(--gold); } .gdPre .gdUrl { font-size: 4.6vh; padding: 1vh 1.8vw; }
.gdPre .p2 { font-size: 2.6vh; color: #d9cba6; } .gdPre .p2 b { color: #fff; }
@keyframes gdZoom { from { opacity: 0; transform: scale(1.08); } to { opacity: 1; transform: none; } }
.gdAreasHead { text-align: center; } .gdAreasHead .k { font-size: 1.9vh; letter-spacing: .5em; color: var(--violet); font-family: "Courier New", monospace; }
.gdAreasHead h2 { margin: .4vh 0 0; font-size: 6vh; color: var(--gold); animation: gdIn .6s both; }
.gdAreas { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: 1fr 1fr; gap: 1.6vw; }
.gdAreas .a { background: var(--panel); border: 1px solid #5b4a2a; border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; animation: gdPop .55s cubic-bezier(.2,1.4,.4,1) both; }
@keyframes gdPop { from { opacity: 0; transform: translateY(24px) scale(.9); } to { opacity: 1; transform: none; } }
.gdAreas .th { flex: 1; min-height: 0; background: #000; display: grid; place-items: center; overflow: hidden; }
.gdAreas .th img { width: 100%; height: 100%; object-fit: cover; }
.gdAreas .th .ic { font-size: 11vh; } .gdAreas .a:nth-child(4) .th { background: linear-gradient(135deg, #ffc2d1, #a0c4ff); }
.gdAreas .tx { padding: 1.3vh 1.2vw 1.5vh; display: flex; flex-direction: column; gap: .4vh; }
.gdAreas .tx small { color: var(--violet); font-weight: 800; font-size: 1.9vh; letter-spacing: .08em; }
.gdAreas .tx b { font-size: 3.4vh; color: var(--gold); } .gdAreas .tx span { font-size: 2.3vh; }
.gdBig { font-size: 3.4vh; line-height: 1.6; }
.gdOpen img { max-height: 46vh; max-width: 80vw; border-radius: 14px; }
.gdFlow { display: flex; gap: 1.4vw; align-items: stretch; }
.gdFlow .per { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 1.6vh 1.6vw; min-width: 16vw; }
.gdFlow .per b { display: block; color: var(--gold); font-size: 2.4vh; margin-bottom: .8vh; } .gdFlow .per span { font-size: 2.5vh; line-height: 1.6; }
table.gdT { border-collapse: collapse; font-size: 2.7vh; min-width: 56vw; }
table.gdT th, table.gdT td { border-bottom: 1px solid var(--line); padding: 1.1vh 1.4vw; text-align: left; }
table.gdT th { color: var(--mute); font-size: 2vh; } table.gdT td.n { text-align: right; font-weight: 900; color: var(--gold); }
table.gdT tr.sum td { border-top: 2px solid var(--gold); font-weight: 900; }
.gdPts { display: flex; flex-direction: column; gap: 1.1vh; font-size: 2.5vh; color: var(--silver); text-align: left; }
.gdMo { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: 1fr 1fr; gap: 1.4vw; }
.gdMo .c { border-radius: 16px; padding: 2.4vh 1.6vw; color: #1d1a15; display: flex; flex-direction: column; gap: 1vh; animation: gdIn .5s both; }
.gdMo .c small { font-weight: 900; opacity: .6; font-size: 1.9vh; } .gdMo .c b { font-size: 3.6vh; } .gdMo .c span { font-size: 2.5vh; line-height: 1.4; }
.gdFrame { flex: 1; min-height: 0; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: #000; }
.gdFrame iframe { width: 100%; height: 100%; border: 0; display: block; }
.gdRulesBig { display: grid; grid-template-columns: 1fr 1fr; gap: 1.6vw; width: 86vw; }
.gdRulesBig div { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 2.4vh 1.8vw; font-size: 2.8vh; line-height: 1.5; text-align: left; }
.gdRulesBig div i { font-style: normal; font-size: 4.4vh; display: block; margin-bottom: .6vh; }
.gdRulesBig div.warn { border-color: #7a2a38; background: #2a1418; }
.gdUrl { font-size: 6.4vh; font-weight: 900; color: var(--gold); background: #0e0c08; border: 2px solid var(--gold); border-radius: 16px; padding: 1.6vh 2.6vw; letter-spacing: .02em; }
.gdRow { display: flex; gap: 3vw; align-items: center; justify-content: center; }
.gdQR { background: #fff; padding: 1vh; border-radius: 12px; } .gdQR img { width: 22vh; height: 22vh; display: block; image-rendering: pixelated; }
.gdTimer { font-family: "Courier New", monospace; font-size: 13vh; font-weight: 900; color: var(--silver); line-height: 1; }
.gdTimer.low { color: #ff8a8a; }
.gdEnd { position: absolute; inset: 0; background: rgba(10,9,7,.94); display: grid; place-items: center; text-align: center; animation: gdIn .4s; z-index: 3; }
.gdEnd b { display: block; font-size: 9vh; color: var(--gold); } .gdEnd span { font-size: 4vh; }
table.gdPick { border-collapse: separate; border-spacing: .5vw .8vh; width: 92vw; }
table.gdPick th { text-align: left; font-size: 2.5vh; color: var(--gold); white-space: nowrap; padding-right: .6vw; }
table.gdPick td { background: #0e0c08; border: 1px solid var(--line); border-radius: 10px; height: 5.4vh; font-size: 2.5vh; text-align: center; outline: none; min-width: 5vw; }
table.gdPick td:focus { border-color: var(--gold); }
.gdPick2 { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 2.4vw; }
.pkCol { display: flex; flex-direction: column; gap: .9vh; min-height: 0; }
.pkHead { display: flex; align-items: baseline; gap: .8vw; padding-bottom: .6vh; border-bottom: 1px solid var(--line); }
.pkHead b { color: var(--gold); font-size: 2.6vh; } .pkHead span { color: var(--mute); font-size: 1.9vh; }
.pkRow { flex: 1; min-height: 0; max-height: 9vh; display: grid; grid-template-columns: 11vw 1fr; gap: .8vw; align-items: stretch; }
.pkRow .pn { display: flex; align-items: center; font-size: 2.3vh; font-weight: 800; line-height: 1.2; }
.pcs { display: grid; gap: .5vw; } .pcs.four { grid-template-columns: repeat(4, 1fr); } .pcs.two { grid-template-columns: 1fr 1fr; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: .4vw; }
.pc { background: #0e0c08; border: 1px solid var(--line); border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 2.4vh; outline: none; overflow: hidden; white-space: nowrap; min-height: 4.4vh; }
.pc:focus { border-color: var(--gold); } .pc:empty::before { content: attr(data-ph); color: #4d4536; font-size: 1.7vh; }
.gd.gdQuiz .qQ { font-size: 5.4vh; font-weight: 900; max-width: 80vw; line-height: 1.35; }
.qOX { display: flex; gap: 8vw; } .qOX div { width: 24vh; height: 24vh; border-radius: 50%; display: grid; place-items: center; font-size: 17vh; font-weight: 900; transition: all .5s; }
.qOX .o { color: #4aa8ff; border: 1.2vh solid #4aa8ff; } .qOX .x { color: #ff5a6e; border: 1.2vh solid #ff5a6e; border-radius: 22px; }
.gd.rev .qOX div:not(.right) { opacity: .15; transform: scale(.8); } .gd.rev .qOX .right { transform: scale(1.12); box-shadow: 0 0 60px rgba(243,210,127,.5); }
.qWhy { font-size: 3.4vh; color: var(--gold); font-weight: 800; opacity: 0; transform: translateY(10px); transition: all .5s .3s; max-width: 80vw; } .gd.rev .qWhy { opacity: 1; transform: none; }
.readyRules { height: 100%; display: flex; flex-direction: column; gap: 1.6vh; padding: 2vh 2.4vw 1vh; box-sizing: border-box; }
.readyRules .rrHead { display: flex; align-items: baseline; gap: 1vw; } .readyRules .rrHead span { color: var(--violet); font-size: 2vh; letter-spacing: .3em; }
.readyRules .rrHead b { font-size: 5vh; color: var(--gold); } .readyRules .rrHead em { font-style: normal; margin-left: auto; color: var(--mute); font-size: 2vh; }
.readyRules .gdGame.rr { flex: 1; min-height: 0; } .readyRules .warn { text-align: center; margin: 0; font-size: 2.2vh; }
.readyRules .seats { justify-content: center; }
.ruleCard { max-width: 820px; margin: 3vh auto; background: var(--panel); border: 1px solid var(--line); border-radius: 18px; padding: 3vh 3vw; text-align: center; }
.ruleCard h2 { margin: .6vh 0 2vh; color: var(--gold); font-size: 30px; } .ruleCard .sub { color: var(--mute); }
.ruleList { text-align: left; margin: 0 0 3vh; padding-left: 1.4em; display: flex; flex-direction: column; gap: 14px; font-size: 21px; line-height: 1.5; } .ruleList b { color: var(--gold); }
.ruleBtn { font-size: 26px; padding: 16px 40px; } .ruleBtn:disabled { opacity: .9; background: #1c3a2c; color: var(--green); border-color: var(--green); }
.gdCheck { display: flex; flex-direction: column; gap: 1.6vh; font-size: 2.8vh; text-align: left; }
.gdCheck div::before { content: '☐ '; color: var(--gold); }
.gdSeats { display: flex; gap: 1vw; justify-content: center; } .gdSeats i { width: 7vh; height: 5vh; border-radius: 8px; border: 2px dashed var(--line); display: grid; place-items: center; font-style: normal; font-size: 3vh; }
.gdSeats i.on { border: 2px solid var(--green); background: #1c3a2c; }
.gdSeatN { font-size: 4.4vh; font-weight: 900; } .gdSeatN b { color: var(--green); }
.gdSmall { font-size: 2.2vh; color: var(--mute); }
#hGuideBox .gNow { font-size: 18px; font-weight: 900; margin: 8px 0 4px; } #hGuideBox .gNote { background: #0e0c08; border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; line-height: 1.6; font-size: 15px; }
#hGuideBox .gExtra { margin-top: 8px; font-size: 14px; color: var(--mute); }
.gjCard { max-width: 760px; margin: 6vh auto; text-align: center; background: var(--panel); border: 1px solid var(--line); border-radius: 18px; padding: 4vh 3vw; }
.gjCard h2 { margin: 0 0 1vh; color: var(--gold); } .gjBtns { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 3vh; }
.gjBtns button { font-size: 26px; padding: 18px 0; } .gjOk { font-size: 30px; font-weight: 900; color: var(--green); margin: 2vh 0; }
`; document.head.append(st); })();

// ---------- 진행자 ----------
function guideHost(S, publish, now, online) {
  const anchor = document.querySelector('#host main > div');
  const box = h('div', { class: 'box', id: 'hGuideBox' },
    h('h3', {}, '1교시 게임 설명 (누르면 7개 반 전자칠판이 함께 넘어가요 · 키보드 ← → 도 돼요)'),
    h('div', { class: 'ctrl' }, h('button', { class: 'gold', id: 'gStart' }, '설명 시작'), h('button', { id: 'gPrev' }, '◀ 이전'), h('button', { class: 'pri', id: 'gNext' }, '다음 ▶'), h('button', { id: 'gTimer' }, '연습 타이머 다시 (10분)'), h('button', { id: 'gEnd' }, '설명 끝내기 → 대기 화면')),
    h('div', { class: 'gNow', id: 'gNow' }), h('div', { class: 'gNote', id: 'gNote' }), h('div', { class: 'gExtra', id: 'gExtra' }));
  anchor.prepend(box);
  const G = () => S.guide || (S.guide = { i: 0, sub: 0, t: now() });
  const go = (i, sub) => { const g = G(); i = Math.max(0, Math.min(GUIDE.length - 1, i)); if (i !== g.i) g.t = now(); g.i = i; g.sub = sub; S.phase = 'guide'; publish(); };
  const next = () => { const g = G(), sl = GUIDE[g.i]; if (sl.steps && g.sub < sl.steps - 1) go(g.i, g.sub + 1); else go(g.i + 1, 0); };
  const prev = () => { const g = G(); if (g.sub > 0) go(g.i, g.sub - 1); else go(g.i - 1, 0); };
  $('gStart').onclick = () => { S.guide = { i: 0, sub: 0, t: now() }; S.phase = 'guide'; publish(); };
  $('gNext').onclick = next; $('gPrev').onclick = prev;
  $('gTimer').onclick = () => { G().t = now(); publish(); };
  $('gEnd').onclick = () => { S.phase = 'lobby'; publish(); };
  addEventListener('keydown', e => {
    if (S.phase !== 'guide' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); next(); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
  });
  setInterval(() => { if (S.phase === 'guide') render(); }, 1000);
  function render() {
    const on = S.phase === 'guide', g = G(), sl = GUIDE[g.i];
    $('gPrev').disabled = $('gNext').disabled = $('gEnd').disabled = !on;
    $('gStart').textContent = on ? '처음부터' : '설명 시작';
    $('gTimer').classList.toggle('hide', !(on && sl.id === 'practice'));
    $('gNow').textContent = on ? `${g.i + 1} / ${GUIDE.length} · ${sl.name}` + (sl.steps ? ` (${g.sub + 1}/${sl.steps}단계)` : '') + (GUIDE[g.i + 1] && !(sl.steps && g.sub < sl.steps - 1) ? `   → 다음: ${GUIDE[g.i + 1].name}` : '') : '설명 모드가 꺼져 있어요. [설명 시작]을 누르면 전자칠판이 설명 화면으로 바뀌어요.';
    $('gNote').textContent = on ? '진행 멘트: ' + sl.note : '';
    $('gNote').classList.toggle('hide', !on);
    let extra = '';
    if (on && sl.id === 'practice') extra = '연습 남은 시간 ' + fmtTime(PRACTICE_MS - (now() - g.t));
    if (on && sl.id === 'seat') { const cnt = seatCounts(S); extra = '대표석 준비: ' + CLS().map(c => `${c}반 ${cnt[c]}/4`).join(' · '); }
    $('gExtra').textContent = extra;
  }
  return render;
}
function seatCounts(S) {
  const on = new Set(S.online || []), out = {};
  for (const c of CLS()) out[c] = 0;
  for (const id in (S.seatOk || {})) { const c = S.seatOk[id]; if (on.has(id) && out[c] != null) out[c]++; }
  return out;
}

// ---------- 전자칠판 ----------
function guideBoard(main, cls, mem) {
  const g = S.guide || { i: 0, sub: 0, t: 0 }, sl = GUIDE[g.i] || GUIDE[0];
  const key = g.i + ':' + g.t;
  if (mem.key !== key || !main.querySelector('.gd')) {
    clearInterval(mem.iv); mem.key = key; mem.sub = -1;
    main.innerHTML = ''; main.classList.remove('rankStage');
    const root = h('div', { class: 'gd' }); main.append(root);
    buildSlide(root, sl, cls, mem);
  }
  if (sl.id === 'mdex' && mem.sub !== g.sub) { mem.sub = g.sub; const f = main.querySelector('iframe'); const st = main.querySelector('.pg');
    if (st) st.textContent = `${g.sub + 1} / ${sl.steps}단계`;
    if (f) { try { f.contentWindow.postMessage({ guideStep: g.sub }, '*'); } catch (e) {} } }
  if (sl.id === 'quiz' && mem.sub !== g.sub) { mem.sub = g.sub; const r = main.querySelector('.gd'); if (r) r.classList.toggle('rev', g.sub >= 1); if (g.sub >= 1 && typeof SFX !== 'undefined') try { SFX.win(); } catch (e) {} }
  if (sl.id === 'practice') {
    const left = PRACTICE_MS - (hostNow() - g.t), t = main.querySelector('.gdTimer');
    if (t) { t.textContent = fmtTime(left); t.classList.toggle('low', left < 60000); }
    const end = main.querySelector('.gdEnd'); if (end) end.classList.toggle('hide', left > 0);
  }
  if (sl.id === 'seat') {
    const n = seatCounts(S)[cls], el = main.querySelector('.gdSeatN');
    if (el && el.dataset.n !== String(n)) { el.dataset.n = n; el.innerHTML = `우리 반 대표석 크롬북 <b>${n}</b> / 4 준비`;
      main.querySelectorAll('.gdSeats i').forEach((s, k) => { s.classList.toggle('on', k < n); s.textContent = k < n ? '✓' : ''; }); }
  }
}
function buildSlide(root, sl, cls, mem) {
  const head = (k, t, pg) => h('div', { class: 'gdHead' }, h('span', { class: 'k' }, k), h('h2', {}, t), pg ? h('span', { class: 'pg' }, pg) : null);
  const html = (tag, cl, s) => { const e = h(tag, { class: cl }); e.innerHTML = s; return e; };
  if (sl.id === 'open') {
    root.classList.add('gdTitle');
    root.append(h('img', { src: '../assets/title.jpg', alt: 'DSY : THE GAME' }), h('div', { class: 'heroSub' }, '최강반을 가려라'));
  } else if (sl.id === 'pre') {                          // 방송 전 대기: 크롬북을 꺼내 연습게임에 미리 접속
    root.classList.add('gdPreSlide');
    root.append(h('div', { class: 'k mono' }, 'DSY : THE GAME · 최강반을 가려라'),
      html('div', 'p1', '💻 크롬북을 꺼내 <b>연습게임</b>에 접속해 보세요!'),
      h('div', { class: 'gdPre' },
        h('div', { class: 'gdQR' }, h('img', { src: GIMG('qr-practice.png'), alt: '' })),
        h('div', { class: 'pTxt' }, h('div', { class: 'gdUrl' }, PRACTICE_URL),
          html('div', 'p2', '주소창에 입력하거나 QR을 찍어요.<br>먼저 들어온 친구는 <b>미리 해 봐도 돼요!</b>'))),
      html('div', 'p3', '📢 방송이 시작되면 <b>크롬북을 덮고</b> 화면을 봐요.'));
  } else if (sl.id === 'areas') {
    const grid = h('div', { class: 'gdAreas' });
    AREAS6.forEach(([area, name, desc, img, per, icon], i) => grid.append(h('div', { class: 'a', style: `animation-delay:${0.5 + i * 0.45}s` },
      h('div', { class: 'th' }, img ? h('img', { src: GIMG(img), alt: '' }) : h('span', { class: 'ic' }, icon)),
      h('div', { class: 'tx' }, h('small', {}, area + ' · ' + per), h('b', {}, name), h('span', {}, desc)))));
    root.append(h('div', { class: 'gdAreasHead' }, h('span', { class: 'k' }, '6 AREAS'), h('h2', {}, '6개의 영역에서 대결을 펼친다!')), grid);
  } else if (sl.id === 'score') {
    const t = h('table', { class: 'gdT' }, h('tr', {}, h('th', {}, '영역'), h('th', {}, '게임'), h('th', {}, '만점')));
    for (const gg of GAME_LIST) t.append(h('tr', {}, h('td', {}, gg.area), h('td', {}, gg.id === 'motion' ? '모션 게임 6종' : gg.name), h('td', { class: 'n' }, gg.max + '점')));
    t.append(h('tr', { class: 'sum' }, h('td', {}, '합계'), h('td', {}, ''), h('td', { class: 'n' }, GAME_LIST.reduce((a, b) => a + b.max, 0) + '점')));
    root.append(head('SCORE', '점수는 이렇게 매겨요'), h('div', { class: 'gdCenter' }, h('div', { class: 'gdRow' }, t,
      html('div', 'gdPts', '<div>🥇 선착순 게임은 모두 <b>먼저 맞힌 세 반 30·20·10점</b></div><div>🏁 게임마다 <b>1등 반 = 만점</b>, 나머지는 비율대로</div><div>🏁 게임이 끝날 때마다 <b>이번 게임 순위 → 종합 순위</b></div><div>📣 2교시 뒤 <b>중간 순위</b>, 4교시 <b>최종 순위</b></div><div>🔒 머토쿠를 하는 동안은 종합 순위가 <b>비밀</b></div><div>⚠️ 대표가 아닌 학생이 답을 말하면 <b>감점</b></div>'))));
  } else if (sl.id === 'game') {
    const show = h('div', { class: 'gdShow' }), dots = h('div', { class: 'dots' }), cap = h('div', { class: 'cap' });
    sl.shots.forEach(([src], k) => { show.append(h('img', { src: GIMG(src), alt: '', class: k ? '' : 'on' })); dots.append(h('i', { class: k ? '' : 'on' })); });
    show.append(dots, cap); cap.textContent = sl.shots[0][1];
    let k = 0; mem.iv = setInterval(() => { k = (k + 1) % sl.shots.length;
      show.querySelectorAll('img').forEach((im, j) => im.classList.toggle('on', j === k)); dots.querySelectorAll('i').forEach((d, j) => d.classList.toggle('on', j === k)); cap.textContent = sl.shots[k][1]; }, 3400);
    const ol = h('ol'); sl.rules.forEach(r => ol.append(html('li', '', r)));
    root.append(head(sl.area, sl.name), h('div', { class: 'gdTags' }, ...sl.tags.map(t => h('span', {}, t))), h('div', { class: 'gdGame' }, show, h('div', { class: 'gdRules' }, ol)));
  } else if (sl.id === 'motion') {
    root.append(head(sl.area, sl.name, '3교시 · 오늘은 설명만'), h('div', { class: 'gdTags' }, ...sl.tags.map(t => h('span', {}, t)), h('span', {}, '전자칠판 카메라 앞에서'), h('span', {}, '게임마다 2라운드')),
      h('div', { class: 'gdMo' }, ...MOTION6.map(([n, d, c], i) => { const e = h('div', { class: 'c', style: `background:${c};animation-delay:${i * 0.12}s` }, h('small', {}, (i + 1) + '번'), h('b', {}, n), h('span', {}, d)); return e; })),
      html('div', 'gdSmall', '대표가 칠판에서 2m 앞 바닥 테이프에 서서 양팔을 벌리면 시작! · 1등 반 기준 비율로 6게임 평균 × 200점'));
  } else if (sl.id === 'mdex') {
    root.append(head('EXAMPLE', '머토쿠 예시 사건 · 함께 풀어 봐요', '1 / ' + sl.steps + '단계'),
      h('div', { class: 'gdFrame' }, h('iframe', { src: '../games/murdoku.html?guide&step=' + ((S.guide || {}).sub || 0), title: '머토쿠 예시' })));
    mem.sub = (S.guide || {}).sub || 0;
  } else if (sl.id === 'quiz') {
    root.classList.add('gdQuiz');
    root.append(head('OX QUIZ', sl.name.replace('OX 퀴즈 · ', '') + ' 퀴즈'), h('div', { class: 'gdCenter' },
      h('div', { class: 'qQ' }, 'Q. ' + sl.q),
      h('div', { class: 'qOX' }, h('div', { class: 'o' + (sl.a === 'O' ? ' right' : '') }, 'O'), h('div', { class: 'x' + (sl.a === 'X' ? ' right' : '') }, 'X')),
      h('div', { class: 'qWhy' }, '정답 ' + sl.a + ' · ' + sl.why)));
    mem.sub = -1;
  } else if (sl.id === 'common') {
    root.append(head('RULES', '모든 게임 공통 규칙'), h('div', { class: 'gdCenter' }, h('div', { class: 'gdRulesBig' },
      html('div', '', '<i>💺</i>대표석에는 <b>크롬북 4대</b>. 게임마다 그 게임 대표 4명이 앉아요.'),
      html('div', '', '<i>🔢</i>게임이 시작되기 전, 대표는 <b>학번 4자리와 이름</b>을 입력해요.'),
      html('div', 'warn', '<i>🤫</i>대표가 아닌 학생이 <b>답을 소리 내어 말하면 감점</b>이에요!'),
      html('div', '', '<i>📣</i>응원과 박수는 <b>마음껏!</b> 문제는 전자칠판으로 함께 봐요.'))));
  } else if (sl.id === 'practice') {
    root.append(head('PRACTICE', '연습 시간 · 크롬북을 열어요!'), h('div', { class: 'gdCenter' },
      html('div', 'gdBig', '크롬북에서 아래 주소로 들어가세요'),
      h('div', { class: 'gdRow' }, h('div', { class: 'gdUrl' }, PRACTICE_URL), h('div', { class: 'gdQR' }, h('img', { src: GIMG('qr-practice.png'), alt: '' }))),
      h('div', { class: 'gdTimer' }, '10:00'),
      html('div', 'gdBig', '관심 있는 게임 <b>2~3개</b>를 해 보고, <b>내가 맡고 싶은 게임</b>을 생각해 두세요')),
      h('div', { class: 'gdEnd hide' }, html('div', '', '<b>연습 끝!</b><span>크롬북을 닫고 앞을 봐 주세요</span>')));
  } else if (sl.id === 'pick') {
    const KEY = 'dsy-pick2-' + cls; let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
    const cell = (id, ph) => { const d = h('div', { class: 'pc', contenteditable: 'true', 'data-ph': ph || '' }); d.textContent = saved[id] || '';
      d.oninput = () => { saved[id] = d.textContent; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }; return d; };
    const left = h('div', { class: 'pkCol' }, h('div', { class: 'pkHead' }, h('b', {}, '선착순·합산 게임'), h('span', {}, '게임마다 4명')));
    for (const n of ['만국기', '달라진 그림 찾기', '큐브 세기', '히든 워드', '머토쿠'])
      left.append(h('div', { class: 'pkRow' }, h('div', { class: 'pn' }, n), h('div', { class: 'pcs four' }, ...[0, 1, 2, 3].map(k => cell(n + k)))));
    const right = h('div', { class: 'pkCol' }, h('div', { class: 'pkHead' }, h('b', {}, '신체영역 · 모션 게임'), h('span', {}, '1라운드 · 2라운드 (모두 14명)')));
    for (const [n] of MOTION6) {
      const coop = n.startsWith('협동');
      right.append(h('div', { class: 'pkRow' }, h('div', { class: 'pn' }, n),
        h('div', { class: 'pcs two' }, coop ? h('div', { class: 'pair' }, cell(n + 'a', '1R 1번'), cell(n + 'b', '1R 2번')) : cell(n + '1', '1라운드'),
          coop ? h('div', { class: 'pair' }, cell(n + 'c', '2R 1번'), cell(n + 'd', '2R 2번')) : cell(n + '2', '2라운드'))));
    }
    root.append(head('PLAYERS', cls + '반 게임 대표 정하기'), html('div', 'gdSmall', '칸을 눌러 이름을 써요 · 게임마다 대표 4명, 신체영역은 모두 14명'), h('div', { class: 'gdPick2' }, left, right));
  } else if (sl.id === 'seat') {
    root.append(head('SETUP', '대표석 크롬북 준비'), h('div', { class: 'gdCenter' }, h('div', { class: 'gdRow' },
      h('div', { class: 'gdCheck' }, ...['크롬북 4대 충전 확인', '대표 입장 링크 열기', '"몇 반 대표석인가요?"에서 우리 반 누르기', '크롬북 소리 끄기', '쉬는 시간에 책상 ㄷ자 + 대표석 배치'].map(t => h('div', {}, t))),
      h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:1.4vh' }, h('div', { class: 'gdQR' }, h('img', { src: GIMG('qr-rep.png'), alt: '' })), h('div', { class: 'gdSmall' }, REP_URL_TEXT))),
      h('div', { class: 'gdSeatN', 'data-n': '-1' }), h('div', { class: 'gdSeats' }, h('i'), h('i'), h('i'), h('i')),
      html('div', 'gdSmall', '학번은 지금 넣지 않아요. 게임이 시작되기 직전에 <b>그 게임 대표</b>가 입력해요.')));
  }
}

// ---------- 대표석 크롬북 (입장 링크 화면) ----------
function guideJoin(main, dev) {
  let mine = 0; try { mine = +sessionStorage.getItem('dsy-seatcls') || 0; } catch (e) {}
  const okHost = mine && (S.seatOk || {})[dev] === mine;
  if (mine && !okHost && Date.now() - (guideJoin.sent || 0) > 3000) { guideJoin.sent = Date.now(); T.send({ k: 'seatReady', id: dev, cls: mine }); }
  const tag = 'guide:' + mine + ':' + (okHost ? 1 : 0);
  if (main.dataset.t === tag) return;
  main.dataset.t = tag; main.innerHTML = '';
  const pick = c => { try { sessionStorage.setItem('dsy-seatcls', c); } catch (e) {} guideJoin.sent = Date.now(); T.send({ k: 'seatReady', id: dev, cls: c }); main.dataset.t = ''; guideJoin(main, dev); };
  if (!mine) {
    const btns = h('div', { class: 'gjBtns' }, ...CLS().map(c => h('button', { class: 'gold', onclick: () => pick(c) }, c + '반')));
    main.append(h('div', { class: 'gjCard' }, h('h2', {}, '대표석 크롬북 준비'), h('div', { class: 'mute', style: 'font-size:20px' }, '이 크롬북은 몇 반 대표석인가요?'), btns));
  } else {
    main.append(h('div', { class: 'gjCard' }, h('h2', {}, mine + '반 대표석'), h('div', { class: 'gjOk' }, okHost ? '✅ 준비 완료!' : '연결하는 중…'),
      h('div', { class: 'mute', style: 'font-size:19px;line-height:1.6' }, '이 화면을 켜 둔 채로 대표석에 두세요.', h('br'), '게임이 시작되면 학번 입력 화면이 자동으로 나와요.'),
      h('button', { style: 'margin-top:20px', onclick: () => { try { sessionStorage.removeItem('dsy-seatcls'); } catch (e) {} main.dataset.t = ''; guideJoin(main, dev); } }, '반 다시 고르기')));
  }
}
