// ===== 게임 데이터 =====
window.G = window.G || {};

G.SUPA = window.SUPA_CONFIG || {
  url: 'https://rmzgmnhefhtseuxpwgdr.supabase.co',
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtemdtbmhlZmh0c2V1eHB3Z2RyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5Njk0MDEsImV4cCI6MjExMTU0NTQwMX0.oX_bfjooatGfgvZhdxMfumaIEntb8mu1oUWtTKb7Okc'
};

// 알 등급 (8단계)
G.RAR = [
  { n: '일반',   c: '#c9d1d9', inc: 2,      hatch: 10,   w: 60,   pen: 0.95, spd: 1 },
  { n: '드문',   c: '#4ade80', inc: 6,      hatch: 20,   w: 25,   pen: 0.92, spd: 2 },
  { n: '레어',   c: '#38bdf8', inc: 20,     hatch: 40,   w: 10,   pen: 0.88, spd: 4 },
  { n: '전설',   c: '#fbbf24', inc: 75,     hatch: 80,   w: 4,    pen: 0.84, spd: 8 },
  { n: '코스믹', c: '#c084fc', inc: 300,    hatch: 150,  w: 0.8,  pen: 0.80, spd: 15 },
  { n: '비밀',   c: '#ff3860', inc: 1200,   hatch: 300,  w: 0.15, pen: 0.76, spd: 30 },
  { n: '영원한', c: '#2ef2d6', inc: 5000,   hatch: 600,  w: 0.04, pen: 0.72, spd: 60 },
  { n: '디바인', c: '#fff3b0', inc: 20000,  hatch: 1200, w: 0.01, pen: 0.68, spd: 120 }
];

