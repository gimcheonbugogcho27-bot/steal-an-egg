// ===== 월드: 로비 · 기지 · 러닝머신 · 16개 지역 · 장애물 · 알 받침대 =====
(function () {
  const T = THREE, M = G.M, ZL = G.ZONE_LEN;
  const W = G.W = { peds: [], hazards: [], mills: [], bases: [], boxes: [], circles: [], zoneGroups: [], interact: [] };
  let rs = 12345; const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);
  const rr = (a, b) => a + (b - a) * rnd();

  W.init = (scene) => {
    W.scene = scene;
    buildSky(scene);
    buildLights(scene);
    buildLobby(scene);
    buildBases(scene);
    buildMills(scene);
    buildMachines(scene);
    for (let z = 0; z < G.ZONES.length; z++) buildZone(scene, z);
    buildEnd(scene);
    buildParticles(scene);
  };

  // ---------- 하늘 ----------
  function buildSky(scene) {
    const mat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color(G.LOBBY.st) }, bot: { value: new T.Color(G.LOBBY.sb) }, sunDir: { value: new T.Vector3(0.4, 0.6, 0.3).normalize() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; varying vec3 vP; void main(){ float h = clamp(vP.y*1.4+0.15,0.0,1.0); vec3 c = mix(bot, top, pow(h,0.8)); float s = max(dot(vP, sunDir),0.0); c += vec3(1.0,0.95,0.8)*pow(s,180.0)*1.2 + vec3(1.0,0.85,0.6)*pow(s,8.0)*0.18; gl_FragColor = vec4(c,1.0); }'
    });
    W.sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), mat);
    W.sky.renderOrder = -10;
    scene.add(W.sky);
    // 별
    const n = 1500, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u); p.set([Math.cos(a) * s * 800, Math.abs(u) * 800 + 30, Math.sin(a) * s * 800], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.stars = new T.Points(g, new T.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    scene.add(W.stars);
    // 오로라 (툰드라·마법숲)
    const auroraTex = M.canvasTex(256, 64, (g2, w, h) => { const gr = g2.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(120,255,200,0)'); gr.addColorStop(0.5, 'rgba(120,255,210,0.9)'); gr.addColorStop(1, 'rgba(160,120,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, w, h); });
    W.aurora = new T.Group();
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(new T.PlaneGeometry(500, 60, 40, 1), new T.MeshBasicMaterial({ map: auroraTex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
      m.position.set(0, 120 + i * 25, 200 + i * 40); m.rotation.x = 0.3;
      W.aurora.add(m);
    }
    scene.add(W.aurora);
  }

  function buildLights(scene) {
    W.hemi = new T.HemisphereLight(0xdff0ff, 0x4a6a3a, 0.9); scene.add(W.hemi);
    W.sun = new T.DirectionalLight(0xfff4dc, 2.6);
    W.sun.castShadow = true; { const ms = G.quality === 'high' ? 2048 : 1024; W.sun.shadow.mapSize.set(ms, ms); }
    const sc = W.sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
    W.sun.shadow.bias = -0.0006; W.sun.shadow.normalBias = 0.04;
    scene.add(W.sun); scene.add(W.sun.target);
    W.fill = new T.DirectionalLight(0x9ec8ff, 0.35); W.fill.position.set(-50, 30, -40); scene.add(W.fill);
    scene.fog = new T.Fog(G.LOBBY.fog, 60, 260);
  }

  // ---------- 로비 ----------
  function buildLobby(scene) {
    const grass = new T.Mesh(new T.PlaneGeometry(300, 140), new T.MeshStandardMaterial({ map: M.noiseTex('#79c24f', 20, [30, 14]), roughness: 0.95 }));
    grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.02, -45); grass.receiveShadow = true; scene.add(grass);
    const plaza = new T.Mesh(new T.PlaneGeometry(54, 82), new T.MeshStandardMaterial({ map: M.noiseTex('#d9d2bf', 12, [8, 12], true), roughness: 0.85 }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.01, -41); plaza.receiveShadow = true; scene.add(plaza);
    const b = new M.Batch();
    // 울타리
    for (let x = -46; x <= 46; x += 2) { b.put('box', M.mat('#f4efe4'), x, 0.6, -83, 0.25, 1.2, 0.25); }
    b.put('box', M.mat('#e9e1cf'), 0, 1.0, -83, 93, 0.18, 0.15);
    for (let z = -83; z <= -1; z += 2) for (const x of [-47, 47]) b.put('box', M.mat('#f4efe4'), x, 0.6, z, 0.25, 1.2, 0.25);
    for (const x of [-47, 47]) b.put('box', M.mat('#e9e1cf'), x, 1.0, -42, 0.15, 0.18, 83);
    // 외곽 나무
    for (let i = 0; i < 70; i++) {
      const side = i % 3, x = side === 0 ? rr(-120, 120) : (side === 1 ? rr(-120, -52) : rr(52, 120)), z = side === 0 ? rr(-115, -90) : rr(-90, 5);
      tree(b, x, z, rr(1, 1.8), ['#4f9a36', '#5fb043', '#3f8a2e'][i % 3]);
    }
    // 분수
    b.put('cyl', M.mat('#cfc8b8', { r: 0.6 }), 0, 0.4, -66, 7, 0.8, 7);
    b.put('cyl', M.mat('#5ec8ff', { r: 0.1, m: 0.2, e: '#1a6aa0', ei: 0.3 }), 0, 0.82, -66, 6.2, 0.05, 6.2);
    b.put('cyl', M.mat('#cfc8b8'), 0, 1.6, -66, 1, 2.4, 1);
    b.put('cyl', M.mat('#cfc8b8'), 0, 2.9, -66, 3, 0.3, 3);
    b.build(scene);
    W.circles.push({ x: 0, z: -66, r: 3.8 });
    W.fountainWater = new T.Mesh(M.geo.sph, M.mat('#a9e6ff', { r: 0.1, op: 0.55, e: '#5ec8ff', ei: 0.4 }));
    W.fountainWater.position.set(0, 3.6, -66); W.fountainWater.scale.set(1.2, 1.6, 1.2); scene.add(W.fountainWater);
    // 입구 아치
    const arch = new T.Group();
    for (const x of [-14.5, 14.5]) { const p = new T.Mesh(M.geo.box, M.mat('#ffcf3a', { r: 0.4 })); p.scale.set(1.6, 10, 1.6); p.position.set(x, 5, 0); p.castShadow = true; arch.add(p); }
    const sign = M.signPlane('STEAL AN EGG\n알을 훔쳐라!', 30, 5.5, '#ff5a3c', '#fff6c8', 82); sign.position.set(0, 10.5, 0); sign.rotation.y = Math.PI; arch.add(sign);
    const sign2 = sign.clone(); sign2.rotation.y = 0; sign2.position.z = 0.05; arch.add(sign2);
    scene.add(arch);
    // 랭킹 보드
    W.board = new T.Mesh(new T.PlaneGeometry(12, 9), new T.MeshBasicMaterial({ color: 0xffffff }));
    W.board.position.set(19, 6, -4); W.board.rotation.y = Math.PI; scene.add(W.board);
    const frame = new T.Mesh(M.geo.box, M.mat('#3b2a1a')); frame.scale.set(12.8, 9.8, 0.5); frame.position.set(19, 6, -3.7); frame.castShadow = true; scene.add(frame);
    for (const x of [14, 24]) { const leg = new T.Mesh(M.geo.box, M.mat('#3b2a1a')); leg.scale.set(0.6, 2, 0.6); leg.position.set(x, 1, -3.7); scene.add(leg); }
    W.boxes.push({ x0: 12.6, x1: 25.4, z0: -4.2, z1: -3.2 });
    W.drawBoard([]);
  }
  W.drawBoard = (rows) => {
    const tex = M.canvasTex(640, 480, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1f2a5a'); gr.addColorStop(1, '#0d1330'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.font = '800 46px Jua, sans-serif'; g.fillStyle = '#ffd84a'; g.textAlign = 'center'; g.fillText('실시간 랭킹 · 초당 수익', w / 2, 58);
      g.font = '700 30px Jua, sans-serif';
      if (!rows.length) { g.fillStyle = '#c8d0ff'; g.fillText('랭킹 불러오는 중…', w / 2, 240); }
      rows.slice(0, 10).forEach((r, i) => {
        const y = 110 + i * 36;
        g.textAlign = 'left'; g.fillStyle = i < 3 ? ['#ffd84a', '#e3e8f0', '#f0a060'][i] : '#ffffff';
        g.fillText(`${i + 1}. ${String(r.nickname).slice(0, 10)}`, 40, y);
        g.textAlign = 'right'; g.fillStyle = '#7dffb0'; g.fillText('$' + G.fmt(r.income) + '/s', w - 40, y);
      });
    });
    W.board.material.map = tex; W.board.material.needsUpdate = true;
  };

  // ---------- 기지 6개 ----------
  const BASE_POS = [[-36, -42], [-36, -16], [-36, -68], [36, -16], [36, -42], [36, -68]];
  function buildBases(scene) {
    BASE_POS.forEach(([bx, bz], i) => {
      const side = bx < 0 ? 1 : -1; // 열린 방향 (+x 또는 -x)
      const col = ['#3b82f6', '#ff8fab', '#ffb020', '#38bdf8', '#a78bfa', '#4ade80'][i];
      const grp = new T.Group(); scene.add(grp);
      const floor = new T.Mesh(M.geo.box, new T.MeshStandardMaterial({ map: M.noiseTex(M.shade(col, 0.55), 8, [3, 4], true), roughness: 0.7 }));
      floor.scale.set(18, 0.3, 22); floor.position.set(bx, 0.15, bz); floor.receiveShadow = true; grp.add(floor);
      const wm = M.mat(M.shade(col, -0.1), { r: 0.6 }), tm = M.mat(M.shade(col, 0.4));
      const wall = (x, z, w, d) => { const m = new T.Mesh(M.geo.box, wm); m.scale.set(w, 3.2, d); m.position.set(x, 1.6, z); m.castShadow = m.receiveShadow = true; grp.add(m); const t2 = new T.Mesh(M.geo.box, tm); t2.scale.set(w + 0.2, 0.3, d + 0.2); t2.position.set(x, 3.3, z); grp.add(t2); W.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); };
      wall(bx - side * 9, bz, 0.6, 22.6); wall(bx, bz - 11, 18, 0.6); wall(bx, bz + 11, 18, 0.6);
      // 입구 기둥 + 레이저
      for (const zz of [-11, 11]) { const p = new T.Mesh(M.geo.box, tm); p.scale.set(1, 4.4, 1); p.position.set(bx + side * 9, 2.2, bz + zz); p.castShadow = true; grp.add(p); }
      const laser = new T.Group();
      for (let k = 0; k < 6; k++) { const l = new T.Mesh(M.geo.box, M.glowMat('#ff2a4a', 0.85)); l.scale.set(0.12, 0.12, 21.6); l.position.set(bx + side * 9, 0.5 + k * 0.6, bz); laser.add(l); }
      const lw = new T.Mesh(new T.PlaneGeometry(21.6, 3.8), M.glowMat('#ff2a4a', 0.16)); lw.rotation.y = Math.PI / 2; lw.position.set(bx + side * 9, 1.9, bz); laser.add(lw);
      laser.visible = false; grp.add(laser);
      // 슬롯
      const slots = [];
      for (let k = 0; k < G.SLOTS; k++) {
        const sx = bx + side * (k < 5 ? -5 : -0.6), sz = bz - 8 + (k % 5) * 4;
        const pad = new T.Mesh(M.geo.cyl, M.mat('#ffffff', { r: 0.3, e: col, ei: 0.25 })); pad.scale.set(2.6, 0.2, 2.6); pad.position.set(sx, 0.38, sz); pad.receiveShadow = true; grp.add(pad);
        const ring = new T.Mesh(M.geo.ring, M.glowMat(col, 0.7)); ring.rotation.x = -Math.PI / 2; ring.scale.setScalar(3.2); ring.position.set(sx, 0.5, sz); grp.add(ring);
        slots.push({ x: sx, z: sz, obj: null, label: null });
      }
      const sign = M.signPlane('빈 기지', 10, 2.2, col, '#ffffff', 120);
      sign.position.set(bx - side * 8.6, 5.2, bz); sign.rotation.y = side * Math.PI / 2; grp.add(sign);
      const ibox = new T.Mesh(M.geo.box, wm); ibox.scale.set(0.4, 2.6, 10.6); ibox.position.set(bx - side * 8.85, 5.2, bz); grp.add(ibox);
      const incLabel = M.label([{ t: '$0/s', c: '#7dffb0' }], { s: 1.6 }); incLabel.position.set(bx - side * 6.5, 7.8, bz); grp.add(incLabel);
      W.bases.push({ i, x: bx, z: bz, side, col, slots, laser, incLabel, grp, sign, owner: '' });
    });
  }
  W.setBaseOwner = (b, name, mine) => {
    const txt = !name ? '빈 기지' : mine ? '내 기지 · ' + name : name + '의 기지';
    if (b.owner === txt) return; b.owner = txt;
    b.grp.remove(b.sign); b.sign.material.map.dispose();
    b.sign = M.signPlane(txt, 10, 2.2, b.col, mine ? '#fff36a' : '#ffffff', txt.length > 9 ? 80 : 110);
    b.sign.position.set(b.x - b.side * 8.6, 5.2, b.z); b.sign.rotation.y = b.side * Math.PI / 2; b.grp.add(b.sign);
    if (!mine && !name) W.setBaseIncome(b, 0);
  };
  W.inBase = (b, x, z, m = 0) => Math.abs(x - b.x) < 9 - m && Math.abs(z - b.z) < 11 - m;
  W.setBaseIncome = (b, v) => {
    if (b.incV === v) return; b.incV = v;
    b.grp.remove(b.incLabel); if (b.incLabel.material.map) b.incLabel.material.map.dispose(); b.incLabel.material.dispose();
    b.incLabel = M.label([{ t: '$' + G.fmt(v) + '/s', c: '#7dffb0' }], { s: 1.6 });
    b.incLabel.position.set(b.x - b.side * 6.5, 7.8, b.z); b.grp.add(b.incLabel);
  };

  // ---------- 러닝머신 13개 ----------
  function buildMills(scene) {
    W.beltTex = M.canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#23262e'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3f4a'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 12); }, [1, 3]);
    const beltMat = new T.MeshStandardMaterial({ map: W.beltTex, roughness: 0.9 });
    const sign = M.signPlane('러닝머신 · 올라가면 속도 UP', 26, 2.6, '#1d2f5e', '#ffe680', 90);
    sign.position.set(0, 6.4, -80.5); scene.add(sign);
    G.MILLS.forEach((m, i) => {
      const x = -21.6 + i * 3.6, z = -75.5, col = G.MILL_COLORS[i];
      const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
      const base = new T.Mesh(M.geo.box, M.mat('#3a3f4a', { r: 0.5, m: 0.4 })); base.scale.set(3, 0.4, 6.4); base.position.y = 0.2; base.castShadow = base.receiveShadow = true; g.add(base);
      const belt = new T.Mesh(new T.PlaneGeometry(2.3, 6), beltMat); belt.rotation.x = -Math.PI / 2; belt.position.y = 0.42; belt.receiveShadow = true; g.add(belt);
      for (const sx of [-1.35, 1.35]) { const rail = new T.Mesh(M.geo.box, M.mat(col, { r: 0.3, m: 0.5, e: col, ei: 0.3 })); rail.scale.set(0.2, 1.4, 4); rail.position.set(sx, 1.1, -1); rail.castShadow = true; g.add(rail); }
      const con = new T.Mesh(M.geo.box, M.mat('#20242c', { r: 0.4 })); con.scale.set(2.8, 1.4, 0.4); con.position.set(0, 2.2, -3.1); con.rotation.x = -0.3; g.add(con);
      const scr = new T.Mesh(M.geo.box, M.glowMat(col, 0.9)); scr.scale.set(2.2, 0.8, 0.05); scr.position.set(0, 2.25, -2.88); scr.rotation.x = -0.3; g.add(scr);
      for (const sx of [-1.35, 1.35]) { const post = new T.Mesh(M.geo.box, M.mat('#20242c')); post.scale.set(0.2, 2.2, 0.2); post.position.set(sx, 1.1, -3.1); g.add(post); }
      const lock = new T.Group();
      const glass = new T.Mesh(M.geo.box, M.mat('#9fd8ff', { op: 0.25, r: 0.1 })); glass.scale.set(3, 3, 6.4); glass.position.y = 1.9; lock.add(glass);
      g.add(lock);
      const mill = { i, x, z, g, lock, label: null };
      W.mills.push(mill);
      W.setMillLabel(mill, false);
    });
  }
  W.setMillLabel = (m, owned) => {
    if (m.label) m.g.remove(m.label);
    const lines = [{ t: 'Lv.' + (m.i + 1), c: G.MILL_COLORS[m.i] }, { t: '+' + G.fmt(G.MILLS[m.i].g) + ' 속도/초', c: '#ffffff' }];
    if (!owned) lines.push({ t: '$' + G.fmt(G.MILLS[m.i].cost), c: '#ffd84a' });
    m.label = M.label(lines, { s: 0.9, fs: 40 }); m.label.position.set(0, owned ? 4.2 : 4.6, -2.6); m.g.add(m.label);
    m.lock.visible = !owned;
  };

  // ---------- 퓨즈머신 · 판매소 ----------
  function buildMachines(scene) {
    // 퓨즈 머신
    const f = new T.Group(); f.position.set(-15, 0, -30); scene.add(f);
    const add = (geo, mat, x, y, z, sx, sy, sz) => { const m = new T.Mesh(M.geo[geo], mat); m.position.set(x, y, z); m.scale.set(sx, sy ?? sx, sz ?? sx); m.castShadow = true; f.add(m); return m; };
    add('cyl', M.mat('#3b3f5a', { r: 0.4, m: 0.6 }), 0, 0.6, 0, 5.2, 1.2, 5.2);
    add('cyl', M.mat('#8a5cff', { r: 0.3, m: 0.5, e: '#6a3cff', ei: 0.5 }), 0, 1.3, 0, 4.4, 0.25, 4.4);
    W.fuseCore = add('ico', M.mat('#ffffff', { e: '#c084fc', ei: 1.5 }), 0, 3.4, 0, 1.2);
    add('sph', M.mat('#bfe4ff', { op: 0.22, r: 0.05 }), 0, 3.4, 0, 4.4, 4.4, 4.4);
    W.fuseRings = [];
    for (let k = 0; k < 3; k++) { const r = add('torus', M.glowMat(['#c084fc', '#38bdf8', '#f472b6'][k], 0.9), 0, 3.4, 0, 3 + k * 0.5); r.rotation.x = k; W.fuseRings.push(r); }
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; add('cyl', M.mat('#2a2d40', { m: 0.6 }), Math.cos(a) * 2.6, 2.6, Math.sin(a) * 2.6, 0.4, 4, 0.4); }
    const fs = M.label([{ t: '퓨즈 머신', c: '#e6d0ff' }, { t: '같은 등급 3개 → 상위 등급!', c: '#ffffff' }], { s: 1.1, fs: 40 }); fs.position.set(0, 7.2, 0); f.add(fs);
    W.circles.push({ x: -15, z: -30, r: 2.9 });
    W.interact.push({ x: -15, z: -30, r: 6, kind: 'fuse', label: '퓨즈 머신 열기' });
    // 판매소
    const s = new T.Group(); s.position.set(15, 0, -30); scene.add(s);
    const addS = (geo, mat, x, y, z, sx, sy, sz) => { const m = new T.Mesh(M.geo[geo], mat); m.position.set(x, y, z); m.scale.set(sx, sy ?? sx, sz ?? sx); m.castShadow = true; s.add(m); return m; };
    addS('box', M.mat('#8b5a2b'), 0, 0.9, 0, 6, 1.8, 2.4);
    addS('box', M.mat('#ffd84a', { r: 0.3, m: 0.5 }), 0, 1.85, 0, 6.2, 0.15, 2.6);
    for (const x of [-2.8, 2.8]) addS('box', M.mat('#6b4320'), x, 2.8, -0.9, 0.3, 3.6, 0.3);
    for (let k = 0; k < 6; k++) addS('box', M.mat(k % 2 ? '#ff5a5a' : '#ffffff'), -2.75 + k * 1.1, 4.7, 0, 1.1, 0.25, 3.4).rotation.x = 0.25;
    for (let k = 0; k < 9; k++) addS('cyl', M.mat('#ffd84a', { r: 0.25, m: 0.9, e: '#aa7700', ei: 0.3 }), -1.5 + (k % 3) * 0.6, 2.05 + Math.floor(k / 3) * 0.13, (k % 2) * 0.3, 0.5, 0.12, 0.5);
    const sl = M.label([{ t: '판매소', c: '#ffd84a' }, { t: '알·펫을 돈으로!', c: '#ffffff' }], { s: 1.1, fs: 40 }); sl.position.set(0, 6.8, 0); s.add(sl);
    W.boxes.push({ x0: 12, x1: 18, z0: -31.2, z1: -28.8 });
    W.interact.push({ x: 15, z: -32.5, r: 4.5, kind: 'sell', label: '판매하기' });
  }

  // ---------- 지역 ----------
  function tree(b, x, z, s, leaf) {
    b.put('cyl', M.mat('#7a5232'), x, 1.4 * s, z, 0.5 * s, 2.8 * s, 0.5 * s);
    b.put('sphLo', M.mat(leaf, { flat: true }), x, 3.6 * s, z, 3 * s, 2.6 * s, 3 * s, 0, rnd() * 6, 0);
    b.put('sphLo', M.mat(M.shade(leaf, 0.12), { flat: true }), x + 0.8 * s, 4.4 * s, z + 0.3 * s, 2 * s, 1.8 * s, 2 * s);
  }
  function pine(b, x, z, s, c, snow) {
    b.put('cyl', M.mat('#5b3a22'), x, 0.8 * s, z, 0.45 * s, 1.6 * s, 0.45 * s);
    for (let k = 0; k < 3; k++) {
      b.put('cone', M.mat(c, { flat: true }), x, (2.2 + k * 1.3) * s, z, (3.2 - k * 0.8) * s, 2.2 * s, (3.2 - k * 0.8) * s, 0, rnd(), 0);
      if (snow) b.put('cone', M.mat('#ffffff', { flat: true }), x, (2.75 + k * 1.3) * s, z, (2.1 - k * 0.55) * s, 1.1 * s, (2.1 - k * 0.55) * s);
    }
  }
  function rock(b, x, z, s, c) { b.put('dode', M.mat(c, { flat: true, r: 0.9 }), x, 0.4 * s, z, 1.6 * s, 1.1 * s, 1.4 * s, rnd(), rnd() * 6, 0); }

  const PROPS = {
    forest(b, x, z) { const k = rnd(); if (k < 0.55) tree(b, x, z, rr(0.9, 1.6), ['#3f8f2f', '#4fa83a', '#2f7a28'][(rnd() * 3) | 0]); else if (k < 0.75) b.put('sphLo', M.mat('#3f9a35', { flat: true }), x, 0.6, z, rr(1.5, 2.5), 1.2, rr(1.5, 2.5)); else if (k < 0.88) rock(b, x, z, rr(0.6, 1.4), '#8a8f94'); else { b.put('cyl', M.mat('#f4f0e6'), x, 0.4, z, 0.25, 0.8, 0.25); b.put('sph', M.mat('#e8443a'), x, 0.9, z, 1.1, 0.6, 1.1); } },
    pond(b, x, z) { const k = rnd(); if (k < 0.35) { b.put('cyl', M.mat('#3b8f3a'), x, 0.05, z, rr(1, 2), 0.06, rr(1, 2)); if (rnd() < 0.5) b.put('sph', M.mat('#ffb0d0', { e: '#ff80b0', ei: 0.2 }), x, 0.3, z, 0.5); } else if (k < 0.6) { for (let i = 0; i < 4; i++) b.put('cyl', M.mat('#6a8f3a'), x + rr(-0.6, 0.6), 1.2, z + rr(-0.6, 0.6), 0.12, rr(1.6, 2.8), 0.12); b.put('cyl', M.mat('#7a4a2a'), x, 2.5, z, 0.22, 0.6, 0.22); } else if (k < 0.85) tree(b, x, z, rr(1.1, 1.6), '#5fae58'); else rock(b, x, z, rr(0.6, 1.2), '#9aa3a8'); },
    desert(b, x, z) { const k = rnd(); if (k < 0.4) { const h = rr(2.5, 4.5); b.put('cyl', M.mat('#3f9a4a'), x, h / 2, z, 0.8, h, 0.8); b.put('sph', M.mat('#3f9a4a'), x, h, z, 0.8); b.put('cyl', M.mat('#3f9a4a'), x + 0.8, h * 0.55, z, 0.5, 1.6, 0.5); b.put('cyl', M.mat('#3f9a4a'), x - 0.75, h * 0.45, z, 0.45, 1.2, 0.45); } else if (k < 0.75) b.put('sphLo', M.mat('#e8c27a', { flat: true }), x, -0.6, z, rr(6, 12), rr(2, 4), rr(6, 12)); else if (k < 0.88) rock(b, x, z, rr(0.8, 2), '#c0703a'); else b.put('cone4', M.mat('#e3c07a', { flat: true }), x * 1.6, 6, z, 16, 12, 16, 0, Math.PI / 4, 0); },
    jungle(b, x, z) { const k = rnd(); if (k < 0.5) { const h = rr(5, 8); for (let i = 0; i < 6; i++) b.put('cyl', M.mat('#8a6a3a'), x + Math.sin(i * 0.3) * 0.5, i * h / 6 + h / 12, z, 0.55 - i * 0.04, h / 6 + 0.05, 0.55 - i * 0.04); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; b.put('box', M.mat('#2f9a3a', { flat: true }), x + Math.cos(a) * 1.6, h + 0.2, z + Math.sin(a) * 1.6, 3.4, 0.12, 0.9, 0, -a, -0.35); } } else if (k < 0.8) b.put('sphLo', M.mat('#1f6a2a', { flat: true }), x, 1, z, rr(2.5, 4), rr(1.8, 3), rr(2.5, 4)); else { b.put('box', M.mat('#3faa4a', { ds: true }), x, 1.2, z, 0.1, 2.4, 1.8, 0, rnd() * 6, 0.3); b.put('sph', M.mat('#ff4a8a', { e: '#ff2a6a', ei: 0.3 }), x, 2.4, z, 0.6); } },
    snow(b, x, z) { const k = rnd(); if (k < 0.55) pine(b, x, z, rr(0.9, 1.5), '#2f6a4a', true); else if (k < 0.7) { b.put('sph', M.mat('#ffffff'), x, 0.9, z, 1.8); b.put('sph', M.mat('#ffffff'), x, 2.2, z, 1.2); b.put('cone', M.mat('#ff8a2a'), x, 2.2, z + 0.65, 0.18, 0.5, 0.18, Math.PI / 2, 0, 0); } else if (k < 0.88) b.put('ico', M.mat('#bfe8ff', { r: 0.1, m: 0.2, op: 0.85 }), x, 1, z, rr(1.5, 3), rr(2, 4), rr(1.5, 3), 0, rnd() * 6, 0); else b.put('sphLo', M.mat('#ffffff', { flat: true }), x, -0.3, z, rr(4, 8), 1.6, rr(4, 8)); },
    volcano(b, x, z) { const k = rnd(); if (k < 0.4) rock(b, x, z, rr(1, 2.4), '#2a1c1a'); else if (k < 0.6) b.put('cyl', M.mat('#ff5a1a', { e: '#ff4a00', ei: 1.4, r: 0.4 }), x, 0.04, z, rr(2, 5), 0.06, rr(2, 5)); else if (k < 0.8) b.put('cone', M.mat('#3a2420', { flat: true }), x, 1.5, z, 1.4, rr(2.5, 5), 1.4); else { const s = rr(8, 14); b.put('cone', M.mat('#3a2622', { flat: true }), x * 1.5, s * 0.6, z, s * 1.6, s * 1.2, s * 1.6); b.put('cyl', M.mat('#ff6a1a', { e: '#ff5000', ei: 2 }), x * 1.5, s * 1.2, z, s * 0.4, 0.4, s * 0.4); } },
    deepsea(b, x, z) { const k = rnd(); const cc = ['#ff6a8a', '#ffb04a', '#c06aff', '#4affd0'][(rnd() * 4) | 0]; if (k < 0.35) { for (let i = 0; i < 5; i++) b.put('cyl', M.mat(cc, { e: cc, ei: 0.4 }), x + rr(-0.8, 0.8), 0.9, z + rr(-0.8, 0.8), 0.25, rr(1.2, 2.6), 0.25, rr(-0.4, 0.4), 0, rr(-0.4, 0.4)); } else if (k < 0.65) { const h = rr(5, 10); b.put('cyl', M.mat('#2f8a5a'), x, h / 2, z, 0.25, h, 0.25, rr(-0.1, 0.1), 0, rr(-0.1, 0.1)); b.put('box', M.mat('#3faa6a', { ds: true }), x + 0.4, h * 0.6, z, 0.05, h * 0.5, 0.6); } else if (k < 0.85) rock(b, x, z, rr(1, 2), '#2a4a6a'); else b.put('sph', M.mat('#aaf6ff', { e: '#55e0ff', ei: 1.5 }), x, rr(2, 6), z, 0.5); },
    prehistoric(b, x, z) { const k = rnd(); if (k < 0.45) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.put('cone', M.mat('#4a8a2a', { flat: true }), x + Math.cos(a) * 1.2, 1.5, z + Math.sin(a) * 1.2, 0.8, 3.5, 0.3, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); } } else if (k < 0.65) { b.put('cyl', M.mat('#f2ead6'), x, 0.3, z, 0.4, 4, 0.4, 0, 0, Math.PI / 2); b.put('sph', M.mat('#f2ead6'), x + 2, 0.4, z, 0.9); b.put('sph', M.mat('#f2ead6'), x - 2, 0.4, z, 0.9); } else if (k < 0.85) rock(b, x, z, rr(1.5, 3), '#8a7a5a'); else tree(b, x, z, rr(1.6, 2.2), '#5a8a2a'); },
    thunder(b, x, z) { const k = rnd(); if (k < 0.4) b.put('cone4', M.mat('#2a2e3a', { flat: true }), x, 2, z, rr(1.5, 3), rr(4, 8), rr(1.5, 3), 0, rnd(), rr(-0.2, 0.2)); else if (k < 0.7) b.put('oct', M.mat('#fff36a', { e: '#ffd000', ei: 1.4, r: 0.2 }), x, 1.4, z, 0.9, 2.6, 0.9, 0, rnd(), rr(-0.3, 0.3)); else if (k < 0.85) { b.put('cyl', M.mat('#8a93a8', { m: 0.8, r: 0.3 }), x, 3, z, 0.25, 6, 0.25); b.put('sph', M.mat('#bfe0ff', { e: '#7ab0ff', ei: 1.4 }), x, 6.2, z, 0.7); } else rock(b, x, z, rr(1, 2), '#3a3e4a'); },
    cosmic(b, x, z) { const k = rnd(); const cc = ['#ff6ad5', '#6ad5ff', '#ffd56a', '#a06aff', '#6affb0'][(rnd() * 5) | 0]; if (k < 0.3) { const s = rr(2, 6); const y = rr(6, 16); b.put('sph', M.mat(cc, { e: cc, ei: 0.35, r: 0.5 }), x, y, z, s); if (rnd() < 0.5) b.put('torus', M.mat('#ffffff', { e: cc, ei: 0.6 }), x, y, z, s * 1.6, s * 1.6, s * 4, 1.2, 0, 0.3); } else if (k < 0.65) b.put('oct', M.mat(cc, { e: cc, ei: 1.1, r: 0.15 }), x, 1.6, z, 0.8, rr(2, 4), 0.8, 0, rnd(), rr(-0.3, 0.3)); else rock(b, x, z, rr(1, 2.2), '#3a2a5a'); },
    sakura(b, x, z) { const k = rnd(); if (k < 0.6) { const s = rr(1, 1.6); b.put('cyl', M.mat('#5a3a3a'), x, 1.6 * s, z, 0.5 * s, 3.2 * s, 0.5 * s); for (let i = 0; i < 4; i++) b.put('sphLo', M.mat(['#ffb7d0', '#ffc8dc', '#ff9fc0'][i % 3], { flat: true }), x + rr(-1.2, 1.2) * s, (3.8 + rr(0, 1.4)) * s, z + rr(-1.2, 1.2) * s, rr(1.8, 2.6) * s); } else if (k < 0.75) { b.put('box', M.mat('#e63a2a'), x - 1.6, 2.5, z, 0.5, 5, 0.5); b.put('box', M.mat('#e63a2a'), x + 1.6, 2.5, z, 0.5, 5, 0.5); b.put('box', M.mat('#2a2a2a'), x, 5.2, z, 5, 0.5, 0.7); b.put('box', M.mat('#e63a2a'), x, 4.3, z, 4.2, 0.35, 0.5); } else { b.put('box', M.mat('#7a7a7a'), x, 0.7, z, 0.6, 1.4, 0.6); b.put('box', M.mat('#fff0c0', { e: '#ffb050', ei: 1 }), x, 1.7, z, 0.9, 0.8, 0.9); b.put('cone4', M.mat('#5a5a5a'), x, 2.4, z, 1.4, 0.6, 1.4, 0, Math.PI / 4, 0); } },
    temple(b, x, z) { const k = rnd(); if (k < 0.45) { const h = rr(6, 10); b.put('cyl', M.mat('#e8dcb8'), x, h / 2, z, 1.2, h, 1.2); b.put('box', M.mat('#d6c69a'), x, h + 0.3, z, 2, 0.6, 2); b.put('box', M.mat('#d6c69a'), x, 0.3, z, 2, 0.6, 2); } else if (k < 0.7) { b.put('box', M.mat('#c9b688'), x, 1, z, 2, 2, 2); b.put('box', M.mat('#c9b688'), x, 3, z, 1.4, 2, 1.4); b.put('box', M.mat('#ffd84a', { m: 0.8, r: 0.3, e: '#aa7700', ei: 0.3 }), x, 4.6, z, 1, 1.2, 1); } else if (k < 0.85) b.put('cone4', M.mat('#ffd84a', { m: 0.7, r: 0.3 }), x, 3, z, 1.2, 6, 1.2, 0, Math.PI / 4, 0); else rock(b, x, z, rr(1, 2), '#b8a070'); },
    angeldevil(b, x, z) { if (x < 0) { const k = rnd(); if (k < 0.5) for (let i = 0; i < 4; i++) b.put('sph', M.mat('#ffffff', { e: '#ffffff', ei: 0.2 }), x + rr(-1.5, 1.5), rr(0.6, 2) + (rnd() < 0.3 ? 8 : 0), z + rr(-1.5, 1.5), rr(1.6, 2.8)); else { b.put('cyl', M.mat('#fff8e0'), x, 3, z, 0.9, 6, 0.9); b.put('torus', M.mat('#ffe680', { e: '#ffcc00', ei: 1.2 }), x, 7, z, 1.6, 1.6, 2, Math.PI / 2, 0, 0); } } else { const k = rnd(); if (k < 0.5) b.put('cone', M.mat('#3a0a12', { flat: true }), x, 2, z, rr(1, 2), rr(3, 6), rr(1, 2), rr(-0.2, 0.2), 0, rr(-0.2, 0.2)); else if (k < 0.75) b.put('cyl', M.mat('#ff2a1a', { e: '#ff2000', ei: 1.5 }), x, 0.04, z, rr(2, 4), 0.06, rr(2, 4)); else rock(b, x, z, rr(1, 2), '#5a1a1a'); } },
    magic(b, x, z) { const k = rnd(); const cc = ['#6ff0ff', '#c084fc', '#ff7ad9', '#7aff9a'][(rnd() * 4) | 0]; if (k < 0.45) { const s = rr(1, 2.4); b.put('cyl', M.mat('#efe6d6'), x, s, z, 0.5 * s, 2 * s, 0.5 * s); b.put('sph', M.mat(cc, { e: cc, ei: 0.9 }), x, 2 * s, z, 2.4 * s, 1.2 * s, 2.4 * s); } else if (k < 0.7) { b.put('cyl', M.mat('#3a2a5a'), x, 2.5, z, 0.6, 5, 0.6, 0, 0, 0.15); b.put('sphLo', M.mat('#4a2a7a', { flat: true, e: '#6a3aff', ei: 0.2 }), x + 0.5, 5.6, z, 3.4); } else b.put('oct', M.mat(cc, { e: cc, ei: 1.2 }), x, 1.4, z, 0.8, 2.6, 0.8, 0, rnd(), 0.2); },
    alien(b, x, z) { const k = rnd(); const cc = ['#7dff8a', '#c06aff', '#ff6ad5'][(rnd() * 3) | 0]; if (k < 0.35) { for (let i = 0; i < 4; i++) b.put('cone', M.mat(i % 2 ? cc : '#4a2a6a', { e: cc, ei: i % 2 ? 0.6 : 0, flat: true }), x, 1 + i * 1.6, z, 2 - i * 0.4, 1.8, 2 - i * 0.4); } else if (k < 0.55) { b.put('torus', M.mat('#4a2a5a'), x, 0.05, z, rr(3, 5), rr(3, 5), 6, Math.PI / 2, 0, 0); } else if (k < 0.7) { const y = rr(8, 14); b.put('sph', M.mat('#c0c8d8', { m: 0.8, r: 0.2 }), x, y, z, 5, 1, 5); b.put('sph', M.mat('#7dffea', { op: 0.6, e: '#4affd0', ei: 0.6 }), x, y + 0.6, z, 2); } else { for (let i = 0; i < 3; i++) b.put('cyl', M.mat(cc, { e: cc, ei: 0.4 }), x + rr(-0.6, 0.6), 1.5, z + rr(-0.6, 0.6), 0.3, 3, 0.3, rr(-0.5, 0.5), 0, rr(-0.5, 0.5)); b.put('sph', M.mat('#fff36a', { e: '#ffff00', ei: 1 }), x, 3.2, z, 0.6); } },
    tundra(b, x, z) { const k = rnd(); if (k < 0.35) b.put('ico', M.mat('#dff6ff', { r: 0.15, m: 0.1, flat: true }), x, 1, z, rr(3, 7), rr(3, 8), rr(3, 7), 0, rnd() * 6, 0); else if (k < 0.6) rock(b, x, z, rr(0.8, 1.8), '#6a7a84'); else if (k < 0.8) { for (let i = 0; i < 5; i++) b.put('cone', M.mat('#a89a6a'), x + rr(-0.6, 0.6), 0.3, z + rr(-0.6, 0.6), 0.12, 0.7, 0.12); } else pine(b, x, z, rr(0.7, 1), '#3a5a4a', true); }
  };

  function buildZone(scene, zi) {
    const Z = G.ZONES[zi], z0 = zi * ZL, z1 = z0 + ZL;
    const grp = new T.Group(); scene.add(grp); W.zoneGroups.push(grp);
    const gTex = M.noiseTex(Z.g, 22, [12, 4]);
    if (Z.prop === 'angeldevil') {
      const gl = new T.Mesh(new T.PlaneGeometry(150, ZL), new T.MeshStandardMaterial({ map: gTex, roughness: 0.9 })); gl.rotation.x = -Math.PI / 2; gl.position.set(-75, -0.02, z0 + ZL / 2); gl.receiveShadow = true; grp.add(gl);
      const gr = new T.Mesh(new T.PlaneGeometry(150, ZL), new T.MeshStandardMaterial({ map: M.noiseTex('#4a1418', 22, [12, 4]), roughness: 0.9 })); gr.rotation.x = -Math.PI / 2; gr.position.set(75, -0.02, z0 + ZL / 2); gr.receiveShadow = true; grp.add(gr);
    } else {
      const g = new T.Mesh(new T.PlaneGeometry(300, ZL), new T.MeshStandardMaterial({ map: gTex, roughness: 0.92 }));
      g.rotation.x = -Math.PI / 2; g.position.set(0, -0.02, z0 + ZL / 2); g.receiveShadow = true; grp.add(g);
    }
    const water = ['pond', 'deepsea'].includes(Z.prop);
    const road = new T.Mesh(new T.PlaneGeometry(28, ZL), new T.MeshStandardMaterial({ map: M.noiseTex(Z.rd, 14, [3, 5], true), roughness: 0.85 }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, z0 + ZL / 2); road.receiveShadow = true; grp.add(road);
    if (Z.prop === 'pond') for (const sx of [-1, 1]) { const w = new T.Mesh(new T.PlaneGeometry(26, ZL - 6), new T.MeshStandardMaterial({ color: '#3aa8d8', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.85 })); w.rotation.x = -Math.PI / 2; w.position.set(sx * 30, 0.03, z0 + ZL / 2); grp.add(w); W.waterMeshes = (W.waterMeshes || []).concat(w); }
    if (Z.prop === 'volcano') for (const sx of [-1, 1]) { const l = new T.Mesh(new T.PlaneGeometry(4, ZL), M.mat('#ff5a10', { e: '#ff4000', ei: 1.6 })); l.rotation.x = -Math.PI / 2; l.position.set(sx * 16.5, 0.03, z0 + ZL / 2); grp.add(l); }
    const b = new M.Batch();
    // 길 가장자리 경계석
    const edgeC = M.shade(Z.rd, -0.3);
    for (let z = z0 + 1; z < z1; z += 2.2) for (const sx of [-14.4, 14.4]) b.put('box', M.mat(edgeC, { flat: true }), sx, 0.35, z, 0.8, 0.7, 2);
    // 소품
    const n = water ? 34 : 46;
    for (let i = 0; i < n; i++) {
      const sx = rnd() < 0.5 ? -1 : 1;
      const x = sx * (19 + Math.pow(rnd(), 1.3) * 60), z = rr(z0 + 1, z1 - 1);
      if (water && Math.abs(Math.abs(x) - 30) < 12 && Z.prop === 'pond') { if (rnd() < 0.5) PROPS.pond(b, x, z); continue; }
      PROPS[Z.prop](b, x, z);
    }
    // 아치 게이트
    const gc = M.mat(Z.ac, { r: 0.35, m: 0.3, e: Z.ac, ei: 0.15 });
    b.put('box', gc, -15.5, 4.5, z0 + 0.5, 1.4, 9, 1.4); b.put('box', gc, 15.5, 4.5, z0 + 0.5, 1.4, 9, 1.4);
    b.put('box', M.mat(M.shade(Z.ac, -0.35)), 0, 9.2, z0 + 0.5, 33, 1.2, 1.6);
    b.build(grp);
    const sign = M.signPlane(`${zi + 1}. ${Z.n}\n권장 속도 ${G.fmt(G.recSpeed(zi))}`, 14, 4.2, M.shade(Z.ac, -0.3), '#ffffff', 96);
    sign.position.set(0, 11.8, z0 + 0.4); sign.rotation.y = Math.PI; grp.add(sign);
    const sign2 = sign.clone(); sign2.rotation.y = 0; sign2.position.z = z0 + 0.6; grp.add(sign2);
    // 장애물
    {
      if (zi >= 4) {
        const nr = Math.min(Math.floor((zi - 2) / 3), 3);
        for (let k = 0; k < nr; k++) {
          const hz = z0 + 6 + rnd() * (ZL - 12);
          const ball = new T.Mesh(M.geo.dode, M.mat(M.shade(Z.g, -0.3), { flat: true, r: 0.9 })); ball.scale.setScalar(3.2); ball.position.set(0, 1.6, hz); ball.castShadow = true; grp.add(ball);
          W.hazards.push({ type: 'ball', x: 0, z: hz, t: rnd() * 10, sp: 0.6 + zi * 0.05, mesh: ball, zone: zi });
        }
      }
    }
    // 알 받침대
    for (let k = 0; k < 5; k++) {
      const px = rr(-10, 10), pz = z0 + 5 + k * (ZL - 10) / 4 + rr(-1.5, 1.5);
      const pg = new T.Group(); pg.position.set(px, 0, pz); grp.add(pg);
      const st = new T.Mesh(M.geo.cyl6, M.mat(M.shade(Z.ac, -0.25), { flat: true, r: 0.6 })); st.scale.set(2.2, 0.8, 2.2); st.position.y = 0.4; st.castShadow = st.receiveShadow = true; pg.add(st);
      const top = new T.Mesh(M.geo.cyl6, M.mat(M.shade(Z.ac, 0.2), { flat: true })); top.scale.set(2.5, 0.2, 2.5); top.position.y = 0.85; pg.add(top);
      const ped = { idx: W.peds.length, x: px, z: pz, zone: zi, grp: pg, item: null, obj: null, beam: null, label: null, wait: 0 };
      W.peds.push(ped);
      W.spawnPedEgg(ped);
    }
  }
  W.spawnPedEgg = (ped, force, forceSz) => {
    W.clearPed(ped);
    const r = force ?? G.rollRarity(ped.zone);
    ped.special = force !== undefined && force >= 5;
    const sz = forceSz ?? G.rollSize();
    ped.item = { z: ped.zone, r, sz };
    ped.obj = M.makeEgg(ped.zone, r, { nest: true }); ped.obj.position.y = 0.95; ped.obj.scale.setScalar(sz * (ped.special ? 1.35 : 1)); ped.grp.add(ped.obj);
    const R = G.RAR[r];
    ped.label = M.label([{ t: ped.special ? G.eggName(ped.zone, r) : R.n, c: R.c }, { t: '$' + G.fmt(G.incomeOf({ z: ped.zone, r, h: true, sz })) + '/s', c: '#ffffff' }, { t: G.sizeText(sz), c: sz >= 1.8 ? '#ffd84a' : '#c8d4ff' }], { s: 0.75, fs: 40 });
    ped.label.position.y = 3.6 + sz * 1.0; ped.grp.add(ped.label);
    if (r >= 3) {
      ped.beam = new T.Mesh(new T.CylinderGeometry(ped.special ? 1.4 : 0.9, ped.special ? 2.2 : 1.3, ped.special ? 160 : 60, 16, 1, true), M.glowMat(R.c, ped.special ? 0.3 : 0.18));
      ped.beam.position.y = 30; ped.grp.add(ped.beam);
    }
  };
  W.clearPed = (ped) => {
    ['obj', 'label', 'beam'].forEach(k => { if (ped[k]) { ped.grp.remove(ped[k]); ped[k] = null; } });
    ped.item = null; ped.special = false;
  };

  function buildEnd(scene) {
    const zEnd = G.ZONES.length * ZL;
    const wall = new T.Mesh(M.geo.box, M.mat('#ffffff', { e: '#ffe680', ei: 0.6 })); wall.scale.set(30, 12, 1); wall.position.set(0, 6, zEnd + 0.5); scene.add(wall);
    const s = M.signPlane('끝! 최강의 알 도둑', 24, 4, '#7a3cff', '#fff6c8', 100); s.position.set(0, 7, zEnd - 0.1); s.rotation.y = Math.PI; scene.add(s);
    W.zEnd = zEnd;
  }

  // ---------- 입자 ----------
  function buildParticles(scene) {
    const n = 700, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([rr(-45, 45), rr(0, 28), rr(-45, 45)], i * 3);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    W.amb = new T.Points(g, new T.PointsMaterial({ size: 0.45, map: M.glowTex, transparent: true, depthWrite: false, color: 0xffffff, opacity: 0 }));
    W.amb.frustumCulled = false; scene.add(W.amb);
    W.ambSeed = Array.from({ length: n }, () => rnd() * 100);
    // 폭발 입자
    const bn = 400;
    W.burst = { n: bn, pos: new Float32Array(bn * 3), col: new Float32Array(bn * 3), vel: new Float32Array(bn * 3), life: new Float32Array(bn), i: 0 };
    const bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.BufferAttribute(W.burst.pos, 3)); bg.setAttribute('color', new T.BufferAttribute(W.burst.col, 3));
    W.burstPts = new T.Points(bg, new T.PointsMaterial({ size: 0.7, map: M.glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    W.burstPts.frustumCulled = false; scene.add(W.burstPts);
    for (let i = 0; i < bn; i++) W.burst.pos[i * 3 + 1] = -999;
  }
  W.emit = (x, y, z, color, count = 40, power = 8) => {
    const B = W.burst, c = new T.Color();
    for (let k = 0; k < count; k++) {
      const i = B.i = (B.i + 1) % B.n;
      if (color === 'rainbow') c.setHSL(Math.random(), 1, 0.6); else c.set(color);
      B.pos.set([x, y, z], i * 3); B.col.set([c.r, c.g, c.b], i * 3);
      const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u), p = power * (0.4 + Math.random() * 0.6);
      B.vel.set([Math.cos(a) * s * p, Math.abs(u) * p + 2, Math.sin(a) * s * p], i * 3);
      B.life[i] = 0.8 + Math.random() * 0.7;
    }
  };

  // ---------- 매 프레임 ----------
  const cTmp = new T.Color(), cTmp2 = new T.Color();
  const FOGFAR = { deepsea: 110, volcano: 160, thunder: 150, magic: 170, cosmic: 220 };
  W.zoneAt = z => z < 0 ? -1 : Math.min(G.ZONES.length - 1, Math.floor(z / ZL));
  W.update = (dt, t, px, pz, cam) => {
    const zi = W.zoneAt(pz);
    const Z = zi < 0 ? G.LOBBY : G.ZONES[zi];
    const k = Math.min(1, Math.max(0, 1 - Math.exp(-Math.max(0, dt) * 2.2)));
    const su = W.sky.material.uniforms;
    const nk = G.nightK || 0;
    su.top.value.lerp(cTmp.set(Z.st).lerp(cTmp2.set('#03061a'), nk), k); su.bot.value.lerp(cTmp.set(Z.sb).lerp(cTmp2.set('#1a2458'), nk), k);
    W.scene.fog.color.lerp(cTmp.set(Z.fog).lerp(cTmp2.set('#0c1238'), nk), k);
    const far = (zi >= 0 && FOGFAR[Z.prop]) || 260;
    W.scene.fog.far += (far - W.scene.fog.far) * k; W.scene.fog.near = W.scene.fog.far * 0.22;
    W.sun.color.lerp(cTmp.set(Z.sun).lerp(cTmp2.set('#8fa8ff'), nk), k);
    if (!isFinite(W.sunI) || W.sunI < 0 || W.sunI > 6) W.sunI = Z.si;
    W.sunI = W.sunI + (Z.si - W.sunI) * k;
    W.hemi.color.lerp(cTmp.set(Z.sb), k); W.hemi.groundColor.lerp(cTmp2.set(Z.g), k);
    const night = zi >= 0 && ['cosmic', 'thunder', 'magic', 'alien', 'deepsea', 'tundra'].includes(Z.prop);
    W.stars.material.opacity += (Math.max(night && Z.prop !== 'deepsea' ? 1 : 0, nk) - W.stars.material.opacity) * k;
    const aur = zi >= 0 && (Z.prop === 'tundra' || Z.prop === 'magic') ? 0.55 : 0;
    W.aurora.children.forEach((m, i) => { m.material.opacity += (aur - m.material.opacity) * k; m.position.z = pz + 160 + i * 40; m.position.x = Math.sin(t * 0.1 + i) * 30; const pa = m.geometry.attributes.position; for (let v = 0; v < pa.count; v++) pa.setY(v, (v < pa.count / 2 ? 30 : -30) + Math.sin(pa.getX(v) * 0.02 + t * 0.6 + i) * 10); pa.needsUpdate = true; });
    // 번개
    let flash = 0;
    if (zi >= 0 && Z.prop === 'thunder') { W.thT = (W.thT ?? 2) - dt; if (W.thT < 0) { W.thT = 1.5 + Math.random() * 3; W.flashT = 0.18; G.sfx && G.sfx('thunder'); } }
    if (W.flashT > 0) { W.flashT -= dt; flash = 2.5 * Math.max(0, W.flashT / 0.18); }
    W.sun.intensity = W.sunI * (G.quality === 'low' ? 1.1 : 1) * (1 - nk * 0.7) + flash;
    W.hemi.intensity = (0.85 + flash * 0.6) * (1 - nk * 0.55);
    // 태양 그림자 카메라 따라가기
    W.sun.position.set(px + 30, 60, pz - 20); W.sun.target.position.set(px, 0, pz);
    W.sky.position.set(cam.position.x, 0, cam.position.z); W.stars.position.copy(W.sky.position);
    // 지역 표시/숨김 (성능)
    W.zoneGroups.forEach((g, i) => { g.visible = Math.abs(i - Math.max(zi, 0)) <= 2 || (zi < 0 && i < 2); });
    // 장애물
    for (const h of W.hazards) {
      if (h.type === 'bar') { h.a += h.sp * dt; h.arm.rotation.y = h.a; }
      else { h.t += dt * h.sp; h.x = Math.sin(h.t) * 10.5; h.mesh.position.x = h.x; h.mesh.rotation.z = -h.x / 1.6; }
    }
    // 받침대 알 회전 & 재생성
    for (const p of W.peds) {
      if (!p.item) { if (Date.now() >= (p.emptyUntil || 0) && G.respawnPed) G.respawnPed(p); continue; }
      if (!p.grp.parent.visible) continue;
      p.obj.rotation.y += dt * 0.8; p.obj.position.y = 1.0 + Math.sin(t * 2 + p.x) * 0.15;
      if (p.obj.userData.r === 7) p.obj.userData.mat.emissive.setHSL((t * 0.2) % 1, 1, 0.5);
    }
    // 러닝머신 벨트
    W.beltTex.offset.y = (W.beltTex.offset.y + dt * 1.6) % 1;
    // 퓨즈머신
    W.fuseRings.forEach((r, i) => { r.rotation.y += dt * (1 + i * 0.5) * (W.fuseBusy ? 5 : 1); r.rotation.x += dt * 0.3; });
    W.fuseCore.rotation.y += dt * (W.fuseBusy ? 8 : 1); W.fuseCore.scale.setScalar(1.2 + (W.fuseBusy ? Math.sin(t * 20) * 0.2 : Math.sin(t * 2) * 0.05));
    W.fountainWater.scale.y = 1.6 + Math.sin(t * 3) * 0.15;
    if (W.waterMeshes) W.waterMeshes.forEach(w => { w.material.color.setHSL(0.55, 0.65, 0.5 + Math.sin(t + w.position.x) * 0.03); });
    // 레이저 깜박
    for (const bs of W.bases) bs.laser.children.forEach((l, i) => { l.material.opacity = 0.5 + Math.sin(t * 10 + i) * 0.3; });
    // 환경 입자
    updateAmbient(dt, t, zi < 0 ? 'none' : Z.pt, Z.pc, px, pz);
    // 폭발 입자
    const B = W.burst;
    for (let i = 0; i < B.n; i++) {
      if (B.life[i] <= 0) continue;
      B.life[i] -= dt;
      B.vel[i * 3 + 1] -= 14 * dt;
      B.pos[i * 3] += B.vel[i * 3] * dt; B.pos[i * 3 + 1] += B.vel[i * 3 + 1] * dt; B.pos[i * 3 + 2] += B.vel[i * 3 + 2] * dt;
      if (B.life[i] <= 0) B.pos[i * 3 + 1] = -999;
    }
    W.burstPts.geometry.attributes.position.needsUpdate = true; W.burstPts.geometry.attributes.color.needsUpdate = true;
    return zi;
  };
  const AMB = {
    leaf: [0, -1.3, 0.6, 0.5, false], snow: [0, -2.2, 0.5, 0.38, false], bubble: [0, 1.6, 0.3, 0.35, true], dust: [1.8, 0, 0.2, 0.25, false],
    spore: [0, 0.5, 0.6, 0.35, true], ember: [0, 2.6, 0.8, 0.3, true], spark: [0, 0, 3, 0.28, true], star: [0, 0, 0.1, 0.35, true],
    petal: [0.8, -1.4, 1.0, 0.55, false], feather: [0, -0.8, 0.8, 0.5, false], none: [0, 0, 0, 0.3, false]
  };
  let lastPt = '';
  function updateAmbient(dt, t, pt, pc, px, pz) {
    const a = AMB[pt] || AMB.none, mat = W.amb.material;
    if (pt !== lastPt) { lastPt = pt; mat.color.set(pc); mat.size = a[3]; mat.blending = a[4] ? T.AdditiveBlending : T.NormalBlending; mat.needsUpdate = true; }
    mat.opacity += ((pt === 'none' ? 0 : 0.9) - mat.opacity) * Math.min(1, dt * 2);
    if (mat.opacity < 0.01) return;
    const pa = W.amb.geometry.attributes.position, arr = pa.array;
    for (let i = 0; i < pa.count; i++) {
      const s = W.ambSeed[i];
      let x = arr[i * 3] + (a[0] + Math.sin(t * a[2] + s) * a[2]) * dt, y = arr[i * 3 + 1] + a[1] * dt, z = arr[i * 3 + 2] + Math.cos(t * a[2] * 0.7 + s) * a[2] * dt;
      if (y < 0) y += 28; if (y > 28) y -= 28;
      if (x - px > 45) x -= 90; if (x - px < -45) x += 90;
      if (z - pz > 45) z -= 90; if (z - pz < -45) z += 90;
      arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
    }
    pa.needsUpdate = true;
  }

  // ---------- 충돌 ----------
  W.collide = (p, oldZ, rad = 0.7) => {
    // 경계
    if (p.z < 0) { p.x = Math.max(-46, Math.min(46, p.x)); p.z = Math.max(-82, p.z); }
    else {
      if (Math.abs(p.x) > 13.5) { if (oldZ < 0) p.z = -0.01; else p.x = Math.sign(p.x) * 13.5; }
      p.z = Math.min(p.z, W.zEnd - 1);
    }
    for (const b of W.boxes) {
      const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < rad * rad) {
        if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = cx + dx / d * rad; p.z = cz + dz / d * rad; }
        else { // 내부 — 가장 가까운 면으로
          const l = p.x - b.x0, r = b.x1 - p.x, f = p.z - b.z0, k = b.z1 - p.z, m = Math.min(l, r, f, k);
          if (m === l) p.x = b.x0 - rad; else if (m === r) p.x = b.x1 + rad; else if (m === f) p.z = b.z0 - rad; else p.z = b.z1 + rad;
        }
      }
    }
    for (const c of W.circles) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad;
      if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; }
    }
  };
  // 장애물 충돌: 반환 hazard or null
  W.hitHazard = (x, y, z) => {
    for (const h of W.hazards) {
      if (Math.abs(h.z - z) > 14) continue;
      if (h.type === 'bar') {
        if (y > 1.55) continue;
        const dx = x - h.x, dz = z - h.z;
        // 막대 방향 (회전 y: 로컬 x축)
        const ax = Math.cos(h.a), az = -Math.sin(h.a);
        const along = dx * ax + dz * az, perp = Math.abs(dx * -az + dz * ax);
        if (Math.abs(along) < 13 && perp < 0.95 && Math.hypot(dx, dz) > 0.5) return { h, nx: -az * Math.sign(dx * -az + dz * ax) || 1, nz: ax * Math.sign(dx * -az + dz * ax) };
      } else {
        const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz);
        if (d < 2.3 && y < 3.2) return { h, nx: dx / (d || 1), nz: dz / (d || 1) };
      }
    }
    return null;
  };
})();
