// ===== 지역 보스: 알을 훔치면 쫓아온다 =====
(function () {
  const T = THREE, M = G.M, W = G.W, ZL = G.ZONE_LEN;
  const B = G.Boss = { list: [], active: null };

  // ---------- 모델 ----------
  function build(def) {
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const legs = [], arms = [];
    const eyeMat = new T.MeshStandardMaterial({ color: '#111', emissive: new T.Color(def.e), emissiveIntensity: 0.15, roughness: 0.3 });
    const c1 = def.c, c2 = def.c2, dk = M.shade(c1, -0.3), lt = M.shade(c1, 0.3);
    const P = (geo, col, x, y, z, sx, sy, sz, par = body, o = {}) => {
      const m = new T.Mesh(M.geo[geo], typeof col === 'string' ? M.mat(col, { r: 0.65, ...o }) : col);
      m.position.set(x, y, z); m.scale.set(sx, sy ?? sx, sz ?? sx); m.castShadow = true; par.add(m); return m;
    };
    const pivot = (x, y, z, par = body) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; };
    const leg = (x, y, z, len, w, col, foot, ph) => { const p = pivot(x, y, z); P('cyl', col, 0, -len / 2, 0, w, len, w, p); if (foot) P('box', foot, 0, -len, 0.15, w * 1.3, 0.25, w * 1.8, p); p.userData.ph = ph; legs.push(p); return p; };
    const eyes = (x, y, z, s, par = body) => { for (const sx of [-1, 1]) { P('sph', '#ffffff', sx * x, y, z, s, s * 1.1, s * 0.6, par); P('sph', eyeMat, sx * x, y, z + s * 0.2, s * 0.55, s * 0.6, s * 0.4, par); } };

    if (def.t === 'bird') {
      P('sph', c1, 0, 2.4, 0, 2.6, 2.3, 3.0);
      const neckH = def.goose ? 2.2 : 0.6;
      if (def.goose) P('cyl', c1, 0, 3.6 + neckH / 2 - 0.6, 1.2, 0.7, neckH + 0.6, 0.7);
      const hy = 3.6 + neckH;
      P('sph', c1, 0, hy, 1.4, 1.4);
      P('cone', c2 === '#ff9800' ? c2 : '#ffb020', 0, hy - 0.1, 2.25, 0.45, 0.9, 0.45).rotation.x = Math.PI / 2;
      if (def.chicken) { for (let i = 0; i < 3; i++) P('sph', c2, 0, hy + 0.75 + (i === 1 ? 0.15 : 0), 1.0 + i * 0.35, 0.45); P('sph', c2, 0, hy - 0.7, 1.95, 0.35, 0.6, 0.3); }
      eyes(0.42, hy + 0.2, 1.95, 0.32);
      for (const sx of [-1, 1]) { const w = pivot(sx * 1.3, 2.8, 0); P('sph', M.shade(c1, -0.08), sx * 0.3, -0.3, -0.2, 0.5, 1.6, 2.4, w); w.userData.wing = sx; arms.push(w); }
      P('cone', c1, 0, 3.0, -1.7, 1.2, 1.4, 1.2).rotation.x = -0.9;
      for (const sx of [-1, 1]) leg(sx * 0.6, 1.3, 0.1, 1.3, 0.22, '#ffb020', '#ffb020', sx > 0 ? 0 : Math.PI);
    } else if (def.t === 'scorp') {
      for (let i = 0; i < 3; i++) P('sph', i ? c1 : lt, 0, 1.4, 1.2 - i * 1.3, 2.4 - i * 0.2, 1.1, 1.6);
      eyes(0.35, 1.9, 2.0, 0.3);
      for (const sx of [-1, 1]) { const arm = pivot(sx * 1.0, 1.4, 1.8); P('cyl', dk, 0, 0, 0.8, 0.35, 1.8, 0.35, arm).rotation.x = Math.PI / 2; P('sph', c1, 0, 0, 2.0, 1.0, 0.7, 1.3, arm); P('cone', dk, sx * 0.25, 0, 2.8, 0.3, 0.9, 0.3, arm).rotation.x = Math.PI / 2; arm.userData.claw = sx; arms.push(arm); }
      for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) { const l = leg(sx * 1.2, 1.3, 0.8 - k * 1.1, 1.6, 0.18, dk, null, k + (sx > 0 ? 0 : Math.PI)); l.rotation.z = sx * 0.8; l.userData.bz = sx * 0.8; }
      const tail = pivot(0, 1.6, -2.4); let par = tail;
      for (let i = 0; i < 6; i++) { const seg = pivot(0, 0.55, -0.15, par); P('sph', i % 2 ? c1 : dk, 0, 0.3, 0, 0.8 - i * 0.06, 0.8, 0.8 - i * 0.06, seg); seg.rotation.x = 0.45; par = seg; }
      P('cone', M.mat(def.e, { e: def.e, ei: 1.4 }), 0, 0.7, 0.4, 0.4, 1.1, 0.4, par).rotation.x = 1.8;
      body.userData.tail = tail;
    } else if (def.t === 'cat' || def.t === 'dog3' || def.t === 'bear') {
      const big = def.t === 'bear' ? 1.25 : 1;
      P('sph', c1, 0, 2.6 * big, 0, 2.6 * big, 2.2 * big, 4.4 * big, body, def.alien ? { e: c1, ei: 0.25 } : {});
      P('sph', M.shade(c1, 0.35), 0, 2.2 * big, 0.6, 1.8 * big, 1.5 * big, 3 * big);
      const heads = def.t === 'dog3' ? [-1.3, 0, 1.3] : [0];
      heads.forEach((hx, hi) => {
        const hz = 2.4 * big - Math.abs(hx) * 0.3, hy = 3.6 * big + (hx === 0 ? 0.3 : 0);
        P('sph', hi === 1 || heads.length === 1 ? c1 : dk, hx, hy, hz, 1.9 * big);
        P('sph', M.shade(c1, 0.45), hx, hy - 0.35, hz + 0.85 * big, 1.0 * big, 0.75 * big, 0.8 * big);
        P('sph', '#1a1a1a', hx, hy - 0.15, hz + 1.25 * big, 0.3, 0.22, 0.2);
        eyes(0.42 * big, hy + 0.25, hz + 0.75 * big, 0.36 * big);
        for (const sx of [-1, 1]) P(def.t === 'bear' ? 'sph' : 'cone', c1, hx + sx * 0.6 * big, hy + 0.85 * big, hz - 0.1, 0.5 * big, def.t === 'bear' ? 0.5 * big : 0.8, 0.35 * big);
        if (def.t === 'dog3') { P('torus', M.mat('#2a2a2a', { m: 0.8 }), hx, hy - 0.9, hz - 0.3, 1.5, 1.5, 3).rotation.x = Math.PI / 2; for (let k = 0; k < 4; k++) P('cone', M.mat('#c0c0c0', { m: 0.9 }), hx + Math.cos(k * 1.6) * 0.75, hy - 0.9, hz - 0.3 + Math.sin(k * 1.6) * 0.75, 0.15, 0.4, 0.15); P('cone', M.mat(c2, { e: c2, ei: 1.2 }), hx, hy - 0.7, hz + 1.2, 0.25, 0.5, 0.25).rotation.x = Math.PI; }
      });
      if (def.horns) for (const sx of [-1, 1]) P('cone', M.mat('#ffe6a0', { e: '#ff4af0', ei: 0.4 }), sx * 0.6, 4.9, 2.2, 0.3, 1.4, 0.3).rotation.z = -sx * 0.35;
      if (def.mane) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P('cone', M.mat(def.magic ? c2 : M.shade(c1, -0.35), def.magic || def.alien ? { e: def.magic ? c2 : '#ff4af0', ei: 0.6 } : {}), Math.cos(a) * 1.25, 3.9 + Math.sin(a) * 1.25, 1.9, 0.6, 1.4, 0.6).rotation.set(Math.PI / 2 - 0.5, 0, -a + Math.PI / 2); }
      if (def.alien) { P('sph', eyeMat, 0, 4.5, 3.25, 0.4); P('cyl', M.mat('#7affea', { e: '#7affea', ei: 1 }), 0, 5.4, 2.4, 0.08, 1.2, 0.08); P('sph', M.mat('#ff4af0', { e: '#ff4af0', ei: 1.5 }), 0, 6.0, 2.4, 0.3); }
      if (def.magic) P('torus', M.glowMat('#7affea', 0.9), 0, 5.6, 2.2, 1.4, 1.4, 2).rotation.x = Math.PI / 2;
      if (def.stripes) for (let i = 0; i < 7; i++) P('box', c2, 0, 3.0 * big, -1.6 + i * 0.55, 2.62, 0.22, 0.2);
      const lh = 1.6 * big;
      [[-1, 1.4], [1, 1.4], [-1, -1.4], [1, -1.4]].forEach(([sx, lz], k) => leg(sx * 0.9 * big, lh, lz * big, lh, 0.75 * big, def.t === 'bear' ? c1 : dk, null, k % 3 ? Math.PI : 0));
      if (def.t !== 'bear') { const tl = P('cyl', c1, 0, 3.0, -2.6, 0.3, 2.6, 0.3); tl.rotation.x = -0.9; body.userData.tailMesh = tl; }
    } else if (def.t === 'ape') {
      P('sph', c1, 0, 3.4, 0, 3.2, 3.4, 2.4);
      P('sph', c2, 0, 3.2, 0.7, 2.0, 2.2, 1.2);
      P('sph', c1, 0, 5.4, 0.4, 1.9);
      P('sph', def.t === 'ape' && c1 === '#f2f6ff' ? '#8fb3d9' : M.shade(c2, 0.2), 0, 5.2, 1.1, 1.3, 1.0, 0.7);
      eyes(0.38, 5.6, 1.15, 0.3);
      if (def.crown) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P('cone4', M.mat('#ffd54a', { m: 0.9, r: 0.25, e: '#aa7700', ei: 0.4 }), Math.cos(a) * 0.6, 6.5, 0.4 + Math.sin(a) * 0.6, 0.35, 0.7, 0.35); }
      if (def.thunder) P('oct', M.mat('#fff36a', { e: '#ffd000', ei: 1.5 }), 0, 7, 0.4, 0.6, 1.2, 0.6);
      for (const sx of [-1, 1]) { const a = pivot(sx * 1.8, 4.6, 0.2); P('cyl', c1, 0, -1.4, 0, 0.9, 2.8, 0.9, a); P('sph', c2, 0, -3.0, 0.1, 1.1, a); a.userData.ph = sx > 0 ? 0 : Math.PI; arms.push(a); }
      for (const sx of [-1, 1]) leg(sx * 0.8, 1.8, -0.1, 1.6, 0.9, c1, c2, sx > 0 ? Math.PI : 0);
    } else if (def.t === 'whale') {
      body.position.y = 2.2;
      P('sph', c1, 0, 2.6, 0, 4, 3.4, 8, body, { r: 0.35 });
      P('sph', c2, 0, 1.6, 0.6, 3.2, 1.8, 6.8, body, { r: 0.35 });
      eyes(1.75, 2.9, 2.4, 0.4);
      P('box', M.shade(c2, -0.1), 0, 1.9, 3.7, 2.4, 0.12, 0.3);
      const tail = pivot(0, 2.8, -3.8); P('cone', c1, 0, 0, -0.9, 1.6, 2.2, 1.6, tail).rotation.x = -Math.PI / 2; P('box', c1, 0, 0, -2.2, 4.2, 0.3, 1.2, tail); body.userData.tail = tail;
      for (const sx of [-1, 1]) { const f = pivot(sx * 1.9, 1.8, 1); P('box', c1, sx * 0.9, 0, 0, 2, 0.25, 1.2, f); f.userData.wing = sx; arms.push(f); }
      body.userData.float = true;
    } else if (def.t === 'rex') {
      const tb = P('sph', c1, 0, 4.0, 0, 2.8, 3.0, 4.2); tb.rotation.x = -0.35;
      P('sph', c2, 0, 3.6, 0.9, 2.0, 2.2, 3.0);
      const head = pivot(0, 6.0, 2.0);
      P('box', c1, 0, 0.3, 0.6, 1.9, 1.6, 2.8, head); P('box', c1, 0, -0.55, 0.8, 1.7, 0.5, 2.4, head);
      for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) P('cone', '#ffffff', sx * 0.7, -0.15, -0.2 + i * 0.4, 0.15, 0.35, 0.15, head).rotation.x = Math.PI;
      eyes(0.75, 0.75, 1.2, 0.3, head);
      body.userData.head = head;
      for (const sx of [-1, 1]) { const a = pivot(sx * 1.1, 4.6, 1.5); P('cyl', c1, 0, -0.4, 0.2, 0.3, 0.9, 0.3, a).rotation.x = -0.8; }
      const tl = P('cone', c1, 0, 4.0, -3.6, 1.6, 4.4, 1.6); tl.rotation.x = -Math.PI / 2 + 0.25;
      for (let i = 0; i < 5; i++) P('cone4', M.shade(c1, -0.3), 0, 5.3 - i * 0.25, 1.0 - i * 0.9, 0.35, 0.7, 0.35);
      for (const sx of [-1, 1]) { const l = leg(sx * 1.1, 3.0, -0.3, 2.9, 1.0, c1, M.shade(c1, -0.35), sx > 0 ? 0 : Math.PI); }
    } else if (def.t === 'sheep') {
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r2 = 1.2 + (i % 3) * 0.3; P('sph', i % 4 ? c1 : M.shade(c2, 0.4), Math.cos(a) * r2, 2.8 + Math.sin(i * 1.7) * 0.6, Math.sin(a) * r2 * 1.3, 1.9, 1.7, 1.9, body, { e: c2, ei: 0.12 }); }
      P('sph', '#2a2420', 0, 3.6, 2.6, 1.3, 1.5, 1.4);
      eyes(0.35, 3.9, 3.2, 0.26);
      for (const sx of [-1, 1]) { const h = P('torus', M.mat(c2, { m: 0.9, r: 0.2, e: '#aa7700', ei: 0.5 }), sx * 0.75, 4.1, 2.3, 1.1, 1.1, 3.6); h.rotation.y = Math.PI / 2; }
      P('torus', M.glowMat('#fff6c0', 0.95), 0, 5.4, 2.0, 1.2, 1.2, 2).rotation.x = Math.PI / 2;
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, lz], k) => leg(sx * 0.9, 1.4, lz * 1.1, 1.4, 0.45, '#2a2420', null, k % 3 ? Math.PI : 0));
    } else if (def.t === 'demon') {
      body.position.y = 1.2;
      const half = (sx, col) => { P('box', col, sx * 0.55, 3.6, 0, 1.1, 2.4, 1.1); P('box', col, sx * 0.55, 1.6, 0, 0.9, 1.8, 0.9); };
      half(-1, c1); half(1, c2);
      P('sph', '#ffe8d0', 0, 5.6, 0, 1.6);
      P('box', c2, 0.42, 5.6, 0.05, 0.8, 1.65, 1.65);
      eyes(0.35, 5.7, 0.75, 0.28);
      P('torus', M.glowMat('#ffe680', 0.95), -0.2, 6.8, 0, 1.4, 1.4, 2).rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) if (sx > 0) P('cone', M.mat('#1a0a0a', { e: '#ff2040', ei: 0.4 }), 0.55, 6.6, 0.1, 0.3, 1.0, 0.3).rotation.z = -0.4;
      for (const sx of [-1, 1]) { const w = pivot(sx * 0.7, 4.4, -0.6); for (let i = 0; i < 4; i++) P('sph', sx < 0 ? M.mat('#ffffff', { e: '#fff6d0', ei: 0.3 }) : M.mat('#2a0a12', { e: '#ff2040', ei: 0.25 }), sx * (1.1 + i * 0.75), 0.6 - i * 0.35, -0.2, 0.5, 2.4 - i * 0.35, 1.0, w).rotation.z = sx * (0.5 + i * 0.15); w.userData.wing = sx; arms.push(w); }
      for (const sx of [-1, 1]) { const a = pivot(sx * 1.35, 4.6, 0); P('box', sx < 0 ? c1 : c2, 0, -1, 0, 0.55, 2, 0.55, a); a.userData.ph = sx > 0 ? 0 : Math.PI; arms.push(a); }
      const sw = P('box', M.mat('#fff6a0', { e: '#ffcc00', ei: 1 }), -1.4, 3.2, 1.2, 0.2, 3.2, 0.35); sw.rotation.x = 0.4;
      body.userData.float = true;
    }
    const aura = new T.Mesh(M.geo.ring, M.glowMat(def.e, 0.6)); aura.rotation.x = -Math.PI / 2; aura.scale.setScalar(9); aura.position.y = 0.08; root.add(aura);
    const sh = new T.Mesh(new T.CircleGeometry(3.6, 28), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04; root.add(sh);
    root.userData = { body, legs, arms, eyeMat, aura };
    return root;
  }

  // ---------- 생성 ----------
  B.init = (scene) => {
    G.BOSSES.forEach((def, z) => {
      const hx = z % 2 ? -8.5 : 8.5, hz = z * ZL + ZL - 3.5;
      const m = build(def);
      const sc = 0.72 + z * 0.03; m.scale.setScalar(sc);
      m.position.set(hx, 0, hz); m.rotation.y = Math.PI;
      W.zoneGroups[z].add(m);
      // 둥지
      const nest = new T.Mesh(M.geo.cyl, M.mat(M.shade(G.ZONES[z].ac, -0.45), { r: 0.9, flat: true })); nest.scale.set(9, 0.3, 9); nest.position.set(hx, 0.15, hz); nest.receiveShadow = true; W.zoneGroups[z].add(nest);
      const tag = M.label([{ t: '보스 · ' + def.n, c: def.e }, { t: '속도 ' + Math.round(G.bossSpeed(z)) + ' · 권장 ' + G.fmt(G.recSpeed(z)), c: '#ffffff' }], { s: 1.0, fs: 42 });
      tag.position.set(hx, 7.5 + z * 0.15, hz); W.zoneGroups[z].add(tag);
      const zzz = M.label([{ t: 'Zzz…', c: '#c8d8ff' }], { s: 0.9, bg: false }); zzz.position.set(hx + 2, 5.5, hz); W.zoneGroups[z].add(zzz);
      B.list.push({ z, def, m, hx, hz, x: hx, zz: hz, yaw: Math.PI, state: 'sleep', roar: 0, tag, zzz, spd: G.bossSpeed(z), phase: 0, sc });
    });
  };

  // ---------- 동작 ----------
  B.wake = (z) => {
    const b = B.list[z]; if (!b) return;
    if (B.active && B.active !== b) B.active.state = 'home';
    B.active = b; b.state = 'roar'; b.roar = 0.9;
    b.zzz.visible = false;
    // 보스를 월드 최상위로 옮겨 지역 숨김과 무관하게 보이게
    const wp = new T.Vector3(); b.m.getWorldPosition(wp);
    W.scene.attach(b.m);
    G.sfx('roar'); G.ui.shake(0.5);
    G.ui.toast(`보스 「${b.def.n}」이(가) 깨어났다! 기지까지 도망쳐!`, b.def.e);
  };
  B.calm = () => { const b = B.active; if (!b) return; b.state = 'home'; B.active = null; };

  const ang = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  B.update = (dt, t, P) => {
    for (const b of B.list) {
      const u = b.m.userData;
      let moving = false, sp = b.spd;
      if (b.state === 'roar') {
        if (!P.carry || P.carry.src !== 'ped') { B.calm(); continue; }
        b.roar -= dt; b.yaw = Math.atan2(P.x - b.x, P.z - b.zz);
        u.body.position.y = (u.body.userData.float ? 2.2 : 0) + Math.abs(Math.sin(t * 30)) * 0.25;
        if (b.roar <= 0) b.state = 'chase';
      } else if (b.state === 'chase') {
        const dx = P.x - b.x, dz = P.z - b.zz, d = Math.hypot(dx, dz);
        if (!P.carry || P.carry.src !== 'ped') { B.calm(); continue; }
        if (d < 2.6 + b.sc * 1.2) { G.onBossCatch(b, dx / (d || 1), dz / (d || 1)); B.calm(); continue; }
        const s = Math.min(d, sp * dt); b.x += dx / d * s; b.zz += dz / d * s; b.yaw = Math.atan2(dx, dz); moving = true;
        const o = { x: b.x, z: b.zz }; const oz = b.zz; if (b.zz > 0) o.x = Math.max(-12.5, Math.min(12.5, o.x)); else W.collide(o, oz, 1.6); b.x = o.x; b.zz = o.z;
      } else if (b.state === 'home') {
        const dx = b.hx - b.x, dz = b.hz - b.zz, d = Math.hypot(dx, dz);
        if (d < 0.8) {
          b.state = 'sleep'; b.yaw = Math.PI; b.zzz.visible = true;
          W.zoneGroups[b.z].attach(b.m);
        } else { const s = Math.min(d, sp * 0.7 * dt); b.x += dx / d * s; b.zz += dz / d * s; b.yaw = Math.atan2(dx, dz); moving = true; if (b.zz < 0) { const o = { x: b.x, z: b.zz }; W.collide(o, b.zz, 1.6); b.x = o.x; b.zz = o.z; } }
      }
      if (b.state === 'sleep' && !W.zoneGroups[b.z].visible) continue;
      b.m.position.set(b.x, 0, b.zz);
      b.m.rotation.y += ang(b.m.rotation.y, b.yaw) * Math.min(1, dt * 8);
      // 애니메이션
      b.phase += dt * (moving ? Math.min(4 + sp * 0.12, 18) : 1.5);
      const s = Math.sin(b.phase), awake = b.state !== 'sleep';
      u.legs.forEach(l => { l.rotation.x = moving ? Math.sin(b.phase + (l.userData.ph || 0)) * 0.7 : 0; });
      u.arms.forEach(a => {
        if (a.userData.wing) a.rotation.z = a.userData.wing * (awake ? 0.3 + Math.abs(s) * 0.7 : 0.1);
        else if (a.userData.claw) a.rotation.y = a.userData.claw * (awake ? Math.sin(t * 8) * 0.3 : 0);
        else a.rotation.x = moving ? Math.sin(b.phase + (a.userData.ph || 0)) * 0.9 : (awake ? -0.4 : 0);
      });
      const fl = u.body.userData.float;
      if (b.state !== 'roar') u.body.position.y = (fl ? 2.2 + Math.sin(t * 2) * 0.4 : 0) + (moving ? Math.abs(Math.cos(b.phase)) * 0.3 : Math.sin(t * 1.5) * 0.06);
      u.body.rotation.x = b.state === 'sleep' ? 0.08 : (moving ? 0.12 : 0);
      if (u.body.userData.tail) u.body.userData.tail.rotation.x = Math.sin(t * (awake ? 6 : 1.5)) * 0.25;
      if (u.body.userData.head) u.body.userData.head.rotation.x = awake ? -0.25 - Math.abs(Math.sin(t * 5)) * 0.3 : 0.1;
      u.eyeMat.emissiveIntensity = awake ? 2.2 : 0.15;
      u.aura.material.opacity = awake ? 0.55 + Math.sin(t * 10) * 0.3 : 0.25;
      if (b.zzz.visible) b.zzz.position.y = 5.5 + Math.sin(t * 1.4 + b.z) * 0.4;
    }
  };
})();