// 지역 (16곳) — 각 지역마다 등급별 펫 8마리
// g: 땅, rd: 길, st/sb: 하늘 위/아래, fog, sun: 햇빛색, si: 햇빛세기, pt: 날리는 입자, pc: 입자색, prop: 소품 종류, ac: 알 기본색
G.ZONES = [
  { n: '숲', g: '#5a9b3c', rd: '#a98b5c', st: '#6fb7ff', sb: '#d9f1ff', fog: '#cfe9ff', sun: '#fff4dc', si: 2.6, pt: 'leaf', pc: '#9be26a', prop: 'forest', ac: '#8bc46a',
    pets: ['도토리다람쥐', '숲토끼', '꽃사슴', '부엉박사', '은빛여우', '이끼곰', '숲의정령', '세계수드래곤'] },
  { n: '연못', g: '#4f9f62', rd: '#b9a77a', st: '#7cc8ff', sb: '#e6fbff', fog: '#d3f1f5', sun: '#fffbe6', si: 2.5, pt: 'bubble', pc: '#bff4ff', prop: 'pond', ac: '#6fd0d8',
    pets: ['개굴이', '오리둥둥', '연꽃거북', '장난꾸러기수달', '물총새', '비단잉어왕', '물의요정', '연못의수호룡'] },
  { n: '사막', g: '#e3bf72', rd: '#c99a52', st: '#5aaeff', sb: '#ffe9bf', fog: '#f6dfae', sun: '#fff0c8', si: 3.0, pt: 'dust', pc: '#f4d8a0', prop: 'desert', ac: '#e8c27a',
    pets: ['사막도마뱀', '페넥여우', '꼬리전갈', '쌍봉낙타', '모래뱀', '스핑크스냥', '황금스카라브', '파라오드래곤'] },
  { n: '정글', g: '#2f7a35', rd: '#7b5b34', st: '#5fb6a0', sb: '#dff7d0', fog: '#b6dcae', sun: '#fff2c0', si: 2.2, pt: 'spore', pc: '#d8ff8a', prop: 'jungle', ac: '#4caf50',
    pets: ['수다앵무새', '꼬마원숭이', '카멜레온', '독화살개구리', '흑표범', '고릴라킹', '정글샤먼', '케찰코아틀'] },
  { n: '눈', g: '#eef6ff', rd: '#c4d4e6', st: '#9cc6f0', sb: '#f4f9ff', fog: '#e7f1fb', sun: '#ffffff', si: 2.2, pt: 'snow', pc: '#ffffff', prop: 'snow', ac: '#dff1ff',
    pets: ['아기펭귄', '북극토끼', '눈올빼미', '북극여우', '바다표범', '설인', '얼음정령', '서리용'] },
  { n: '화산', g: '#3a2622', rd: '#5a3a30', st: '#3b1410', sb: '#ff7a3c', fog: '#6a2a1c', sun: '#ffb070', si: 2.0, pt: 'ember', pc: '#ff8a2a', prop: 'volcano', ac: '#ff6a2a',
    pets: ['불도마뱀', '용암달팽이', '화산게', '불새병아리', '마그마골렘', '피닉스', '이프리트', '화산룡'] },
  { n: '심해', g: '#173a5e', rd: '#24527a', st: '#031a33', sb: '#0d5a8a', fog: '#0a3558', sun: '#7fd4ff', si: 1.4, pt: 'bubble', pc: '#8fe3ff', prop: 'deepsea', ac: '#2b8fd6',
    pets: ['꼬마아귀', '빛해파리', '먹물문어', '아기해마', '망치상어', '크라켄', '심해의왕', '레비아탄'] },
  { n: '선사시대', g: '#7a8a3a', rd: '#8f6e45', st: '#e7a35a', sb: '#ffe0a8', fog: '#e8c993', sun: '#ffd8a0', si: 2.6, pt: 'dust', pc: '#e8d0a0', prop: 'prehistoric', ac: '#a6b35a',
    pets: ['아기공룡', '트리케라톱스', '프테라노돈', '스테고사우루스', '털매머드', '티라노', '원시정령', '고대용'] },
  { n: '썬더', g: '#2c3040', rd: '#3c4256', st: '#151826', sb: '#4a5578', fog: '#323a52', sun: '#bcd0ff', si: 1.5, pt: 'spark', pc: '#fff36a', prop: 'thunder', ac: '#ffe14a',
    pets: ['번개쥐', '전기뱀장어', '천둥새끼새', '번개늑대', '폭풍매', '뇌신수', '천둥골렘', '뇌룡'] },
  { n: '코스믹', g: '#1c1238', rd: '#2c2056', st: '#05030f', sb: '#3a1f72', fog: '#1c1240', sun: '#d6b8ff', si: 1.6, pt: 'star', pc: '#ffffff', prop: 'cosmic', ac: '#8b5cf6',
    pets: ['별고양이', '우주해파리', '혜성여우', '성운토끼', '블랙홀슬라임', '은하고래', '우주신', '코스믹드래곤'] },
  { n: '벚꽃', g: '#9fcf86', rd: '#e8c8c8', st: '#ffb7d0', sb: '#fff0f5', fog: '#ffe3ee', sun: '#fff0f4', si: 2.6, pt: 'petal', pc: '#ffb3cf', prop: 'sakura', ac: '#ffb6d1',
    pets: ['벚꽃참새', '꽃잎토끼', '꼬마너구리', '두루미', '구미호', '벚꽃사슴', '벚꽃요정', '벚꽃용'] },
  { n: '타이탄 사원', g: '#b9a57a', rd: '#d8c79a', st: '#f0b552', sb: '#fff1c8', fog: '#f1dfb0', sun: '#ffe7b0', si: 2.8, pt: 'dust', pc: '#ffe1a0', prop: 'temple', ac: '#d6b45a',
    pets: ['석상골렘', '사원고양이', '황금원숭이', '수호사자', '거인병사', '타이탄', '고대신관', '타이탄킹'] },
  { n: '천사&악마', g: '#d8d2e6', rd: '#b0a0c0', st: '#3a0d1e', sb: '#ffe8f4', fog: '#cdb7cc', sun: '#ffe9f0', si: 2.4, pt: 'feather', pc: '#ffffff', prop: 'angeldevil', ac: '#ffffff',
    pets: ['아기천사', '꼬마악마', '하프천사', '불꽃임프', '대천사', '마왕', '세라핌', '루시퍼드래곤'] },
  { n: '마법의 숲', g: '#2a3f5a', rd: '#463a6a', st: '#140a33', sb: '#3a2a7a', fog: '#2a2050', sun: '#b8a0ff', si: 1.5, pt: 'spore', pc: '#7affea', prop: 'magic', ac: '#6ff0ff',
    pets: ['버섯요정', '마법고양이', '유니콘', '픽시', '마법부엉이', '그리핀', '대마법사', '마법의세계수'] },
  { n: '에일리언 행성', g: '#5d2f73', rd: '#3c7a6a', st: '#0c2a26', sb: '#68ffb0', fog: '#2e5a4a', sun: '#c0ffd8', si: 1.8, pt: 'spore', pc: '#9dff6a', prop: 'alien', ac: '#7dff8a',
    pets: ['초록외계인', '말랑슬라임', '촉수펫', '우주벌레', 'UFO펫', '외계여왕', '행성파괴자', '에일리언갓'] },
  { n: '툰드라', g: '#a9bcc4', rd: '#d6e2e8', st: '#203a5a', sb: '#9be7d0', fog: '#b7cad4', sun: '#eaf6ff', si: 1.9, pt: 'snow', pc: '#ffffff', prop: 'tundra', ac: '#bfe6ff',
    pets: ['순록', '북극늑대', '털코뿔소', '바다코끼리', '눈표범', '북극곰왕', '오로라정령', '툰드라타이탄'] }
];
G.LOBBY = { g: '#7ec850', rd: '#d8d0bc', st: '#58a8ff', sb: '#dff2ff', fog: '#d6ecff', sun: '#fff6e4', si: 2.8, pt: 'none', pc: '#ffffff' };

