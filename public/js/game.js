// ===== 게임 코어: 플레이어 · 봇 · 기지 · 저장 =====
(function () {
  const T = THREE, M = G.M, W = G.W;
  const SAVE_KEY = 'steal_egg_save_v1';
  let renderer, scene, camera, avatar;
  const keys = {};
  const input = { x: 0, y: 0, jump: false };
  const cam = { yaw: Math.PI, pitch: 0.42, dist: 15, tx: 0, ty: 0, tz: 0 };
  const P = G.P = { x: 0, y: 0, z: -40, vy: 0, yaw: 0, ground: true, carry: null, steal: null, hitT: 0, mill: -1, moving: false, zone: -1, ctx: null, inv: 0 };
  let S; G.S = () => S;
  let t = 0, lastSave = 0, lastCloud = 0, lastLabel = 0, lastHatch = 0, lastBoard = -100;

  // ---------- 저장 ----------
  function defSave() {
    return { v: 1, id: G.uid() + G.uid(), name: '알도둑' + Math.floor(100 + Math.random() * 900), money: 150, speed: 10,
      slots: Array(G.SLOTS).fill(null), inv: Array(G.TRAITS.length).fill(0), trails: Array(G.TRAILS.length).fill(false), trail: -1,
      mills: G.MILLS.map((m, i) => i === 0), found: {}, bag: [], pets: [], penCap: 12, penLv: 0, lastT: Date.now(), best: 0, steals: 0 };
  }
  function fix(s) {
    const d = defSave();
    for (const k in d) if (s[k] === undefined) s[k] = d[k];
    while (s.slots.length < G.SLOTS) s.slots.push(null);
    // 예전 저장: 기지 칸에 있던 펫 → 펫 우리로 옮김
    s.slots = s.slots.map(it => { if (it && it.h) { it.eq = s.pets.filter(p => p.eq).length < G.EQUIP_MAX; s.pets.push(it); return null; } return it; });
    s.bag = s.bag.filter(it => { if (it.h) { s.pets.push(it); return false; } return true; });
    s.penCap = Math.max(s.penCap, s.pets.length);
    return s;
  }
  function loadLocal() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v ? fix(s) : null; } catch (e) { return null; } }
  // 여러 탭 덮어쓰기 방지: 가장 최근에 연 탭만 저장 (잠금은 localStorage 하트비트)
  const LOCK_KEY = 'egg_tab_lock', TAB = G.uid();
  let owner = false, ownerWarned = false;
  const readLock = () => { try { return JSON.parse(localStorage.getItem(LOCK_KEY)); } catch (e) { return null; } };
  const writeLock = () => { try { localStorage.setItem(LOCK_KEY, JSON.stringify({ id: TAB, t: Date.now() })); } catch (e) { } };
  G.isOwner = () => owner;
  function claimTab() { writeLock(); owner = true; ownerWarned = false; }
  function tabTick() {
    const L = readLock(), now = Date.now();
    if (L && L.id === TAB) { writeLock(); owner = true; return; }
    if (!L || now - L.t > 6000) { writeLock(); if (!owner) G.ui && G.ui.toast('이 탭에서 저장을 이어 가요', '#7dffb0'); owner = true; ownerWarned = false; return; }
    if (owner || !ownerWarned) {
      owner = false; ownerWarned = true;
      G.ui && G.ui.toast('다른 탭에서 게임이 열려서 이 탭은 저장을 멈췄어요. 저장하려면 이 탭을 새로고침하세요', '#ff5a6a');
    }
  }
  function saveLocal() { if (!owner) return; S.lastT = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
  G.saveNow = () => { saveLocal(); G.cloud.save(); };

  // Supabase REST (라이브러리 없이)
  G.cloud = {
    ok: !!(G.SUPA && G.SUPA.url),
    h() { return { apikey: G.SUPA.key, Authorization: 'Bearer ' + G.SUPA.key, 'Content-Type': 'application/json' }; },
    async save() {
      if (!this.ok || !S || !owner) return;
      try {
        await fetch(G.SUPA.url + '/rest/v1/egg_players', { method: 'POST', headers: { ...this.h(), Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ id: S.id, nickname: S.name.slice(0, 16), room: G.room, money: S.money, income: totalIncome(), speed: S.speed, discovered: Object.keys(S.found).length, data: S, updated_at: new Date().toISOString() }) });
        G.cloudState = '연결됨';
      } catch (e) { G.cloudState = '오프라인'; }
    },
    async load(id) {
      if (!this.ok) return null;
      try { const r = await fetch(G.SUPA.url + '/rest/v1/egg_players?select=data,updated_at&id=eq.' + encodeURIComponent(id), { headers: this.h() }); const j = await r.json(); return j[0] ? j[0].data : null; } catch (e) { return null; }
    },
    async top() {
      if (!this.ok) return [];
      try { const r = await fetch(G.SUPA.url + '/rest/v1/egg_players?select=nickname,income,money,discovered&order=income.desc&limit=20&room=eq.' + encodeURIComponent(G.room), { headers: this.h() }); const j = await r.json(); return Array.isArray(j) ? j : []; } catch (e) { return []; }
    }
  };

  // ---------- 계산 ----------
  // 수익은 장착한 펫만
  function totalIncome() { return S.pets.reduce((a, p) => a + (p.eq ? G.fullIncome(p) : 0), 0); }
  const eqCount = () => S.pets.filter(p => p.eq).length;
  G.eqCount = eqCount;
  G.totalIncome = totalIncome;
  function moveSpeed() {
    let v = G.moveFor(S.speed);
    if (S.trail >= 0) v *= 1 + G.TRAILS[S.trail].b;
    if (P.carry) v *= G.carryPen(P.carry.item);
    return v;
  }
  G.moveSpeed = moveSpeed;
  G.myBaseIdx = 0;
  const myBase = () => W.bases[G.myBaseIdx];
  G.myBase = myBase;

  // ---------- 시작 ----------
  G.start = async (nick) => {
    S = loadLocal() || defSave();
    if (nick) S.name = nick.slice(0, 16);
    claimTab(); setInterval(tabTick, 2000);
    const cloud = await Promise.race([G.cloud.load(S.id), new Promise(r => setTimeout(() => r(null), 2500))]);
    if (cloud && cloud.lastT > S.lastT) { S = fix(cloud); if (nick) S.name = nick.slice(0, 16); }
    S.room = G.room;
    initRender();
    W.init(scene);
    G.Boss.init(scene);
    avatar = M.makeAvatar('#3b82f6', '#1e3a8a', '#3a2418', 0);
    scene.add(avatar);
    W.mills.forEach(m => W.setMillLabel(m, S.mills[m.i]));
    G.refreshMyBase();
    W.setBaseOwner(myBase(), S.name, true);
    // 오프라인 동안 부화 진행
    { const offS = Math.max(0, (Date.now() - S.lastT) / 1000); S.slots.forEach(it => { if (it && !it.h) it.p = (it.p ?? Math.max(0, (S.lastT - it.t) / 1000)) + offS; }); }
    // 오프라인 수익
    const off = Math.min((Date.now() - S.lastT) / 1000, 7200);
    if (off > 30 && totalIncome() > 0) { const g = totalIncome() * off * 0.5; S.money += g; G.ui.popup('오프라인 수익', `${Math.floor(off / 60)}분 동안 기지가 $${G.fmt(g)}를 벌었어요!`, '#7dffb0'); }
    P.x = 0; P.z = -40; P.yaw = 0;
    initInput();
    G.ui.init();
    if (G.Tut) G.Tut.init();
    if (G.MP) G.MP.init();
    let last = performance.now();
    const loop = (now) => {
      // 브라우저가 과거 시각을 주는 경우가 있어 0~0.05초로 제한 (음수면 조명이 폭주해 화면이 하얗게 됨)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now); t += dt;
      try { update(dt); } catch (e) { console.error(e); }
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    setTimeout(() => G.ui.toast('도로 끝으로 갈수록 희귀한 알! 알을 훔쳐 로비까지 도망치면 가방에 들어와요', '#ffd84a'), 800);
    window.addEventListener('visibilitychange', () => { if (document.hidden) G.saveNow(); });
    window.addEventListener('pagehide', () => saveLocal());
  };

  function initRender() {
    G.quality = G.ls.get('egg_q') || (matchMedia('(pointer:coarse)').matches ? 'mid' : 'high');
    renderer = new T.WebGLRenderer({ antialias: G.quality !== 'low', powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, G.quality === 'high' ? 2 : G.quality === 'mid' ? 1.4 : 1));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = G.quality !== 'low'; renderer.shadowMap.type = T.PCFSoftShadowMap;
    document.getElementById('stage').appendChild(renderer.domElement);
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 2000);
    G.camera = camera; G.renderer = renderer; G.scene = scene;
    addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  }

  // ---------- 입력 ----------
  function initInput() {
    addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys[e.code] = true; if (e.code === 'Space') { input.jump = true; e.preventDefault(); } if (e.code === 'KeyE') G.action(); });
    addEventListener('keyup', e => { keys[e.code] = false; });
    const cv = renderer.domElement, joy = document.getElementById('joy'), knob = document.getElementById('knob');
    const ptr = new Map(); let joyId = null, joyX = 0, joyY = 0, pinch = 0;
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId);
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && joyId === null) {
        joyId = e.pointerId; joyX = e.clientX; joyY = e.clientY;
        joy.style.left = (joyX - 60) + 'px'; joy.style.top = (joyY - 60) + 'px'; joy.classList.add('on');
        return;
      }
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId === joyId) {
        let dx = e.clientX - joyX, dy = e.clientY - joyY; const d = Math.hypot(dx, dy), mx = 55;
        if (d > mx) { dx = dx / d * mx; dy = dy / d * mx; }
        knob.style.transform = `translate(${dx}px,${dy}px)`;
        input.x = dx / mx; input.y = -dy / mx; return;
      }
      const p = ptr.get(e.pointerId); if (!p) return;
      if (ptr.size === 2) {
        const [a, b] = [...ptr.values()]; const before = Math.hypot(a.x - b.x, a.y - b.y);
        p.x = e.clientX; p.y = e.clientY;
        const after = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) cam.dist = Math.max(7, Math.min(34, cam.dist * before / after)); pinch = 1; return;
      }
      cam.yaw -= (e.clientX - p.x) * 0.0065; cam.pitch = Math.max(0.05, Math.min(1.25, cam.pitch + (e.clientY - p.y) * 0.005));
      p.x = e.clientX; p.y = e.clientY;
    });
    const up = e => {
      if (e.pointerId === joyId) { joyId = null; input.x = input.y = 0; knob.style.transform = ''; joy.classList.remove('on'); }
      ptr.delete(e.pointerId); if (ptr.size < 2) pinch = 0;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { cam.dist = Math.max(7, Math.min(34, cam.dist + e.deltaY * 0.01)); }, { passive: true });
  }
  G.jump = () => { input.jump = true; };

  const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

  // ---------- 기지 표시 ----------
  const itemName = it => it.h ? G.petName(it.z, it.r) : `${G.ZONES[it.z].n} ${G.RAR[it.r].n} 알`;
  G.itemName = itemName;
  function refreshBase(base, eggs, pets = []) {
    // 알: 부화 둥지(패드)에 고정
    base.slots.forEach((sl, k) => {
      const it = eggs[k] && !eggs[k].h ? eggs[k] : null;
      const key = it ? it.id + (it.tr || []).join(',') + (it.ready ? 'r' : '') : '';
      if (sl.key === key) return;
      sl.key = key;
      if (sl.obj) { base.grp.remove(sl.obj); sl.obj = null; }
      if (sl.label) { base.grp.remove(sl.label); sl.label = null; }
      sl.it = it;
      if (!it) return;
      const sz = it.sz || 1;
      const o = M.makeEgg(it.z, it.r, { traits: it.tr, nest: true }); o.scale.setScalar(sz);
      o.position.set(sl.x, 0.5, sl.z); o.rotation.y = base.side * Math.PI / 2;
      base.grp.add(o); sl.obj = o;
      const R = G.RAR[it.r];
      sl.label = M.label([{ t: itemName(it), c: R.c }, { t: it.ready ? '펫 우리가 가득!' : G.sizeText(sz), c: it.ready ? '#ff8a9a' : '#c8d4ff' }], { s: 0.6, fs: 40 });
      sl.label.position.set(sl.x, 2.4 * sz + 0.8, sl.z); base.grp.add(sl.label);
    });
    // 펫: 장착한 펫이 기지 안을 돌아다님
    base.petObjs = base.petObjs || new Map();
    const want = new Map(pets.map(p => [p.id + '|' + (p.tr || []).join(',') + '|' + (p.sz || 1), p]));
    for (const [k, v] of base.petObjs) if (!want.has(k)) { base.grp.remove(v.obj); base.grp.remove(v.label); base.petObjs.delete(k); }
    for (const [k, p] of want) {
      if (base.petObjs.has(k)) continue;
      const sz = p.sz || 1, o = M.makePet(p.z, p.r); o.scale.setScalar(sz);
      if (p.tr && p.tr.length) M.addTraitFx(o, p.tr);
      const sx = base.x + (Math.random() * 2 - 1) * 5, sz2 = base.z + (Math.random() * 2 - 1) * 7;
      o.position.set(sx, 0.35, sz2); o.rotation.y = Math.random() * 6;
      const R = G.RAR[p.r];
      const label = M.label([{ t: G.petName(p.z, p.r), c: R.c }, { t: '$' + G.fmt(G.fullIncome(p)) + '/s', c: '#7dffb0' }], { s: 0.6, fs: 40 });
      label.position.set(sx, 3.3 * sz + 0.8, sz2);
      base.grp.add(o); base.grp.add(label);
      base.petObjs.set(k, { obj: o, label, it: p, wd: { x: sx, z: sz2, tx: sx, tz: sz2, wait: Math.random() * 2 } });
    }
    W.setBaseIncome(base, pets.reduce((a, p) => a + G.fullIncome(p), 0));
  }
  G.refreshMyBase = () => refreshBase(myBase(), S.slots, S.pets.filter(p => p.eq));
  G.refreshBase = refreshBase;
  const syncBase = () => { G.refreshMyBase(); if (G.MP) G.MP.sendBase(); };

  // ---------- 운반 ----------
  function setCarry(c) {
    if (P.carry && P.carry.obj) avatar.userData.hold.remove(P.carry.obj);
    P.carry = c;
    if (c) { c.obj = c.item.h ? M.makePet(c.item.z, c.item.r) : M.makeEgg(c.item.z, c.item.r, { traits: c.item.tr }); c.obj.scale.setScalar(0.75 * Math.min(c.item.sz || 1, 1.6)); c.obj.position.y = -0.2; avatar.userData.hold.add(c.obj); }
    G.ui.carry(c ? c.item : null);
  }
  function dropCarry() { const c = P.carry; setCarry(null); return c; }
  G.onBossCatch = (b, nx, nz) => {
    dropCarry(); knock(nx, nz, 24); G.ui.shake(0.6); G.sfx('hit'); W.emit(P.x, 2, P.z, b.def.e, 40, 10);
    const short = Math.max(0, G.recSpeed(b.z) - S.speed);
    G.ui.toast(`보스 「${b.def.n}」에게 잡혀 알을 빼앗겼어요!` + (short > 0 ? ` 권장 속도까지 ${G.fmt(short)} 남음` : ''), '#ff5a6a');
  };
  function knock(nx, nz, f) { P.kx = nx * f; P.kz = nz * f; P.vy = 9; P.ground = false; P.hitT = 0.6; }

  function toBag() {
    const c = P.carry; setCarry(null);
    const it = c.item; it.id = it.id || G.uid(); it.tr = it.tr || []; it.t = 0; it.p = 0;
    S.bag.push(it); S.steals++;
    W.emit(P.x, 2.5, P.z, G.RAR[it.r].c, 50, 9); G.sfx('deposit');
    G.ui.toast(`${itemName(it)} 가방에 넣었어요! 아래 가방을 눌러 부화 둥지에 놓으세요`, G.RAR[it.r].c);
    G.ui.bag(); saveLocal();
  }
  // 가방 → 부화 둥지
  G.placeFromBag = i => {
    const k = S.slots.indexOf(null);
    if (k < 0) { G.ui.toast('부화 둥지가 가득 찼어요!', '#ffb020'); G.sfx('no'); return false; }
    const it = S.bag[i]; if (!it || it.h) return false;
    S.bag.splice(i, 1);
    it.t = Date.now(); it.p = it.p || 0;
    S.slots[k] = it; syncBase();
    const sl = myBase().slots[k]; W.emit(sl.x, 2, sl.z, G.RAR[it.r].c, 50, 9); G.sfx('deposit');
    G.ui.toast(`${itemName(it)} 부화 시작! 부화하면 ${G.incomeText({ ...it, h: true })}`, G.RAR[it.r].c);
    G.ui.bag(); saveLocal();
    return true;
  };
  // 둥지 → 가방
  G.slotToBag = k => {
    const it = S.slots[k]; if (!it) return;
    S.slots[k] = null; it.t = 0; it.ready = false; S.bag.push(it); syncBase(); G.ui.bag(); saveLocal();
  };
  // ---------- 펫 우리 · 장착 ----------
  G.EQUIP_MAX = G.EQUIP_MAX || 8;
  G.equipPet = (id, on) => {
    const p = S.pets.find(q => q.id === id); if (!p) return '';
    if (on && !p.eq && eqCount() >= G.EQUIP_MAX) return `장착은 최대 ${G.EQUIP_MAX}마리예요`;
    p.eq = !!on; syncBase(); saveLocal(); return '';
  };
  G.equipBest = () => {
    const best = [...S.pets].sort((a, b) => G.fullIncome(b) - G.fullIncome(a)).slice(0, G.EQUIP_MAX);
    S.pets.forEach(p => p.eq = best.includes(p)); syncBase(); saveLocal(); G.sfx('buy');
  };
  G.penCost = () => Math.floor(1500 * Math.pow(3, S.penLv || 0));
  G.expandPen = () => {
    const c = G.penCost();
    if (S.money < c) { G.sfx('no'); return false; }
    S.money -= c; S.penLv = (S.penLv || 0) + 1; S.penCap += 4; G.sfx('buy'); saveLocal(); return true;
  };
  function discover(it, silent) {
    const key = it.z + '-' + it.r;
    if (S.found[key]) return false;
    S.found[key] = 1;
    const R = G.RAR[it.r], money = Math.max(150, G.RAR[it.r].inc * G.zoneMult(it.z) * 120);
    S.speed += R.spd; S.money += money;
    if (!silent) { G.ui.popup('새로운 펫 발견!', `${G.petName(it.z, it.r)} (${G.ZONES[it.z].n} · ${R.n})<br>속도 +${R.spd} · $${G.fmt(money)} 보너스`, R.c, it); G.sfx('discover'); }
    return { spd: R.spd, money };
  }

  // ---------- 행동 버튼 ----------
  G.action = () => {
    const c = P.ctx; if (!c || P.steal || P.hitT > 0) return;
    if (c.kind === 'ped' || c.kind === 'drop') {
      if (G.isNight(Date.now())) { G.ui.toast('밤에는 알을 훔칠 수 없어요. 아침이 올 때까지 기다리세요', '#ffb020'); G.sfx('no'); return; }
      P.steal = { t: 0, dur: 0.75, c, claimT: Date.now() };
      P.yaw = Math.atan2(c.x - P.x, c.z - P.z);
      G.sfx('grab');
      if (G.MP) { if (c.kind === 'ped' && !c.ped.special) G.MP.send('claim', { id: c.ped.idx, gen: c.ped.gen || 0, t: P.steal.claimT }); if (c.kind === 'drop') G.MP.send('dclaim', { id: c.id, t: P.steal.claimT }); }
      // 서버(Supabase)에 "내가 먼저" 기록 — 이미 누가 기록했으면 실패
      if (c.kind === 'drop' || !c.ped.special) { const st = P.steal; const key = c.kind === 'drop' ? 'd:' + c.id : `${curCycle}:${c.ped.idx}:${c.ped.gen || 0}`; dbClaim(key, c.kind === 'drop' ? -1 : c.ped.idx, c.kind === 'drop' ? 0 : (c.ped.gen || 0)).then(ok => { st.ok = ok; }); }
      else P.steal.ok = true;
    } else if (c.kind === 'slap') {
      const now = Date.now(); if (now < (P.slapReady || 0)) return;
      P.slapReady = now + 1200; P.slapT = 0.35;
      const o = c.o, dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz) || 1;
      P.yaw = Math.atan2(dx, dz);
      G.MP.send('slap', { to: o.sid, dx: +(dx / d).toFixed(2), dz: +(dz / d).toFixed(2) });
      W.emit(o.x, 2.5, o.z, '#ffffff', 25, 7); G.sfx('slap');
    } else if (c.kind === 'fuse') G.ui.openFuse();
    else if (c.kind === 'sell') G.ui.openSell();
    else if (c.kind === 'base') G.ui.openPets();
    else if (c.kind === 'mill') {
      const m = G.MILLS[c.i];
      if (S.money < m.cost) { G.ui.toast('돈이 부족해요', '#ff5a6a'); G.sfx('no'); return; }
      S.money -= m.cost; S.mills[c.i] = true; W.setMillLabel(W.mills[c.i], true); G.saveNow();
      G.ui.toast(`러닝머신 Lv.${c.i + 1} 해금!`, G.MILL_COLORS[c.i]); G.sfx('buy'); W.emit(c.x, 2, c.z, G.MILL_COLORS[c.i], 50);
    }
  };
  function finishSteal(c) {
    if (c.kind === 'drop') {
      const d = drops.get(c.id); if (!d) { G.ui.toast('다른 사람이 먼저 주웠어요!', '#ffb020'); return; }
      removeDrop(c.id); if (G.MP) G.MP.send('pick', { id: c.id });
      setCarry({ item: d.item, src: 'ped' });
      if (d.z > 0) G.Boss.wake(W.zoneAt(d.z));
      G.ui.toast(`떨어진 ${itemName(d.item)}을(를) 주웠어요!`, G.RAR[d.item.r].c);
      return;
    }
    const ped = c.ped; if (!ped.item) { G.ui.toast('다른 사람이 먼저 가져갔어요!', '#ffb020'); return; }
    if (ped.special) { S.taken = S.taken || {}; const cid = G.cycleId(Date.now()); if (S.taken.c !== cid) S.taken = { c: cid, p: [] }; S.taken.p.push(ped.idx); G.ui.toast(`${G.eggName(ped.zone, ped.item.r)}을(를) 훔쳤다! 보스를 피해 로비로!`, G.RAR[ped.item.r].c); }
    const it = { id: G.uid(), z: ped.item.z, r: ped.item.r, sz: ped.item.sz || 1, tr: [], h: false, t: 0 };
    if (ped.special) { W.clearPed(ped); ped.emptyUntil = Date.now() + G.PED_RESPAWN; }
    else { const g0 = ped.gen || 0; takePed(ped); if (G.MP) G.MP.send('took', { id: ped.idx, gen: g0 }); }
    setCarry({ item: it, src: 'ped' });
    G.Boss.wake(ped.zone);
    if (G.MP) G.MP.fx({ k: 'steal', r: it.r });
  }

  // ---------- 매 프레임 ----------
  const v3 = new T.Vector3();
  function update(dt) {
    const now = Date.now();
    // 입력
    let ix = input.x, iy = input.y;
    if (keys.KeyW || keys.ArrowUp) iy = 1; if (keys.KeyS || keys.ArrowDown) iy = -1;
    if (keys.KeyA || keys.ArrowLeft) ix = -1; if (keys.KeyD || keys.ArrowRight) ix = 1;
    const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    let dx = rx * ix + fx * iy, dz = rz * ix + fz * iy;
    const busy = P.steal || P.hitT > 0;
    if (busy) dx = dz = 0;
    const spd = moveSpeed();
    const oldZ = P.z;
    P.moving = Math.hypot(dx, dz) > 0.08;
    if (P.moving) { P.x += dx * spd * dt; P.z += dz * spd * dt; P.yaw = Math.atan2(dx, dz); }
    if (P.kx) { P.x += P.kx * dt; P.z += P.kz * dt; P.kx *= 0.9; P.kz *= 0.9; if (Math.abs(P.kx) + Math.abs(P.kz) < 0.3) P.kx = P.kz = 0; }
    if (input.jump && P.ground && !busy) { P.vy = 15; P.ground = false; G.sfx('jump'); }
    input.jump = false;
    if (G.fly) { P.vy = 0; P.ground = false; P.y = Math.max(0, P.y + (((keys.Space || G.flyUp) ? 1 : 0) - ((keys.ShiftLeft || keys.ShiftRight || G.flyDown) ? 1 : 0)) * 12 * dt); }
    P.vy -= 42 * dt; P.y += P.vy * dt;
    if (P.y <= 0) { P.y = 0; P.vy = 0; P.ground = true; }
    if (P.hitT > 0) P.hitT -= dt;
    if (!G.noclip) W.collide(P, oldZ);
    // 밤에는 알 훔치는 구역(입구 z>0) 출입 금지: 들어가려 하면 입구에서 밀어냄
    if (G.isNight(Date.now()) && P.z > 0) { P.z = 0; G.ui.toastOnce('night', '밤에는 알 구역에 들어갈 수 없어요', '#ffb020'); }
    // 장애물
    if (P.z > 0 && P.hitT <= 0) {
      const h = W.hitHazard(P.x, P.y, P.z);
      if (h) {
        const away = Math.sign(P.x - h.h.x) || 1;
        knock(away * 0.6, -0.8, 16); G.sfx('hit'); W.emit(P.x, 2, P.z, '#ffffff', 25);
        if (P.carry) { dropCarry(); G.ui.toast('장애물에 맞아 알을 떨어뜨렸어요!', '#ff5a6a'); }
      }
    }
    // 훔치기 진행
    if (P.steal) {
      P.steal.t += dt;
      if (P.steal.t >= P.steal.dur) {
        if (P.steal.ok === false) cancelSteal('다른 사람이 먼저 가져갔어요!');
        else if (P.steal.ok === true || P.steal.t > P.steal.dur + 2.5) { const c = P.steal.c; P.steal = null; finishSteal(c); }
      }
    }
    // 로비에 들어오면 가방으로 (보스도 더 못 쫓아옴)
    if (P.carry && P.z < -1) toBag();
    // 러닝머신
    P.mill = -1;
    for (const m of W.mills) if (Math.abs(P.x - m.x) < 1.3 && Math.abs(P.z - m.z) < 3 && P.y < 0.5) { P.mill = m.i; break; }
    if (P.mill >= 0 && S.mills[P.mill] && !P.carry) { S.speed += G.MILLS[P.mill].g * dt; P.z -= 0; P.millFx = (P.millFx || 0) + dt; if (P.millFx > 0.5) { P.millFx = 0; G.ui.float('+' + G.fmt(G.MILLS[P.mill].g / 2) + ' 속도', '#7dd3fc'); } }
    // 상황별 행동
    P.ctx = findCtx();
    // 수입
    const inc = totalIncome();
    S.money += inc * dt;
    // 부화
    if (t - lastHatch > 0.5) {
      lastHatch = t;
      const hdt = Math.min(5, (now - (G.lastHatchNow || now)) / 1000); G.lastHatchNow = now;
      const mult = G.isNight(now) ? G.NIGHT.boost : 1;
      let changed = false;
      S.slots.forEach((it, k) => {
        if (!it) return;
        if (!it.ready) it.p = (it.p ?? Math.max(0, (now - it.t) / 1000)) + hdt * mult;
        if (it.p >= G.hatchTime(it)) {
          if (S.pets.length >= S.penCap) { if (!it.ready) { it.ready = true; changed = true; G.ui.toast(`펫 우리가 가득 찼어요! 우리를 넓히면 ${itemName(it)}이(가) 부화해요`, '#ffb020'); } return; }
          S.slots[k] = null; it.ready = false; it.h = true; it.eq = eqCount() < G.EQUIP_MAX; S.pets.push(it); changed = true;
          const sl = myBase().slots[k]; W.emit(sl.x, 1.5, sl.z, it.r >= 6 ? 'rainbow' : G.RAR[it.r].c, 70, 11); G.sfx('hatch');
          const nw = discover(it, true);
          G.ui.hatchShow(it, nw);
        }
      });
      if (changed) { syncBase(); saveLocal(); }
    }
    G.Boss.update(dt, t, P);
    nightTick(dt, now);
    if (G.Tut) G.Tut.update(dt, t);
    if (G.MP) G.MP.update(dt, t, mode0());
    // 아바타
    avatar.position.set(P.x, P.y, P.z);
    avatar.rotation.y += angDiff(avatar.rotation.y, P.yaw) * Math.min(1, dt * 14);
    if (P.emote) { P.emote.t -= dt; if (P.emote.t <= 0 || P.moving || P.carry) P.emote = null; }
    const mode = P.emote ? P.emote.e : P.steal || P.slapT > 0 ? 'steal' : !P.ground ? 'jump' : P.mill >= 0 && S.mills[P.mill] ? 'mill' : P.moving ? 'run' : 'idle';
    M.poseAvatar(avatar, mode, dt, mode === 'mill' ? 40 : spd, t, P.steal ? P.steal.t / P.steal.dur : P.slapT > 0 ? 0.35 : 0, !!P.carry);
    if (P.carry && P.carry.obj) { if (P.carry.obj.userData.anim) M.animPet(P.carry.obj, t); P.carry.obj.rotation.y += dt * 2; P.carry.obj.position.y = -0.2 + Math.sin(t * 6) * 0.06; }
    if (P.steal && P.steal.c.kind === 'ped' && P.steal.c.ped.obj) { const k = P.steal.t / P.steal.dur; P.steal.c.ped.obj.position.y = 1 + k * 1.5; }
    updateTrail(dt);
    for (const d of drops.values()) { if (now > d.until) { removeDrop(d.id); continue; } d.obj.rotation.y += dt * 1.5; d.obj.position.y = 0.2 + Math.abs(Math.sin(t * 3)) * 0.4; }
    if (P.slapT > 0) P.slapT -= dt;
    // 기지 오브젝트 애니메이션
    for (const base of W.bases) {
      if (!base.grp.visible) continue;
      base.slots.forEach(sl => {
        if (!sl.obj) return;
        const it = sl.it, u = sl.obj.userData;
        if (it) { const prog = Math.min(1, (it.p || 0) / G.hatchTime(it)); const sh = prog > 0.8 ? Math.sin(t * 30) * 0.08 * (prog - 0.8) * 5 : 0; u.egg.rotation.z = sh + Math.sin(t * 2 + sl.x) * 0.04; if (it.r === 7) u.mat.emissive.setHSL((t * 0.2) % 1, 1, 0.5); }
        if (u.tfx) u.tfx.children.forEach(r => r.rotation.z += dt * r.userData.spin);
      });
      if (base.petObjs) for (const v of base.petObjs.values()) {
        const wd = v.wd, o = v.obj, sz = v.it.sz || 1;
        const dx = wd.tx - wd.x, dz = wd.tz - wd.z, d = Math.hypot(dx, dz);
        if (d < 0.15) { wd.wait -= dt; if (wd.wait <= 0) { const lim = Math.max(1, 1.2 * sz); wd.tx = base.x + (Math.random() * 2 - 1) * (7.6 - lim); wd.tz = base.z + (Math.random() * 2 - 1) * (9.6 - lim); wd.wait = 1 + Math.random() * 4; } }
        else { const sp = 1.4 + v.it.r * 0.15, s = Math.min(d, sp * dt); wd.x += dx / d * s; wd.z += dz / d * s; o.rotation.y += angDiff(o.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 5); }
        o.position.x = wd.x; o.position.z = wd.z; v.label.position.x = wd.x; v.label.position.z = wd.z;
        M.animPet(o, t + wd.tx * 0.3);
        const u = o.userData; if (u.tfx) u.tfx.children.forEach(r => r.rotation.z += dt * r.userData.spin);
      }
    }
    // 월드
    const zi = W.update(dt, t, P.x, P.z, camera);
    if (zi !== P.zone) { P.zone = zi; G.ui.zone(zi); if (zi >= 0) G.sfx('zone'); }
    // 카메라
    cam.tx += (P.x - cam.tx) * Math.min(1, dt * 10); cam.ty += (P.y + 2.6 - cam.ty) * Math.min(1, dt * 8); cam.tz += (P.z - cam.tz) * Math.min(1, dt * 10);
    const cp = Math.cos(cam.pitch);
    camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * cam.dist, cam.ty + Math.sin(cam.pitch) * cam.dist, cam.tz + Math.cos(cam.yaw) * cp * cam.dist);
    if (G.shakeT > 0) { G.shakeT -= dt; const k = G.shakeT * 1.2; camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k; }
    camera.lookAt(v3.set(cam.tx, cam.ty, cam.tz));
    // UI
    G.ui.frame(inc);
    if (t - lastLabel > 3) { lastLabel = t; W.setBaseIncome(myBase(), inc); }
    if (t - lastSave > 5) { lastSave = t; saveLocal(); }
    if (t - lastCloud > 25) { lastCloud = t; G.cloud.save(); }
    if (t - lastBoard > 40) { lastBoard = t; G.cloud.top().then(rows => { if (rows.length) W.drawBoard(rows); }); }
  }

  // ---------- 채팅 · 이모트 ----------
  G.bubble = (av, text) => {
    if (!av) return;
    if (av.userData.bubble) { av.remove(av.userData.bubble); clearTimeout(av.userData.bubbleT); }
    const b = M.label([{ t: text, c: '#1a1a2a' }], { s: 1.0, fs: 46, bg: 'rgba(255,255,255,0.95)' });
    b.position.y = 6.3; av.add(b); av.userData.bubble = b;
    av.userData.bubbleT = setTimeout(() => { av.remove(b); if (av.userData.bubble === b) av.userData.bubble = null; }, 4500);
  };
  G.chat = i => { const txt = G.CHAT[i]; if (!txt) return; G.bubble(avatar, txt); if (G.MP) G.MP.send('chat', { i }); G.sfx('pop'); };
  G.emote = k => { if (P.carry) { G.ui.toast('알을 들고는 이모트를 할 수 없어요', '#ffb020'); return; } P.emote = { e: k, t: G.DANCE && G.DANCE[k] ? 8 : 4 }; };

  // ---------- 공유 도로 알 ----------
  async function dbClaim(k, ped, gen) {
    const c = G.MP && G.MP.ok && G.MP.client; if (!c) return true;
    try {
      const { error } = await c.from('egg_claims').insert({ k: (G.room ? G.room + '|' : '') + String(k).slice(0, 48), cid: curCycle, ped, gen, by: G.MP.sid, ms: Date.now() });
      if (!error) return true;
      return !(error.code === '23505' || /duplicate/i.test(error.message || ''));
    } catch (e) { return true; }
  }
  function takePed(ped) { W.clearPed(ped); ped.gen = (ped.gen || 0) + 1; ped.emptyUntil = Date.now() + G.PED_RESPAWN; }
  G.respawnPed = (ped) => {
    const cid = curCycle < 0 ? G.cycleId(Date.now()) : curCycle, gen = ped.gen || 0;
    if (gen === 0) {
      const sp = specialMap.get(ped.idx), taken = S.taken && S.taken.c === cid ? S.taken.p : [];
      if (sp && !taken.includes(ped.idx)) { W.spawnPedEgg(ped, sp.r, sp.sz); return; }
    }
    const e = G.pedEggFor(cid, ped.idx, gen, ped.zone);
    W.spawnPedEgg(ped, e.r, e.sz);
  };
  let specialMap = new Map();
  // ---------- 떨어진 알 (밀치기) ----------
  const drops = new Map(); G.drops = drops;
  function addDrop(id, x, z, item) {
    if (drops.has(id)) return;
    const obj = M.makeEgg(item.z, item.r); obj.scale.setScalar(Math.min(item.sz || 1, 1.8)); obj.position.set(x, 0, z); scene.add(obj);
    const label = M.label([{ t: '떨어진 ' + G.RAR[item.r].n + ' 알', c: G.RAR[item.r].c }], { s: 0.7, fs: 40 }); label.position.set(x, 3, z); scene.add(label);
    const ring = new T.Mesh(M.geo.ring, M.glowMat(G.RAR[item.r].c, 0.8)); ring.rotation.x = -Math.PI / 2; ring.scale.setScalar(3); ring.position.set(x, 0.06, z); scene.add(ring);
    drops.set(id, { id, x, z, item, obj, label, ring, until: Date.now() + 40000 });
  }
  function removeDrop(id) { const d = drops.get(id); if (!d) return; scene.remove(d.obj); scene.remove(d.label); scene.remove(d.ring); drops.delete(id); }
  function cancelSteal(msg) { if (!P.steal) return; if (P.steal.c.kind === 'ped' && P.steal.c.ped.obj) P.steal.c.ped.obj.position.y = 1; P.steal = null; G.ui.toast(msg, '#ffb020'); G.sfx('no'); }
  const earlier = (t, s2, myT) => t < myT || (t === myT && s2 < G.MP.sid);
  G.onNet = (e, p, other) => {
    const now = Date.now();
    if (e === 'claim') {
      if (P.steal && P.steal.c.kind === 'ped' && P.steal.c.ped.idx === p.id && (P.steal.c.ped.gen || 0) === p.gen && earlier(p.t, p.s, P.steal.claimT)) cancelSteal('다른 사람이 먼저 잡았어요!');
    } else if (e === 'took') {
      const ped = W.peds[p.id]; if (!ped || ped.special || (ped.gen || 0) !== p.gen) return;
      if (P.steal && P.steal.c.kind === 'ped' && P.steal.c.ped === ped) cancelSteal('다른 사람이 먼저 가져갔어요!');
      takePed(ped);
    } else if (e === 'stateReq') {
      const peds = W.peds.filter(q => (q.gen || 0) > 0).map(q => [q.idx, q.gen, q.emptyUntil || 0]);
      const ds = [...drops.values()].map(d => [d.id, +d.x.toFixed(1), +d.z.toFixed(1), [d.item.z, d.item.r, d.item.sz || 1]]);
      G.MP.send('state', { cid: curCycle, peds, drops: ds });
    } else if (e === 'state') {
      if (p.cid !== curCycle || !Array.isArray(p.peds)) return;
      for (const [idx, gen, eu] of p.peds) { const ped = W.peds[idx]; if (!ped || gen <= (ped.gen || 0)) continue; W.clearPed(ped); ped.gen = gen; ped.emptyUntil = eu; if (now >= eu) G.respawnPed(ped); }
      (p.drops || []).forEach(([id, x, z, a]) => { if (G.ZONES[a[0]] && G.RAR[a[1]]) addDrop(id, +x, +z, { id: G.uid(), z: a[0], r: a[1], sz: +a[2] || 1, tr: [], h: false, t: 0 }); });
    } else if (e === 'chat') {
      const txt = G.CHAT[p.i | 0]; if (txt && other) { G.bubble(other.av, txt); G.ui.chatLog(other.name, txt); }
    } else if (e === 'slap') {
      if (other) other.slapUntil = performance.now() + 350;
      if (p.to !== G.MP.sid) return;
      knock(+p.dx || 0, +p.dz || 0, 20); G.ui.shake(0.35); G.sfx('slap'); W.emit(P.x, 2.5, P.z, '#ffffff', 30, 8);
      if (P.steal) P.steal = null;
      if (P.carry) {
        const c = dropCarry(), id = G.uid(), it = c.item;
        const x = P.x + (Math.random() - 0.5) * 2, z = P.z + (Math.random() - 0.5) * 2;
        addDrop(id, x, z, it); G.MP.send('drop', { id, x: +x.toFixed(1), z: +z.toFixed(1), it: [it.z, it.r, it.sz || 1] });
        G.ui.toast(`${other ? other.name : '누군가'}에게 밀쳐져 알을 떨어뜨렸어요! 얼른 주우세요`, '#ff5a6a');
      } else G.ui.toast(`${other ? other.name : '누군가'}에게 밀쳐졌어요!`, '#ffb020');
    } else if (e === 'drop') {
      const a = p.it || []; if (G.ZONES[a[0]] && G.RAR[a[1]]) addDrop(p.id, +p.x, +p.z, { id: G.uid(), z: a[0], r: a[1], sz: +a[2] || 1, tr: [], h: false, t: 0 });
    } else if (e === 'dclaim') {
      if (P.steal && P.steal.c.kind === 'drop' && P.steal.c.id === p.id && earlier(p.t, p.s, P.steal.claimT)) cancelSteal('다른 사람이 먼저 주웠어요!');
    } else if (e === 'admin') {
      if (p.to === 'all' || p.to === G.MP.sid) G.Admin.apply(p, true);
    } else if (e === 'pick') {
      if (P.steal && P.steal.c.kind === 'drop' && P.steal.c.id === p.id) cancelSteal('다른 사람이 먼저 주웠어요!');
      removeDrop(p.id);
    }
  };

  // ---------- 밤 주기 · 특별 알 ----------
  let curCycle = -1, wasNight = false;
  function spawnSpecials(cid, announce) {
    const taken = S.taken && S.taken.c === cid ? S.taken.p : [];
    const list = G.specialEggs(cid, 5);
    specialMap = new Map(list.map(e => [e.ped, e]));
    W.peds.forEach(p => { p.gen = 0; p.emptyUntil = 0; G.respawnPed(p); });
    list.forEach((e, i) => {
      const ped = W.peds[e.ped]; if (!ped || taken.includes(ped.idx)) return;
      if (announce) setTimeout(() => G.ui.alert(`${G.ZONES[e.z].n}에 ${G.RAR[e.r].n} ${G.eggName(e.z, e.r)} 등장!`, G.RAR[e.r].c), 600 + i * 2600);
    });
    if (announce) G.sfx('discover');
  }
  function nightTick(dt, now) {
    const cid = G.cycleId(now), night = G.isNight(now);
    G.nightK += ((night ? 1 : 0) - (G.nightK || 0)) * Math.min(1, dt * 2);
    if (cid !== curCycle) {
      const first = curCycle < 0; curCycle = cid;
      drops.forEach((d, id) => removeDrop(id));
      spawnSpecials(cid, !first || night);
      if (!first) { G.ui.alert('밤이 되었어요! 알이 새로 바뀌고 부화 30배!', '#8fa8ff'); G.sfx('zone'); }
    }
    if (wasNight && !night) G.ui.toast('아침이 밝았어요. 특별 알은 누가 훔칠 때까지 남아 있어요!', '#ffd84a');
    wasNight = night;
  }
  G.nightK = 0;
  function mode0() { return P.emote && !P.moving ? P.emote.e : P.steal || P.slapT > 0 ? 'steal' : !P.ground ? 'jump' : P.mill >= 0 && S.mills[P.mill] ? 'mill' : P.moving ? 'run' : 'idle'; }
  G.avatar = () => avatar;
  function findCtx() {
    if (P.steal) return null;
    if (!P.carry) {
      for (const d of drops.values()) if (Math.hypot(d.x - P.x, d.z - P.z) < 2.6) return { kind: 'drop', id: d.id, x: d.x, z: d.z, label: `떨어진 ${G.RAR[d.item.r].n} 알 줍기` };
      if (G.MP && G.MP.ok) { let bo = null, bd2 = 3.4; for (const o of G.MP.others.values()) { if (!o.av.visible) continue; const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < bd2 && (o.carryKey || !bo)) { bd2 = d; bo = o; } } if (bo && bo.carryKey) return { kind: 'slap', o: bo, label: `${bo.name} 밀치기!` }; if (bo) P.slapCand = bo; else P.slapCand = null; }
      let best = null, bd = 3;
      if (P.z > 0) for (const p of W.peds) { if (!p.item) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = { kind: 'ped', ped: p, x: p.x, z: p.z, label: `${G.RAR[p.item.r].n} 알 훔치기` }; } }
      if (best) return best;
      if (P.slapCand) return { kind: 'slap', o: P.slapCand, label: `${P.slapCand.name} 밀치기` };
    }
    if (P.mill >= 0 && !S.mills[P.mill]) { const m = W.mills[P.mill]; return { kind: 'mill', i: P.mill, x: m.x, z: m.z, label: `Lv.${P.mill + 1} 해금 $${G.fmt(G.MILLS[P.mill].cost)}` }; }
    for (const it of W.interact) if (Math.hypot(it.x - P.x, it.z - P.z) < it.r) return { kind: it.kind, label: it.label };
    if (W.inBase(myBase(), P.x, P.z)) return { kind: 'base', label: '펫 관리' };
    return null;
  }

  // ---------- 트레일 ----------
  const trail = []; let trailAcc = 0;
  function updateTrail(dt) {
    if (!trail.length) for (let i = 0; i < 70; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: M.glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); s.visible = false; s.userData.life = 0; scene.add(s); trail.push(s); }
    const on = S.trail >= 0 && P.moving;
    trailAcc += dt;
    if (on && trailAcc > 0.02) {
      trailAcc = 0;
      const s = trail.find(q => q.userData.life <= 0);
      if (s) {
        const tr = G.TRAILS[S.trail];
        s.visible = true; s.userData.life = 0.7;
        s.position.set(P.x + (Math.random() - 0.5) * 0.6, P.y + 0.6 + Math.random() * 1.2, P.z + (Math.random() - 0.5) * 0.6);
        if (tr.c === 'rainbow') s.material.color.setHSL((t * 0.8) % 1, 1, 0.6); else s.material.color.set(tr.c);
        s.material.blending = S.trail === 11 ? T.NormalBlending : T.AdditiveBlending;
      }
    }
    for (const s of trail) if (s.userData.life > 0) { s.userData.life -= dt; const k = s.userData.life / 0.7; s.scale.setScalar(0.3 + k * 1.1); s.material.opacity = k; if (s.userData.life <= 0) s.visible = false; s.position.y += dt * 0.4; }
  }

  // ---------- 상점/퓨즈/판매 동작 (UI에서 호출) ----------
  G.buyTrait = i => { const c = G.TRAITS[i].cost; if (S.money < c) return false; S.money -= c; S.inv[i]++; G.sfx('buy'); G.saveNow(); return true; };
  G.buyTrail = i => { if (S.trails[i]) { S.trail = S.trail === i ? -1 : i; G.saveNow(); return true; } const c = G.TRAILS[i].cost; if (S.money < c) return false; S.money -= c; S.trails[i] = true; S.trail = i; G.sfx('buy'); G.saveNow(); return true; };
  // 특성: 펫(id) 또는 둥지 알
  G.applyTrait = (id, ti) => {
    const it = S.pets.find(p => p.id === id) || S.slots.find(e => e && e.id === id); if (!it || S.inv[ti] <= 0) return '없음';
    it.tr = it.tr || [];
    if (it.tr.includes(ti)) return '이미 바른 변이';
    if (it.tr.length >= 3) return '변이는 최대 3개';
    S.inv[ti]--; it.tr.push(ti); syncBase(); G.saveNow();
    const b = myBase(); W.emit(b.x, 2, b.z, G.TRAITS[ti].c === 'rainbow' ? 'rainbow' : G.TRAITS[ti].c, 60); G.sfx('buy');
    return '';
  };
  const sold = v => { S.money += v; G.sfx('coin'); W.emit(15, 3, -30, '#ffd84a', 30); saveLocal(); return v; };
  G.sellBag = i => { const it = S.bag[i]; if (!it) return 0; S.bag.splice(i, 1); G.ui.bag(); return sold(G.sellOf(it)); };
  G.sellSlot = k => { const it = S.slots[k]; if (!it) return 0; S.slots[k] = null; syncBase(); return sold(G.sellOf(it)); };
  G.sellPet = id => { const i = S.pets.findIndex(p => p.id === id); if (i < 0) return 0; const it = S.pets.splice(i, 1)[0]; syncBase(); return sold(G.sellOf(it)); };
  // ref: 'b3' 둥지 3번, 'g2' 가방 2번, 'p아이디' 펫
  G.getRef = ref => ref[0] === 'b' ? S.slots[+ref.slice(1)] : ref[0] === 'g' ? S.bag[+ref.slice(1)] : S.pets.find(p => p.id === ref.slice(1));
  G.fuse = (refs) => new Promise(res => {
    const its = refs.map(G.getRef);
    if (its.length !== 3 || its.some(i => !i) || new Set(its.map(i => i.r)).size !== 1 || its[0].r >= 7) return res(null);
    refs.filter(r => r[0] === 'b').forEach(r => S.slots[+r.slice(1)] = null);
    S.bag = S.bag.filter(it => !its.includes(it));
    S.pets = S.pets.filter(it => !its.includes(it));
    syncBase(); G.ui.bag();
    W.fuseBusy = true; G.sfx('fuse');
    setTimeout(() => {
      W.fuseBusy = false;
      const z = Math.max(...its.map(i => i.z)), r = its[0].r + 1;
      const tr = [...new Set(its.flatMap(i => i.tr || []))].slice(0, 3);
      const it = { id: G.uid(), z, r, tr, sz: Math.max(...its.map(i => i.sz || 1)), h: false, t: 0 };
      S.bag.push(it); G.ui.bag(); saveLocal();
      W.emit(-15, 4, -30, G.RAR[r].c, 80, 12); G.sfx('discover');
      res(it);
    }, 2600);
  });
  G.resetSave = () => { G.ls.del(SAVE_KEY); const id = S.id; S = defSave(); S.id = id; G.cloud.save(); location.reload(); };
  G.importCode = async code => { const d = await G.cloud.load(code.trim()); if (!d) return false; S = fix(d); saveLocal(); location.reload(); return true; };
})();
