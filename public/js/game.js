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
  let bots = []; G.bots = () => bots;
  let t = 0, lastSave = 0, lastCloud = 0, lastLabel = 0, lastHatch = 0, lastBoard = -100;

  // ---------- 저장 ----------
  function defSave() {
    return { v: 1, id: G.uid() + G.uid(), name: '알도둑' + Math.floor(100 + Math.random() * 900), money: 150, speed: 10,
      slots: Array(G.SLOTS).fill(null), inv: Array(G.TRAITS.length).fill(0), trails: Array(G.TRAILS.length).fill(false), trail: -1,
      mills: G.MILLS.map((m, i) => i === 0), found: {}, lockUntil: 0, lockReady: 0, lastT: Date.now(), best: 0, steals: 0 };
  }
  function fix(s) {
    const d = defSave();
    for (const k in d) if (s[k] === undefined) s[k] = d[k];
    while (s.slots.length < G.SLOTS) s.slots.push(null);
    return s;
  }
  function loadLocal() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v ? fix(s) : null; } catch (e) { return null; } }
  function saveLocal() { S.lastT = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
  G.saveNow = () => { saveLocal(); G.cloud.save(); };

  // Supabase REST (라이브러리 없이)
  G.cloud = {
    ok: !!(G.SUPA && G.SUPA.url),
    h() { return { apikey: G.SUPA.key, Authorization: 'Bearer ' + G.SUPA.key, 'Content-Type': 'application/json' }; },
    async save() {
      if (!this.ok || !S) return;
      try {
        await fetch(G.SUPA.url + '/rest/v1/egg_players', { method: 'POST', headers: { ...this.h(), Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ id: S.id, nickname: S.name.slice(0, 16), money: S.money, income: totalIncome(), speed: S.speed, discovered: Object.keys(S.found).length, data: S, updated_at: new Date().toISOString() }) });
        G.cloudState = '연결됨';
      } catch (e) { G.cloudState = '오프라인'; }
    },
    async load(id) {
      if (!this.ok) return null;
      try { const r = await fetch(G.SUPA.url + '/rest/v1/egg_players?select=data,updated_at&id=eq.' + encodeURIComponent(id), { headers: this.h() }); const j = await r.json(); return j[0] ? j[0].data : null; } catch (e) { return null; }
    },
    async top() {
      if (!this.ok) return [];
      try { const r = await fetch(G.SUPA.url + '/rest/v1/egg_players?select=nickname,income,money,discovered&order=income.desc&limit=20', { headers: this.h() }); const j = await r.json(); return Array.isArray(j) ? j : []; } catch (e) { return []; }
    }
  };

  // ---------- 계산 ----------
  function totalIncome() { return S.slots.reduce((a, it) => a + (it ? G.incomeOf(it) : 0), 0); }
  G.totalIncome = totalIncome;
  function moveSpeed() {
    let v = Math.min(10 + Math.sqrt(S.speed) * 2.4, 220);
    if (S.trail >= 0) v *= 1 + G.TRAILS[S.trail].b;
    if (P.carry) v *= G.RAR[P.carry.item.r].pen;
    return v;
  }
  G.moveSpeed = moveSpeed;
  const myBase = () => W.bases[0];

  // ---------- 시작 ----------
  G.start = async (nick) => {
    S = loadLocal() || defSave();
    if (nick) S.name = nick.slice(0, 16);
    const cloud = await Promise.race([G.cloud.load(S.id), new Promise(r => setTimeout(() => r(null), 2500))]);
    if (cloud && cloud.lastT > S.lastT) { S = fix(cloud); if (nick) S.name = nick.slice(0, 16); }
    initRender();
    W.init(scene);
    G.Boss.init(scene);
    avatar = M.makeAvatar('#3b82f6', '#1e3a8a', '#3a2418', 0);
    scene.add(avatar);
    W.mills.forEach(m => W.setMillLabel(m, S.mills[m.i]));
    initBots();
    refreshBase(myBase(), S.slots);
    // 오프라인 수익
    const off = Math.min((Date.now() - S.lastT) / 1000, 7200);
    if (off > 30 && totalIncome() > 0) { const g = totalIncome() * off * 0.5; S.money += g; G.ui.popup('오프라인 수익', `${Math.floor(off / 60)}분 동안 기지가 $${G.fmt(g)}를 벌었어요!`, '#7dffb0'); }
    P.x = 0; P.z = -40; P.yaw = 0;
    initInput();
    G.ui.init();
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      try { update(dt); } catch (e) { console.error(e); }
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    setTimeout(() => G.ui.toast('도로 끝으로 갈수록 희귀한 알! 알을 훔쳐 기지로 가져오세요', '#ffd84a'), 800);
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
    addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space') { input.jump = true; e.preventDefault(); } if (e.code === 'KeyE') G.action(); if (e.code === 'KeyQ') G.lockBase(); });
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

  // ---------- 봇 ----------
  function initBots() {
    bots = G.BOT_NAMES.map((name, i) => {
      const base = W.bases[i + 1];
      const av = M.makeAvatar(G.BOT_COLORS[i], M.shade(G.BOT_COLORS[i], -0.45), ['#1a1a1a', '#f4d03f', '#7a3a1a', '#222', '#c0392b'][i], i % 2);
      const tag = M.label([{ t: name, c: G.BOT_COLORS[i] }], { s: 0.9 }); tag.position.y = 5.2; av.add(tag);
      scene.add(av);
      const b = { i, name, base, av, x: base.x, z: base.z, yaw: 0, state: 'home', timer: 4 + i * 3, path: [], carry: null, carryObj: null, slots: [], steal: 0, lockT: 20 + Math.random() * 40, spd: 15 + i * 1.3, react: 0 };
      const maxZ = Math.min(15, 2 + i * 3);
      const n = 4 + Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) { const z = Math.floor(Math.random() * (maxZ + 1)); const r = G.rollRarity(z + 2); b.slots.push({ id: G.uid(), z, r, tr: Math.random() < 0.25 ? [Math.floor(Math.random() * 4)] : [], h: Math.random() < 0.7, t: Date.now() }); }
      refreshBase(base, b.slots);
      return b;
    });
  }
  const entrance = (base, out = 3) => ({ x: base.x + base.side * (9 + out), z: base.z });
  function botGo(b, pts, state) { b.path = pts; b.state = state; }
  function botThink(b) {
    const r = Math.random(), myItems = S.slots.filter(Boolean).length;
    const locked = Date.now() < S.lockUntil;
    if (r < 0.3 && myItems > 0 && !locked) {
      G.ui.toast(`${b.name}이(가) 내 기지를 털러 와요! 잠금 버튼을 누르거나 붙잡으세요`, '#ff5a6a'); G.sfx('alarm');
      const mb = myBase(), e = entrance(b.base), me = entrance(mb);
      botGo(b, [e, { x: 0, z: (b.z + mb.z) / 2 }, me, { x: mb.x + mb.side * 2, z: mb.z }], 'raid');
    } else if (r < 0.8) {
      const maxZ = Math.min(15, 2 + b.i * 3);
      const cand = W.peds.filter(p => p.item && p.zone <= maxZ);
      if (!cand.length) { b.timer = 5; return; }
      const ped = cand[Math.floor(Math.random() * cand.length)];
      const e = entrance(b.base);
      b.ped = ped;
      botGo(b, [e, { x: Math.random() * 10 - 5, z: -2 }, { x: ped.x * 0.6, z: Math.max(2, ped.z - 6) }, { x: ped.x, z: ped.z - 1.8 }], 'road');
    } else b.timer = 4 + Math.random() * 6;
  }
  function setBotCarry(b, item) {
    if (b.carryObj) { b.av.userData.hold.remove(b.carryObj); b.carryObj = null; }
    b.carry = item;
    if (item) { b.carryObj = item.h ? M.makePet(item.z, item.r) : M.makeEgg(item.z, item.r); b.carryObj.scale.setScalar(0.7); b.av.userData.hold.add(b.carryObj); }
  }
  function botHome(b) {
    const pts = [];
    const inside = W.bases.find(bs => bs !== b.base && W.inBase(bs, b.x, b.z));
    if (inside) pts.push(entrance(inside));
    if (b.z > 0) pts.push({ x: Math.max(-8, Math.min(8, b.x)), z: -3 });
    pts.push(entrance(b.base), { x: b.base.x + b.base.side * 3, z: b.base.z + (Math.random() * 8 - 4) });
    botGo(b, pts, 'return');
  }
  function updateBots(dt) {
    const now = Date.now();
    for (const b of bots) {
      // 봇 기지 잠금 주기
      b.lockT -= dt;
      if (b.lockT <= 0) { if (now < b.base.lockUntil) { b.lockT = 30 + Math.random() * 50; } else { b.base.lockUntil = now + 18000; b.lockT = 18; } }
      b.base.laser.visible = now < b.base.lockUntil;
      let moving = false, sp = b.spd;
      if (b.state === 'chase') {
        if (b.react > 0) b.react -= dt;
        else if (!P.carry || P.carry.bot !== b) botHome(b);
        else {
          const dx = P.x - b.x, dz = P.z - b.z, d = Math.hypot(dx, dz);
          sp = b.spd * 1.08;
          if (d < 1.9) { // 잡힘!
            const it = P.carry.item; dropCarry(); b.slots.push(it); refreshBase(b.base, b.slots);
            knock(-dx / d, -dz / d, 14); G.ui.toast(`${b.name}에게 잡혔어요! 알을 빼앗겼어요`, '#ff5a6a'); G.sfx('hit'); botHome(b);
          } else { b.x += dx / d * sp * dt; b.z += dz / d * sp * dt; b.yaw = Math.atan2(dx, dz); moving = true; }
          if (P.z > 0) { botHome(b); G.ui.toast(`${b.name}을(를) 따돌렸어요!`, '#7dffb0'); }
        }
      } else if (b.steal > 0) {
        b.steal -= dt;
        if (b.steal <= 0) b.onSteal();
      } else if (b.path.length) {
        const tg = b.path[0], dx = tg.x - b.x, dz = tg.z - b.z, d = Math.hypot(dx, dz);
        if (d < 0.6) {
          b.path.shift();
          if (!b.path.length) arrive(b);
        } else { const s = Math.min(d, sp * dt); b.x += dx / d * s; b.z += dz / d * s; b.yaw = Math.atan2(dx, dz); moving = true; }
      } else if (b.state === 'home') {
        b.timer -= dt; if (b.timer <= 0) botThink(b);
      }
      // 봇이 내 물건을 들고 있을 때 터치하면 되찾기
      if (b.carry && b.carry.mine && Math.hypot(P.x - b.x, P.z - b.z) < 2.2) {
        const it = b.carry; it.mine = undefined; setBotCarry(b, null);
        const k = S.slots.indexOf(null); if (k >= 0) S.slots[k] = it; refreshBase(myBase(), S.slots);
        G.ui.toast(`${b.name}에게서 되찾았어요!`, '#7dffb0'); G.sfx('coin'); W.emit(b.x, 3, b.z, '#7dffb0', 30); botHome(b);
      }
      b.av.position.set(b.x, 0, b.z);
      b.av.rotation.y += angDiff(b.av.rotation.y, b.yaw) * Math.min(1, dt * 12);
      M.poseAvatar(b.av, b.steal > 0 ? 'steal' : moving ? 'run' : 'idle', dt, sp, t + b.i, b.steal > 0 ? 1 - b.steal / 0.8 : 0, !!b.carry);
      if (b.carryObj) b.carryObj.rotation.y += dt * 2;
    }
  }
  function arrive(b) {
    if (b.state === 'road') {
      const ped = b.ped;
      if (ped && ped.item && Math.hypot(ped.x - b.x, ped.z - b.z) < 3.5) {
        b.yaw = Math.atan2(ped.x - b.x, ped.z - b.z);
        b.steal = 0.8;
        b.onSteal = () => { if (ped.item) { const it = { id: G.uid(), z: ped.item.z, r: ped.item.r, tr: [], h: false, t: Date.now() }; W.clearPed(ped); ped.wait = 6; setBotCarry(b, it); } botHome(b); };
      } else botHome(b);
    } else if (b.state === 'raid') {
      const mb = myBase();
      if (Date.now() < S.lockUntil) { G.ui.toast(`${b.name}이(가) 잠금에 막혀 돌아가요`, '#7dffb0'); botHome(b); return; }
      const idx = S.slots.map((it, k) => it ? k : -1).filter(k => k >= 0);
      if (!idx.length) { botHome(b); return; }
      const k = idx.reduce((a, c) => G.incomeOf(S.slots[c]) > G.incomeOf(S.slots[a]) ? c : a, idx[0]);
      const sl = mb.slots[k];
      botGo(b, [{ x: sl.x, z: sl.z + 1.6 }], 'raid2');
    } else if (b.state === 'raid2') {
      b.steal = 0.8;
      b.onSteal = () => {
        if (Date.now() < S.lockUntil) { botHome(b); return; }
        const mb = myBase();
        let best = -1, bd = 1e9; S.slots.forEach((it, k) => { if (it) { const d = Math.hypot(mb.slots[k].x - b.x, mb.slots[k].z - b.z); if (d < bd) { bd = d; best = k; } } });
        if (best >= 0 && bd < 4) { const it = S.slots[best]; S.slots[best] = null; it.mine = true; refreshBase(mb, S.slots); setBotCarry(b, it); G.ui.toast(`${b.name}이(가) 내 ${itemName(it)}을(를) 훔쳤어요! 쫓아가서 터치!`, '#ff5a6a'); G.sfx('alarm'); }
        botHome(b);
      };
    } else if (b.state === 'return') {
      if (b.carry) {
        const it = b.carry; it.mine = undefined; setBotCarry(b, null);
        if (b.slots.length >= G.SLOTS) { b.slots.sort((a, c) => G.incomeOf(c) - G.incomeOf(a)); b.slots.pop(); }
        b.slots.push(it); refreshBase(b.base, b.slots);
      }
      b.state = 'home'; b.timer = 5 + Math.random() * 8;
    }
  }
  const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

  // ---------- 기지 표시 ----------
  const itemName = it => it.h ? G.petName(it.z, it.r) : `${G.ZONES[it.z].n} ${G.RAR[it.r].n} 알`;
  G.itemName = itemName;
  function refreshBase(base, items) {
    base.slots.forEach((sl, k) => {
      const it = items[k] || null;
      const key = it ? it.id + (it.h ? 'h' : 'e') + (it.tr || []).join(',') : '';
      if (sl.key === key) return;
      sl.key = key;
      if (sl.obj) { base.grp.remove(sl.obj); sl.obj = null; }
      if (sl.label) { base.grp.remove(sl.label); sl.label = null; }
      if (!it) return;
      const o = it.h ? M.makePet(it.z, it.r) : M.makeEgg(it.z, it.r, { traits: it.tr });
      if (it.h && it.tr && it.tr.length) M.addTraitFx(o, it.tr);
      o.position.set(sl.x, 0.5, sl.z); o.rotation.y = base.side * Math.PI / 2;
      base.grp.add(o); sl.obj = o;
      const R = G.RAR[it.r];
      sl.label = M.label([{ t: itemName(it), c: R.c }, { t: '$' + G.fmt(G.incomeOf(it)) + '/s', c: '#7dffb0' }], { s: 0.62, fs: 40 });
      sl.label.position.set(sl.x, it.h ? 3.6 : 3.0, sl.z); base.grp.add(sl.label);
      sl.it = it;
    });
    let inc = 0; items.forEach(it => { if (it) inc += G.incomeOf(it); });
    W.setBaseIncome(base, inc);
  }
  G.refreshMyBase = () => refreshBase(myBase(), S.slots);

  // ---------- 운반 ----------
  function setCarry(c) {
    if (P.carry && P.carry.obj) avatar.userData.hold.remove(P.carry.obj);
    P.carry = c;
    if (c) { c.obj = c.item.h ? M.makePet(c.item.z, c.item.r) : M.makeEgg(c.item.z, c.item.r, { traits: c.item.tr }); c.obj.scale.setScalar(0.75); c.obj.position.y = -0.2; avatar.userData.hold.add(c.obj); }
    G.ui.carry(c ? c.item : null);
  }
  function dropCarry() { const c = P.carry; setCarry(null); return c; }
  G.onBossCatch = (b, nx, nz) => {
    dropCarry(); knock(nx, nz, 24); G.ui.shake(0.6); G.sfx('hit'); W.emit(P.x, 2, P.z, b.def.e, 40, 10);
    const short = Math.max(0, G.recSpeed(b.z) - S.speed);
    G.ui.toast(`보스 「${b.def.n}」에게 잡혀 알을 빼앗겼어요!` + (short > 0 ? ` 권장 속도까지 ${G.fmt(short)} 남음` : ''), '#ff5a6a');
  };
  function knock(nx, nz, f) { P.kx = nx * f; P.kz = nz * f; P.vy = 9; P.ground = false; P.hitT = 0.6; }

  function deposit() {
    const k = S.slots.indexOf(null);
    if (k < 0) { if (!P.fullWarn) { G.ui.toast('기지가 가득 찼어요! 판매하거나 퓨즈하세요', '#ffb020'); P.fullWarn = 1; } return; }
    const c = P.carry; setCarry(null);
    const it = c.item; it.id = it.id || G.uid(); it.t = it.t || Date.now(); it.tr = it.tr || [];
    S.slots[k] = it;
    if (c.bot) { c.bot.react = 0; botHome(c.bot); }
    refreshBase(myBase(), S.slots);
    const sl = myBase().slots[k];
    W.emit(sl.x, 2, sl.z, G.RAR[it.r].c, 50, 9); G.sfx('deposit');
    S.steals++;
    G.ui.toast(`${itemName(it)} 획득! +$${G.fmt(G.incomeOf(it))}/s`, G.RAR[it.r].c);
    if (it.h) discover(it);
    saveLocal();
  }
  function discover(it) {
    const key = it.z + '-' + it.r;
    if (S.found[key]) return;
    S.found[key] = 1;
    const R = G.RAR[it.r], money = Math.max(150, G.RAR[it.r].inc * G.zoneMult(it.z) * 120);
    S.speed += R.spd; S.money += money;
    G.ui.popup('새로운 펫 발견!', `${G.petName(it.z, it.r)} (${G.ZONES[it.z].n} · ${R.n})<br>속도 +${R.spd} · $${G.fmt(money)} 보너스`, R.c, it);
    G.sfx('discover');
  }

  // ---------- 행동 버튼 ----------
  G.action = () => {
    const c = P.ctx; if (!c || P.steal || P.hitT > 0) return;
    if (c.kind === 'ped' || c.kind === 'botslot') {
      P.steal = { t: 0, dur: 0.75, c };
      P.yaw = Math.atan2(c.x - P.x, c.z - P.z);
      G.sfx('grab');
    } else if (c.kind === 'fuse') G.ui.openFuse();
    else if (c.kind === 'sell') G.ui.openSell();
    else if (c.kind === 'base') G.ui.openBase();
    else if (c.kind === 'mill') {
      const m = G.MILLS[c.i];
      if (S.money < m.cost) { G.ui.toast('돈이 부족해요', '#ff5a6a'); G.sfx('no'); return; }
      S.money -= m.cost; S.mills[c.i] = true; W.setMillLabel(W.mills[c.i], true);
      G.ui.toast(`러닝머신 Lv.${c.i + 1} 해금!`, G.MILL_COLORS[c.i]); G.sfx('buy'); W.emit(c.x, 2, c.z, G.MILL_COLORS[c.i], 50);
    }
  };
  function finishSteal(c) {
    if (c.kind === 'ped') {
      const ped = c.ped; if (!ped.item) return;
      const it = { id: G.uid(), z: ped.item.z, r: ped.item.r, tr: [], h: false, t: 0 };
      W.clearPed(ped); ped.wait = 6;
      setCarry({ item: it, src: 'ped' });
      G.Boss.wake(ped.zone);
      if (it.r >= 4) G.ui.toast(`${G.RAR[it.r].n} 알을 훔쳤다! 장애물 조심!`, G.RAR[it.r].c);
    } else {
      const b = c.bot; const k = b.slots.indexOf(c.it); if (k < 0) return;
      b.slots.splice(k, 1); refreshBase(b.base, b.slots);
      const it = c.it; it.t = it.h ? it.t : Date.now();
      setCarry({ item: it, src: 'bot', bot: b });
      if (b.state === 'home' || b.path.length === 0) { b.state = 'chase'; b.path = []; b.react = 1.1; b.steal = 0; }
      G.ui.toast(`${b.name}이(가) 쫓아와요! 내 기지로 도망치세요!`, '#ff5a6a'); G.sfx('alarm');
    }
    P.fullWarn = 0;
  }
  G.lockBase = () => {
    const now = Date.now();
    if (now < S.lockReady) { G.ui.toast(`잠금 재사용까지 ${Math.ceil((S.lockReady - now) / 1000)}초`, '#ffb020'); return; }
    S.lockUntil = now + 45000; S.lockReady = now + 90000;
    G.ui.toast('기지 잠금! 45초 동안 아무도 못 들어와요', '#7dd3fc'); G.sfx('lock');
  };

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
    P.vy -= 42 * dt; P.y += P.vy * dt;
    if (P.y <= 0) { P.y = 0; P.vy = 0; P.ground = true; }
    if (P.hitT > 0) P.hitT -= dt;
    W.collide(P, oldZ);
    // 잠긴 봇 기지 밀어내기
    for (const b of W.bases) if (b.i > 0 && now < b.lockUntil && W.inBase(b, P.x, P.z, -0.5)) { P.x = b.x + b.side * 10.2; G.ui.toastOnce('locked', '레이저 잠금 중! 잠시 후 다시 오세요', '#ff5a6a'); }
    // 장애물
    if (P.z > 0 && P.hitT <= 0) {
      const h = W.hitHazard(P.x, P.y, P.z);
      if (h) {
        const away = Math.sign(P.x - h.h.x) || 1;
        knock(away * 0.6, -0.8, 16); G.sfx('hit'); W.emit(P.x, 2, P.z, '#ffffff', 25);
        if (P.carry) { const c = dropCarry(); G.ui.toast('장애물에 맞아 알을 떨어뜨렸어요!', '#ff5a6a'); if (c.bot) { c.bot.slots.push(c.item); refreshBase(c.bot.base, c.bot.slots); botHome(c.bot); } }
      }
    }
    // 훔치기 진행
    if (P.steal) {
      P.steal.t += dt;
      if (P.steal.t >= P.steal.dur) { const c = P.steal.c; P.steal = null; finishSteal(c); }
    }
    // 기지 입금
    if (P.carry && W.inBase(myBase(), P.x, P.z, 0.5)) deposit();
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
      S.slots.forEach((it, k) => {
        if (it && !it.h && now >= it.t + G.RAR[it.r].hatch * 1000) {
          it.h = true; refreshBase(myBase(), S.slots);
          const sl = myBase().slots[k]; W.emit(sl.x, 1.5, sl.z, it.r >= 6 ? 'rainbow' : G.RAR[it.r].c, 70, 11); G.sfx('hatch');
          G.ui.toast(`부화! ${G.petName(it.z, it.r)}`, G.RAR[it.r].c);
          discover(it);
        }
      });
      for (const b of bots) b.slots.forEach(it => { if (!it.h && now >= it.t + G.RAR[it.r].hatch * 1000) { it.h = true; refreshBase(b.base, b.slots); } });
    }
    // 내 기지 잠금 표시
    myBase().laser.visible = now < S.lockUntil;
    updateBots(dt);
    G.Boss.update(dt, t, P);
    // 아바타
    avatar.position.set(P.x, P.y, P.z);
    avatar.rotation.y += angDiff(avatar.rotation.y, P.yaw) * Math.min(1, dt * 14);
    const mode = P.steal ? 'steal' : !P.ground ? 'jump' : P.mill >= 0 && S.mills[P.mill] ? 'mill' : P.moving ? 'run' : 'idle';
    M.poseAvatar(avatar, mode, dt, mode === 'mill' ? 40 : spd, t, P.steal ? P.steal.t / P.steal.dur : 0, !!P.carry);
    if (P.carry && P.carry.obj) { P.carry.obj.rotation.y += dt * 2; P.carry.obj.position.y = -0.2 + Math.sin(t * 6) * 0.06; }
    if (P.steal && P.steal.c.kind === 'ped' && P.steal.c.ped.obj) { const k = P.steal.t / P.steal.dur; P.steal.c.ped.obj.position.y = 1 + k * 1.5; }
    updateTrail(dt);
    // 기지 오브젝트 애니메이션
    for (const base of W.bases) base.slots.forEach(sl => {
      if (!sl.obj || !base.grp.visible) return;
      const it = sl.it, u = sl.obj.userData;
      if (it && !it.h) { const prog = Math.min(1, (now - it.t) / (G.RAR[it.r].hatch * 1000)); const sh = prog > 0.8 ? Math.sin(t * 30) * 0.08 * (prog - 0.8) * 5 : 0; u.egg.rotation.z = sh + Math.sin(t * 2 + sl.x) * 0.04; if (it.r === 7) u.mat.emissive.setHSL((t * 0.2) % 1, 1, 0.5); }
      else if (u.inner) { u.inner.position.y = Math.abs(Math.sin(t * 2.4 + sl.z)) * 0.25; u.inner.children.forEach(c => { if (c.userData.wing) c.rotation.z = c.userData.wing * (0.6 + Math.sin(t * 10) * 0.35); }); }
      if (u.tfx) u.tfx.children.forEach(r => r.rotation.z += dt * r.userData.spin);
      if (u.aura) u.aura.material.opacity = 0.5 + Math.sin(t * 3) * 0.25;
    });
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

  function findCtx() {
    if (P.steal) return null;
    if (!P.carry) {
      let best = null, bd = 3;
      if (P.z > 0) for (const p of W.peds) { if (!p.item) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = { kind: 'ped', ped: p, x: p.x, z: p.z, label: `${G.RAR[p.item.r].n} 알 훔치기` }; } }
      if (best) return best;
      for (const b of bots) {
        if (!W.inBase(b.base, P.x, P.z) || Date.now() < b.base.lockUntil) continue;
        b.base.slots.forEach((sl, k) => { const it = b.slots[k]; if (!it) return; const d = Math.hypot(sl.x - P.x, sl.z - P.z); if (d < 2.8 && d < bd) { bd = d; best = { kind: 'botslot', bot: b, it, x: sl.x, z: sl.z, label: `${itemName(it)} 훔치기` }; } });
        if (best) return best;
      }
    }
    if (P.mill >= 0 && !S.mills[P.mill]) { const m = W.mills[P.mill]; return { kind: 'mill', i: P.mill, x: m.x, z: m.z, label: `Lv.${P.mill + 1} 해금 $${G.fmt(G.MILLS[P.mill].cost)}` }; }
    for (const it of W.interact) if (Math.hypot(it.x - P.x, it.z - P.z) < it.r) return { kind: it.kind, label: it.label };
    if (W.inBase(myBase(), P.x, P.z)) return { kind: 'base', label: '기지 관리 (특성 바르기)' };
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
  G.buyTrait = i => { const c = G.TRAITS[i].cost; if (S.money < c) return false; S.money -= c; S.inv[i]++; G.sfx('buy'); return true; };
  G.buyTrail = i => { if (S.trails[i]) { S.trail = S.trail === i ? -1 : i; return true; } const c = G.TRAILS[i].cost; if (S.money < c) return false; S.money -= c; S.trails[i] = true; S.trail = i; G.sfx('buy'); return true; };
  G.applyTrait = (slot, ti) => {
    const it = S.slots[slot]; if (!it || S.inv[ti] <= 0) return '없음';
    if (it.tr.includes(ti)) return '이미 바른 특성';
    if (it.tr.length >= 3) return '특성은 최대 3개';
    S.inv[ti]--; it.tr.push(ti); refreshBase(myBase(), S.slots);
    const sl = myBase().slots[slot]; W.emit(sl.x, 1.5, sl.z, G.TRAITS[ti].c === 'rainbow' ? 'rainbow' : G.TRAITS[ti].c, 60); G.sfx('buy');
    return '';
  };
  G.sellSlot = k => { const it = S.slots[k]; if (!it) return 0; const v = G.sellOf(it); S.money += v; S.slots[k] = null; refreshBase(myBase(), S.slots); G.sfx('coin'); W.emit(15, 3, -30, '#ffd84a', 30); return v; };
  G.fuse = (ks) => new Promise(res => {
    const its = ks.map(k => S.slots[k]);
    if (its.length !== 3 || its.some(i => !i) || new Set(its.map(i => i.r)).size !== 1 || its[0].r >= 7) return res(null);
    ks.forEach(k => S.slots[k] = null); refreshBase(myBase(), S.slots);
    W.fuseBusy = true; G.sfx('fuse');
    setTimeout(() => {
      W.fuseBusy = false;
      const z = Math.max(...its.map(i => i.z)), r = its[0].r + 1;
      const tr = [...new Set(its.flatMap(i => i.tr))].slice(0, 3);
      const it = { id: G.uid(), z, r, tr, h: false, t: Date.now() };
      S.slots[ks[0]] = it; refreshBase(myBase(), S.slots);
      W.emit(-15, 4, -30, G.RAR[r].c, 80, 12); G.sfx('discover');
      res(it);
    }, 2600);
  });
  G.resetSave = () => { G.ls.del(SAVE_KEY); const id = S.id; S = defSave(); S.id = id; G.cloud.save(); location.reload(); };
  G.importCode = async code => { const d = await G.cloud.load(code.trim()); if (!d) return false; S = fix(d); saveLocal(); location.reload(); return true; };
})();