// 알에 바르는 특성 (11종) — 상점 구매
G.TRAITS = [
  { n: '황금',   c: '#ffd54a', m: 1.5, cost: 2e3 },
  { n: '다이아', c: '#7fe7ff', m: 2,   cost: 1.2e4 },
  { n: '불꽃',   c: '#ff6b2c', m: 2.5, cost: 6e4 },
  { n: '얼음',   c: '#a8e4ff', m: 3,   cost: 3e5 },
  { n: '번개',   c: '#fff35a', m: 4,   cost: 1.5e6 },
  { n: '독',     c: '#8cff4a', m: 5,   cost: 7e6 },
  { n: '그림자', c: '#6b5b95', m: 6,   cost: 3e7 },
  { n: '무지개', c: 'rainbow', m: 8,   cost: 1.5e8 },
  { n: '은하',   c: '#b98cff', m: 10,  cost: 7e8 },
  { n: '천상',   c: '#fff8d0', m: 15,  cost: 3e9 },
  { n: '혼돈',   c: '#ff2e88', m: 25,  cost: 1.5e10 }
];

// 트레일 (12종)
G.TRAILS = [
  { n: '산들바람', c: '#e8fbff', b: 0.02, cost: 500 },
  { n: '하트',     c: '#ff5c8a', b: 0.03, cost: 5e3 },
  { n: '별빛',     c: '#ffe680', b: 0.04, cost: 2.5e4 },
  { n: '불꽃',     c: '#ff7a1a', b: 0.05, cost: 1e5 },
  { n: '얼음결정', c: '#9fe8ff', b: 0.06, cost: 5e5 },
  { n: '번개',     c: '#fff04a', b: 0.07, cost: 2.5e6 },
  { n: '벚꽃잎',   c: '#ffb3d1', b: 0.08, cost: 1e7 },
  { n: '독안개',   c: '#8cff5a', b: 0.09, cost: 5e7 },
  { n: '천사깃털', c: '#ffffff', b: 0.10, cost: 2.5e8 },
  { n: '은하수',   c: '#b07cff', b: 0.12, cost: 1e9 },
  { n: '무지개',   c: 'rainbow', b: 0.15, cost: 5e9 },
  { n: '공허',     c: '#2a0a3a', b: 0.20, cost: 2.5e10 }
];

// 러닝머신 13단계: g = 초당 속도 증가, cost = 해금 비용
G.MILLS = [
  { g: 3, cost: 0 }, { g: 15, cost: 300 }, { g: 80, cost: 2e3 }, { g: 400, cost: 1e4 },
  { g: 2e3, cost: 5e4 }, { g: 1e4, cost: 2.5e5 }, { g: 5e4, cost: 1.2e6 }, { g: 2.5e5, cost: 6e6 },
  { g: 1.2e6, cost: 3e7 }, { g: 6e6, cost: 1.5e8 }, { g: 3e7, cost: 8e8 }, { g: 1.5e8, cost: 4e9 },
  { g: 1e9, cost: 2e10 }
];
G.MILL_COLORS = ['#9aa5b1', '#4ade80', '#22c55e', '#38bdf8', '#3b82f6', '#a78bfa', '#c084fc', '#f472b6', '#fb7185', '#f59e0b', '#fbbf24', '#2ef2d6', '#fff3b0'];

G.ZONE_LEN = 44;
G.SLOTS = 10;
G.BOT_NAMES = ['냥냥봇', '멍멍봇', '꿀벌봇', '고래봇', '여우봇'];
G.BOT_COLORS = ['#ff8fab', '#ffb020', '#facc15', '#38bdf8', '#fb923c'];

G.zoneMult = z => Math.pow(1.7, z);
G.traitMult = tr => (tr || []).reduce((m, t) => m * G.TRAITS[t].m, 1);
// 부화 전 알은 돈을 벌지 않음
// 알 크기(sz)에 비례해서 수익·펫 크기가 커짐
G.fullIncome = it => G.RAR[it.r].inc * G.zoneMult(it.z) * G.traitMult(it.tr) * (it.sz || 1);
G.rollSize = (rnd = Math.random) => { if (rnd() < 0.02) return 3; return Math.round((0.6 + Math.pow(rnd(), 2.2) * 1.9) * 10) / 10; };
G.sizeText = sz => (sz >= 3 ? '거대! ' : '') + '크기 ×' + (sz || 1).toFixed(1);
G.incomeOf = it => it.h ? G.fullIncome(it) : 0;
G.incomeText = it => it.h ? '$' + G.fmt(G.fullIncome(it)) + '/s' : '부화하면 $' + G.fmt(G.fullIncome(it)) + '/s';
G.sellOf = it => Math.floor(G.RAR[it.r].inc * G.zoneMult(it.z) * G.traitMult(it.tr) * (it.sz || 1) * (it.h ? 80 : 40));
G.petName = (z, r) => G.ZONES[z].pets[r];

G.rollRarity = (z, rnd = Math.random) => {
  // 평소에는 코스믹(4)까지만
  const w = G.RAR.map((R, r) => r > 4 ? 0 : R.w * Math.exp(z * 0.085 * r * (1 + z * 0.01)));
  let s = w.reduce((a, b) => a + b, 0) * rnd();
  for (let r = 0; r < w.length; r++) { s -= w[r]; if (s <= 0) return r; }
  return 0;
};

G.fmt = n => {
  if (!isFinite(n)) return '∞';
  const neg = n < 0; n = Math.abs(n);
  const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
  let i = 0;
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  const s = i === 0 ? Math.floor(n).toString() : (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n).toString());
  return (neg ? '-' : '') + s + u[i];
};
G.uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

G.ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };

// 지역 보스 (16) — 알을 훔치면 그 지역 보스가 쫓아옴. 지역이 뒤로 갈수록 빠름
// t: 모양 종류, c: 몸 색, c2: 보조 색, e: 눈/발광 색
G.BOSSES = [
  { n: '닭',              t: 'bird',  c: '#ffffff', c2: '#e53935', e: '#ff3030', chicken: true },
  { n: '거위',            t: 'bird',  c: '#f4f4f0', c2: '#ff9800', e: '#ff3030', goose: true },
  { n: '전갈',            t: 'scorp', c: '#c8842a', c2: '#5a3210', e: '#ff3030' },
  { n: '호랑이',          t: 'cat',   c: '#f08a1c', c2: '#1a1a1a', e: '#ffe14a', stripes: true },
  { n: '예티',            t: 'ape',   c: '#f2f6ff', c2: '#8fb3d9', e: '#4ad8ff' },
  { n: '케르베로스',      t: 'dog3',  c: '#2a2226', c2: '#ff4a1a', e: '#ff3a00' },
  { n: '고래',            t: 'whale', c: '#2f5f9a', c2: '#dfe9f2', e: '#5ae0ff' },
  { n: '티렉스',          t: 'rex',   c: '#5f7f34', c2: '#d8c88a', e: '#ffcc00' },
  { n: '전설의 양',       t: 'sheep', c: '#fff6d8', c2: '#ffd54a', e: '#fff07a' },
  { n: '예티고릴라',      t: 'ape',   c: '#c8d8ea', c2: '#2a3a52', e: '#ffe14a', thunder: true },
  { n: '오니타이거',      t: 'cat',   c: '#7a2bd6', c2: '#1a0a2a', e: '#ff4af0', stripes: true, horns: true },
  { n: '고릴라킹',        t: 'ape',   c: '#3a3036', c2: '#ffd54a', e: '#ff3030', crown: true },
  { n: '천사악마 에테론', t: 'demon', c: '#ffffff', c2: '#c4102a', e: '#ffe680' },
  { n: '마법의 사자',     t: 'cat',   c: '#e0b04a', c2: '#8a4aff', e: '#7affea', mane: true, magic: true },
  { n: '에일리언 사자',   t: 'cat',   c: '#5adf6a', c2: '#3a1a6a', e: '#ff4af0', mane: true, alien: true },
  { n: '북극곰',          t: 'bear',  c: '#f6fbff', c2: '#2a2a32', e: '#4ad8ff' }
];
// 지역별 권장 속도(스탯)
G.REC = [100, 1e4, 5e4, 1e5, 2.5e5, 7.5e5, 5e6, 2e7, 2.5e8, 7e8, 2.5e9, 7e9, 2e10, 5e10, 2.5e11, 3e11];
// 속도 스탯 → 실제 이동 속도(m/s): 로그 곡선이라 스탯이 커져도 천천히 빨라짐 (10→12, 1만→36, 3000억→96)
G.moveFor = stat => 12 + 8 * Math.log10(Math.max(stat, 10) / 10);
// 보스 속도: 권장 속도에서 평균적인 알(×0.85)을 들고도 보스보다 15% 빠르게
G.bossSpeed = z => G.moveFor(G.REC[z]) * 0.85 / 1.15;
// 권장 속도: 평균적인 알을 들고도 보스보다 25% 빠른 속도 스탯
G.recSpeed = z => G.REC[z];

// ---- 밤 주기: 5분마다 10초 밤. 모든 기기가 같은 시각 기준으로 맞춰짐
G.NIGHT = { cycle: 300000, len: 10000, boost: 30 };
G.cycleId = now => Math.floor(now / G.NIGHT.cycle);
G.isNight = now => (now % G.NIGHT.cycle) < G.NIGHT.len;
G.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// 이번 밤의 특별 알 목록 (비밀·영원한·디바인) — 같은 cycleId면 누구에게나 같음
G.specialEggs = (cid, pedsPerZone) => {
  const R = G.rng(cid * 7919 + 13), n = 2 + Math.floor(R() * 3), out = [], used = new Set();
  for (let i = 0; i < n; i++) {
    const z = Math.floor(R() * G.ZONES.length), p = Math.floor(R() * pedsPerZone), k = R();
    const r = k < 0.65 ? 5 : k < 0.93 ? 6 : 7;
    const key = z * pedsPerZone + p; if (used.has(key)) continue; used.add(key);
    out.push({ z, r, ped: key, sz: Math.max(1, G.rollSize(R)) });
  }
  return out;
};
G.eggName = (z, r) => G.petName(z, r) + ' 알';
G.EQUIP_MAX = 8;

// 공유 도로 알: (밤 주기, 받침대 번호, 세대)가 같으면 누구에게나 같은 알
G.pedEggFor = (cid, idx, gen, zone) => { const R = G.rng(cid * 100003 + idx * 7919 + gen * 104729 + 17); R(); return { r: G.rollRarity(zone, R), sz: G.rollSize(R) }; };
G.PED_RESPAWN = 6000;

// 채팅(정해진 문구만) · 이모트
G.CHAT = ['안녕!', '같이 하자!', '고마워!', '조심해!', '보스 온다!', '도와줘!', '축하해!', 'ㅋㅋㅋ', '대박!', '내 기지 구경 와!', '어디 있어?', '잘 가!'];
G.EMOTES = [
  { k: 'take', n: 'L을 가져가', hot: 1 }, { k: 'bad', n: 'BAD', hot: 1 }, { k: 'terminal', n: '터미널 댄스', hot: 1 }, { k: 'flounder', n: '물 만난 광어', hot: 1 },
  { k: 'parapara', n: '파라파라', hot: 1 }, { k: 'slickback', n: '슬릭백', hot: 1 }, { k: 'catch', n: '캐치캐치', hot: 1 }, { k: 'happy', n: '일단 행복해지는 춤', hot: 1 },
  { k: 'wave', n: '손 흔들기' }, { k: 'dance', n: '기본 춤' }, { k: 'clap', n: '박수' }, { k: 'cheer', n: '만세' }
];
// 댄스 동작: 시간 t → 관절 각도 (x: 앞뒤, z: 옆, ty: 몸 비틀기, hz: 고개 갸웃)
{
  const S = Math.sin, C = Math.cos, A = Math.abs;
  const beat = (t, bpm) => (t * bpm / 60) % 1;
  G.DANCE = {
    // L을 가져가: 엄지·검지 L자를 이마에 대고(오른손), 다리를 번갈아 옆으로 차며 깡총
    take: t => { const q = Math.floor(t * 4) % 2, j = A(S(t * 12.6)); return { aR: -2.75, aRz: 0.7, aL: -0.5 + S(t * 12.6) * 0.4, aLz: 0.35, lLz: q ? -0.85 : 0, lRz: q ? 0 : 0.85, lL: q ? -0.2 : 0, lR: q ? 0 : -0.2, bob: j * 0.28, hz: q ? 0.12 : -0.12, lean: -0.05 }; },
    // BAD (가슴춤): 제자리에서 양팔을 들어 올린 채 가슴을 앞뒤로 튕김 + 중간중간 팔·다리 흔드는 스텝
    bad: t => { const step = Math.floor(t / 2) % 2 === 1, b = beat(t, 128); if (step) { const q = S(t * 13.4); return { aL: -0.6 + q * 0.6, aR: -0.6 - q * 0.6, aLz: 0.3, aRz: -0.3, lL: q * 0.35, lR: -q * 0.35, lLz: -0.15, lRz: 0.15, bob: A(q) * 0.18, ty: q * 0.15 }; } const pop = b < 0.25 ? 1 - b * 4 : 0; return { aL: -2.75, aR: -2.75, aLz: -0.35, aRz: 0.35, lean: -0.3 * pop + 0.05, bob: pop * 0.12, hz: 0.12, hy: 0.15, lLz: -0.12, lRz: 0.12 }; },
    // 터미널 댄스: 엉덩이를 뒤로 쭉 빼고(상체 숙임·무릎 굽힘) 리듬에 맞춰 엉덩이를 좌우로 흔듦
    terminal: t => { const q = S(t * 12.6), up = Math.floor(t / 2.4) % 2; return { lean: 0.75, lL: 0.55, lR: 0.55, lLz: -0.18 + q * 0.12, lRz: 0.18 + q * 0.12, aL: -0.55, aR: -0.55, aLz: 0.25, aRz: -0.25, ty: q * 0.45, hy: -q * 0.2, bob: -0.35 + A(q) * 0.08, hz: up ? 0.15 : -0.1 }; },
    // 물 만난 광어: 몸을 납작 숙이고 팔을 지느러미처럼 파닥, 펄떡 점프
    flounder: t => { const f = S(t * 18), j = A(S(t * 4.5)); return { lean: 0.95, aL: -0.4, aR: -0.4, aLz: 1.1 + f * 0.5, aRz: -1.1 - f * 0.5, lL: -0.5 + f * 0.3, lR: -0.5 - f * 0.3, bob: j * 0.6 - 0.2, hz: f * 0.15, ty: S(t * 4.5) * 0.4 }; },
    // 파라파라: 두 팔을 머리 위에서 박자 맞춰 좌우로
    parapara: t => { const b = S(t * 7.3), side = Math.floor(t * 2.3) % 2 ? 1 : -1; return { aL: -2.3 + b * 0.3, aR: -2.3 - b * 0.3, aLz: side * 0.7 + 0.2, aRz: side * 0.7 - 0.2, lLz: side > 0 ? 0.25 : 0, lRz: side < 0 ? -0.25 : 0, bob: A(b) * 0.12, ty: side * 0.25 }; },
    // 슬릭백: 다리를 번갈아 앞으로 차며 미끄러지는 느낌, 팔은 뒤로
    slickback: t => { const q = S(t * 9); return { lL: -0.9 * Math.max(0, q), lR: -0.9 * Math.max(0, -q), aL: 0.5, aR: 0.5, aLz: 0.3, aRz: -0.3, lean: -0.1, bob: 0.25 + A(q) * 0.15, hz: q * 0.08 }; },
    // 캐치캐치: 양손을 번갈아 위로 뻗어 무언가 잡는 동작 + 점프
    catch: t => { const q = S(t * 7), j = A(S(t * 3.5)); return { aL: q > 0 ? -2.9 : -1.2, aR: q > 0 ? -1.2 : -2.9, aLz: q > 0 ? 0.1 : 0.5, aRz: q > 0 ? -0.5 : -0.1, bob: j * 0.35, lL: -0.3 * j, lR: -0.3 * j, hz: q * 0.15 }; },
    // 일단 행복해지는 춤: 팔 흔들며 통통 튀기
    happy: t => { const q = S(t * 10), j = A(S(t * 5)); return { aL: -0.8 + q * 0.8, aR: -0.8 - q * 0.8, aLz: 0.4, aRz: -0.4, bob: j * 0.4, lL: -j * 0.3, lR: -j * 0.3, ty: S(t * 5) * 0.3, hz: S(t * 5) * 0.2 }; }
  };
}

// 반 코드: 같은 코드끼리만 같은 세상·같은 랭킹
G.cleanRoom = r => String(r || '').replace(/[^0-9A-Za-z가-힣_-]/g, '').slice(0, 12);
G.room = G.cleanRoom(G.ls.get('egg_room') || '');
G.roomLabel = () => G.room ? (G.room.endsWith('반') ? G.room : G.room + '반') : '';

// ---- 알 크기 효과: 큰 알일수록 수익↑, 들고 달리는 속도↓, 부화 시간↑ ----
G.sizePen = sz => Math.min(1.1, 1 / (1 + ((sz || 1) - 1) * 0.3));        // ×3 → 0.63, ×0.6 → 1.1
G.hatchTime = it => Math.round(G.RAR[it.r].hatch * Math.pow(it.sz || 1, 0.9)); // ×3 → 약 2.7배
G.carryPen = it => G.RAR[it.r].pen * G.sizePen(it.sz);
// 최종 수익 = 기본 수익 × 변이 배수 × 크기 배수
G.incomeParts = it => ({ base: G.RAR[it.r].inc * G.zoneMult(it.z), mut: G.traitMult(it.tr), size: it.sz || 1 });
G.incomeFormula = it => { const p = G.incomeParts(it); return `기본 $${G.fmt(p.base)} × 변이 ×${+p.mut.toFixed(2)} × 크기 ×${p.size.toFixed(1)} = $${G.fmt(p.base * p.mut * p.size)}/s`; };
