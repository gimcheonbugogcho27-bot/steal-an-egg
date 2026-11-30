// ===== 3D 모델 / 재질 / 텍스처 =====
(function () {
  const T = THREE;
  const M = G.M = {};

  // ---------- 공유 지오메트리 ----------
  M.geo = {
    box: new T.BoxGeometry(1, 1, 1),
    sph: new T.SphereGeometry(0.5, 18, 14),
    sphLo: new T.IcosahedronGeometry(0.5, 1),
    ico: new T.IcosahedronGeometry(0.5, 0),
    cone: new T.ConeGeometry(0.5, 1, 9),
    cone4: new T.ConeGeometry(0.5, 1, 4),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 14),
    cyl6: new T.CylinderGeometry(0.5, 0.5, 1, 6),
    torus: new T.TorusGeometry(0.5, 0.08, 8, 32),
    dode: new T.DodecahedronGeometry(0.5, 0),
    oct: new T.OctahedronGeometry(0.5, 0),
    plane: new T.PlaneGeometry(1, 1),
    ring: new T.RingGeometry(0.42, 0.5, 40)
  };
  // 알 모양
  (function () {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, y = -Math.cos(t * Math.PI);
      const x = Math.sin(t * Math.PI) * 0.62 * (1 + 0.16 * -y);
      pts.push(new T.Vector2(Math.max(x, 0.0001), y * 0.82));
    }
    M.geo.egg = new T.LatheGeometry(pts, 28);
    M.geo.egg.computeVertexNormals();
  })();

  // ---------- 재질 캐시 ----------
  const matCache = {};
  M.mat = (color, o = {}) => {
    const key = color + JSON.stringify(o);
    if (matCache[key]) return matCache[key];
    const m = new T.MeshStandardMaterial({
      color, roughness: o.r ?? 0.75, metalness: o.m ?? 0.05, flatShading: o.flat ?? false,
      emissive: o.e ? new T.Color(o.e) : new T.Color(0), emissiveIntensity: o.ei ?? 1,
      transparent: !!o.op, opacity: o.op ?? 1, side: o.ds ? T.DoubleSide : T.FrontSide,
      depthWrite: o.op ? false : true
    });
    return (matCache[key] = m);
  };
  M.glowMat = (color, op = 0.5) => {
    const key = 'glow' + color + op;
    if (matCache[key]) return matCache[key];
    return (matCache[key] = new T.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  };

  // ---------- 캔버스 텍스처 ----------
  M.canvasTex = (w, h, draw, repeat) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  };
  M.noiseTex = (base, var_ = 18, repeat = [1, 1], tiles) => M.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const c = new T.Color(base);
    for (let i = 0; i < 2600; i++) {
      const d = (Math.random() - 0.5) * var_ / 100;
      g.fillStyle = `rgba(${clamp255((c.r + d) * 255)},${clamp255((c.g + d) * 255)},${clamp255((c.b + d) * 255)},0.55)`;
      const s = 2 + Math.random() * 6;
      g.fillRect(Math.random() * w, Math.random() * h, s, s);
    }
    if (tiles) {
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 3;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
      for (let j = 0; j < 4; j++) for (let i = 0; i <= 4; i++) { const x = i * 64 + (j % 2) * 32; g.beginPath(); g.moveTo(x, j * 64); g.lineTo(x, j * 64 + 64); g.stroke(); }
    }
  }, repeat);
  function clamp255(v) { return Math.max(0, Math.min(255, v | 0)); }

  M.glowTex = M.canvasTex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });

  // 알 무늬 텍스처 (지역×등급)
  const eggTexCache = {};
  M.eggTex = (z, r) => {
    const k = z + '-' + r;
    if (eggTexCache[k]) return eggTexCache[k];
    const base = G.ZONES[z].ac, rc = G.RAR[r].c;
    return (eggTexCache[k] = M.canvasTex(256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, shade(base, 0.25)); gr.addColorStop(1, shade(base, -0.2));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = rc;
      if (r % 3 === 0) { // 점박이
        for (let i = 0; i < 18 + r * 3; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 0, 7); g.fill(); }
      } else if (r % 3 === 1) { // 줄무늬 지그재그
        g.lineWidth = 12;
        for (let j = 0; j < 4; j++) {
          g.strokeStyle = j % 2 ? rc : shade(rc, 0.3); g.beginPath();
          for (let x = 0; x <= w; x += 32) g.lineTo(x, 50 + j * 50 + ((x / 32) % 2 ? 16 : -16));
          g.stroke();
        }
      } else { // 별/다이아
        for (let i = 0; i < 14 + r * 2; i++) {
          const x = Math.random() * w, y = Math.random() * h, s = 8 + Math.random() * 10;
          g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.6, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.6, y); g.closePath(); g.fill();
        }
      }
      if (r >= 6) { // 무지개 띠
        const rb = g.createLinearGradient(0, 0, w, 0);
        ['#ff4d4d', '#ffb84d', '#fff04d', '#4dff88', '#4dd2ff', '#b84dff'].forEach((c, i) => rb.addColorStop(i / 5, c));
        g.fillStyle = rb; g.globalAlpha = 0.55; g.fillRect(0, h * 0.45, w, h * 0.12); g.globalAlpha = 1;
      }
    }));
  };
  function shade(hex, a) { const c = new T.Color(hex); if (a > 0) c.lerp(new T.Color('#fff'), a); else c.lerp(new T.Color('#000'), -a); return '#' + c.getHexString(); }
  M.shade = shade;

  // ---------- 글자 스프라이트 ----------
  M.label = (lines, opt = {}) => {
    const fs = opt.fs || 44, pad = 16;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    g.font = `800 ${fs}px "Jua", "Noto Sans KR", sans-serif`;
    const w = Math.max(...lines.map(l => g.measureText(l.t).width)) + pad * 2;
    const h = lines.length * fs * 1.2 + pad * 1.4;
    c.width = Math.ceil(w); c.height = Math.ceil(h);
    if (opt.bg !== false) { g.fillStyle = opt.bg || 'rgba(10,14,30,0.55)'; roundRect(g, 0, 0, c.width, c.height, 18); g.fill(); }
    g.font = `800 ${fs}px "Jua", "Noto Sans KR", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => {
      const y = pad * 0.7 + fs * 0.6 + i * fs * 1.2;
      g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.strokeText(l.t, c.width / 2, y);
      g.fillStyle = l.c || '#fff'; g.fillText(l.t, c.width / 2, y);
    });
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
    const sc = (opt.s || 1) / 100;
    sp.scale.set(c.width * sc, c.height * sc, 1);
    sp.renderOrder = 10;
    return sp;
  };
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  M.roundRect = roundRect;

  M.signPlane = (text, w, h, bg, fg, fs) => {
    const tex = M.canvasTex(512, Math.round(512 * h / w), (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, shade(bg, 0.2)); gr.addColorStop(1, shade(bg, -0.25));
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 10; g.strokeRect(8, 8, W - 16, H - 16);
      g.font = `800 ${fs || 90}px "Jua","Noto Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lines = text.split('\n');
      lines.forEach((t, i) => {
        const y = H / 2 + (i - (lines.length - 1) / 2) * (fs || 90) * 1.1;
        g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(t, W / 2, y);
        g.fillStyle = fg || '#fff'; g.fillText(t, W / 2, y);
      });
    });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: new T.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.35 }));
    return m;
  };

  // ---------- 인스턴싱 수집기 (드로우콜 절약) ----------
  M.Batch = class {
    constructor() { this.map = new Map(); this.d = new T.Object3D(); }
    put(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
      const key = geo + '|' + mat.uuid;
      if (!this.map.has(key)) this.map.set(key, { geo: M.geo[geo], mat, list: [] });
      this.d.position.set(x, y, z); this.d.rotation.set(rx, ry, rz); this.d.scale.set(sx, sy ?? sx, sz ?? sx);
      this.d.updateMatrix();
      this.map.get(key).list.push(this.d.matrix.clone());
    }
    build(parent, shadow = true) {
      for (const v of this.map.values()) {
        const im = new T.InstancedMesh(v.geo, v.mat, v.list.length);
        v.list.forEach((m, i) => im.setMatrixAt(i, m));
        im.castShadow = shadow && !v.mat.transparent; im.receiveShadow = true;
        im.frustumCulled = false;
        parent.add(im);
      }
    }
  };

  // ---------- 알 ----------
  M.makeEgg = (z, r, opt = {}) => {
    const grp = new T.Group();
    const R = G.RAR[r];
    const mat = new T.MeshStandardMaterial({
      map: M.eggTex(z, r), roughness: r >= 3 ? 0.25 : 0.5, metalness: r >= 4 ? 0.35 : 0.08,
      emissive: new T.Color(R.c), emissiveIntensity: r >= 3 ? 0.18 + r * 0.04 : 0.02
    });
    const egg = new T.Mesh(M.geo.egg, mat);
    egg.castShadow = true;
    egg.position.y = 0.82;
    grp.add(egg);
    grp.userData.egg = egg;
    grp.userData.mat = mat;
    if (r >= 3) {
      const halo = new T.Sprite(new T.SpriteMaterial({ map: M.glowTex, color: R.c, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
      halo.scale.set(3.2, 3.2, 1); halo.position.y = 0.82; grp.add(halo);
      grp.userData.halo = halo;
    }
    if (opt.nest) { // 지푸라기 둥지
      const straw = M.mat('#c8a060', { r: 0.95, flat: true }), dark = M.mat('#8a6a3a', { r: 0.95, flat: true });
      const ring = new T.Mesh(M.geo.torus, straw); ring.rotation.x = Math.PI / 2; ring.scale.set(1.5, 1.5, 3.2); ring.position.y = 0.12; grp.add(ring);
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, st = new T.Mesh(M.geo.box, i % 3 ? straw : dark); st.scale.set(0.06, 0.06, 1.1); st.position.set(Math.cos(a) * 0.7, 0.16 + (i % 2) * 0.06, Math.sin(a) * 0.7); st.rotation.set(0.2, -a + (i % 2 ? 0.6 : -0.6), 0); grp.add(st); }
      grp.userData.egg && (grp.userData.egg.position.y += 0.12);
    }
    if (opt.traits && opt.traits.length) M.addTraitFx(grp, opt.traits);
    grp.userData.r = r;
    return grp;
  };
  M.addTraitFx = (grp, traits) => {
    if (grp.userData.tfx) grp.remove(grp.userData.tfx);
    const fx = new T.Group();
    traits.forEach((t, i) => {
      const c = G.TRAITS[t].c === 'rainbow' ? '#ff66cc' : G.TRAITS[t].c;
      const ring = new T.Mesh(M.geo.torus, M.glowMat(c, 0.8));
      ring.scale.setScalar(1.8 + i * 0.35); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3 + i * 0.55;
      ring.userData.spin = (i % 2 ? -1 : 1) * (1 + i * 0.4);
      fx.add(ring);
    });
    grp.add(fx); grp.userData.tfx = fx;
  };

  // ---------- 펫 ----------
  function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  M.makePet = (z, r) => {
    const name = G.petName(z, r), h = hashStr(name);
    const Z = G.ZONES[z], R = G.RAR[r];
    const hue = new T.Color(Z.ac);
    const body = new T.Color().setHSL(((h % 360) / 360 + hue.getHSL({}).h) / 2, 0.55, 0.55);
    if (r >= 6) body.lerp(new T.Color(R.c), 0.5);
    const bodyHex = '#' + body.getHexString(), bellyHex = shade(bodyHex, 0.45), darkHex = shade(bodyHex, -0.35);
    const opt = { r: 0.55, e: r >= 4 ? R.c : undefined, ei: 0.12 };
    const g = new T.Group(), inner = new T.Group(); g.add(inner);
    const type = h % 4; // 0: 네발 1: 새 2: 말랑이 3: 용
    const P = (geo, col, x, y, zz, sx, sy, sz, o = opt) => { const m = new T.Mesh(M.geo[geo], M.mat(col, o)); m.position.set(x, y, zz); m.scale.set(sx, sy ?? sx, sz ?? sx); m.castShadow = true; inner.add(m); return m; };
    if (type === 2) {
      P('sph', bodyHex, 0, 0.75, 0, 1.6, 1.35, 1.5);
      P('sph', bellyHex, 0, 0.62, 0.42, 1.0, 0.9, 0.8);
    } else {
      P('sph', bodyHex, 0, 0.85, 0, 1.25, 1.05, 1.5);
      P('sph', bellyHex, 0, 0.72, 0.25, 0.9, 0.75, 1.0);
      P('sph', bodyHex, 0, 1.65, 0.65, 1.05, 0.95, 0.95); // 머리
      P('sph', bellyHex, 0, 1.5, 1.08, 0.5, 0.38, 0.32);  // 주둥이
      if (type === 0 || type === 3) for (const sx of [-1, 1]) for (const fz of [-1, 1]) P('cyl', darkHex, sx * 0.38, 0.25, fz * 0.42, 0.3, 0.5, 0.3);
      else for (const sx of [-1, 1]) P('cone', darkHex, sx * 0.25, 0.18, 0.1, 0.18, 0.36, 0.18);
    }
    const eyeY = type === 2 ? 0.95 : 1.75, eyeZ = type === 2 ? 0.7 : 1.08, eyeX = type === 2 ? 0.32 : 0.26;
    for (const sx of [-1, 1]) {
      P('sph', '#ffffff', sx * eyeX, eyeY, eyeZ, 0.28, 0.32, 0.12, { r: 0.2 });
      P('sph', '#14141e', sx * eyeX, eyeY - 0.02, eyeZ + 0.06, 0.17, 0.2, 0.08, { r: 0.1 });
      P('sph', '#ffffff', sx * eyeX + 0.04, eyeY + 0.06, eyeZ + 0.1, 0.06, 0.06, 0.03, { r: 0.1, e: '#ffffff', ei: 1 });
      P('sph', '#ff9db5', sx * (eyeX + 0.17), eyeY - 0.2, eyeZ - 0.06, 0.16, 0.08, 0.05, { r: 0.6 });
    }
    // 귀/뿔/볏
    if (type === 0) for (const sx of [-1, 1]) P('cone', darkHex, sx * 0.3, 2.2, 0.55, 0.28, 0.55, 0.2).rotation.z = -sx * 0.25;
    if (type === 1) { P('cone', '#ffcc33', 0, 1.5, 1.35, 0.22, 0.35, 0.22).rotation.x = Math.PI / 2; for (const sx of [-1, 1]) { const w = P('sph', darkHex, sx * 0.75, 1.0, -0.05, 0.25, 0.7, 0.95); w.rotation.z = sx * 0.5; } }
    if (type === 2) for (const sx of [-1, 1]) P('sph', darkHex, sx * 0.4, 1.4, 0, 0.3, 0.45, 0.3);
    if (type === 3) { for (const sx of [-1, 1]) P('cone', '#f6e7b0', sx * 0.25, 2.25, 0.5, 0.16, 0.5, 0.16).rotation.x = -0.4; for (let i = 0; i < 4; i++) P('cone4', darkHex, 0, 1.45 - i * 0.12, 0.2 - i * 0.35, 0.22, 0.4, 0.22); }
    if (type !== 2) { const tl = P('cone', bodyHex, 0, 0.95, -0.95, 0.3, 0.9, 0.3); tl.rotation.x = -1.1; }
    // 고급 장식
    if (r >= 4) for (const sx of [-1, 1]) {
      const wing = new T.Mesh(M.geo.sph, M.mat(r >= 6 ? '#ffffff' : R.c, { r: 0.3, e: R.c, ei: 0.4, op: 0.85 }));
      wing.scale.set(0.12, 0.9, 1.3); wing.position.set(sx * 0.75, 1.5, -0.3); wing.rotation.z = sx * 0.7; inner.add(wing);
      wing.userData.wing = sx;
    }
    if (r === 5) for (const sx of [-1, 1]) P('cone', '#2a0d14', sx * 0.35, 2.3, 0.5, 0.15, 0.6, 0.15, { r: 0.3, e: '#ff2040', ei: 0.4 }).rotation.z = -sx * 0.4;
    if (r >= 6) {
      const halo = new T.Mesh(M.geo.torus, M.glowMat('#fff6c0', 0.95)); halo.scale.setScalar(0.9); halo.rotation.x = Math.PI / 2;
      halo.position.set(0, type === 2 ? 1.85 : 2.55, type === 2 ? 0 : 0.6); inner.add(halo);
    }
    if (r === 7) { // 왕관
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P('cone4', '#ffd84a', Math.cos(a) * 0.25, (type === 2 ? 1.55 : 2.25), (type === 2 ? 0 : 0.65) + Math.sin(a) * 0.25, 0.14, 0.32, 0.14, { r: 0.2, m: 0.8, e: '#ffb000', ei: 0.4 }); }
    }
    if (r >= 3) {
      const aura = new T.Mesh(M.geo.ring, M.glowMat(R.c, 0.75)); aura.rotation.x = -Math.PI / 2; aura.scale.setScalar(2.6); aura.position.y = 0.04; g.add(aura);
      g.userData.aura = aura;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: M.glowTex, color: R.c, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false }));
      sp.scale.set(4, 4, 1); sp.position.y = 1.2; g.add(sp);
    }
    const s = 0.62 + r * 0.07; inner.scale.setScalar(s);
    g.userData.inner = inner; g.userData.type = type;
    return g;
  };

  // ---------- 아바타 (블록 캐릭터) ----------
  M.faceTex = (style = 0) => M.canvasTex(128, 128, (g) => {
    g.fillStyle = '#f7d2a6'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#1b1b24';
    g.beginPath(); g.ellipse(42, 54, 8, 12, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(86, 54, 8, 12, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(45, 49, 3, 0, 7); g.fill(); g.beginPath(); g.arc(89, 49, 3, 0, 7); g.fill();
    g.strokeStyle = '#1b1b24'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath();
    if (style === 1) g.arc(64, 78, 14, 0.15 * Math.PI, 0.85 * Math.PI); else g.arc(64, 72, 20, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
    g.fillStyle = 'rgba(255,120,140,0.35)'; g.beginPath(); g.arc(28, 80, 9, 0, 7); g.fill(); g.beginPath(); g.arc(100, 80, 9, 0, 7); g.fill();
  });
  M.makeAvatar = (shirt, pants, hair, style = 0) => {
    const root = new T.Group();
    const skin = M.mat('#f7d2a6', { r: 0.7 }), sh = M.mat(shirt, { r: 0.65 }), pa = M.mat(pants, { r: 0.8 }), ha = M.mat(hair, { r: 0.8 });
    const mk = (mat, w, h, d, x, y, z, parent) => { const m = new T.Mesh(M.geo.box, mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; (parent || root).add(m); return m; };
    const pivot = (x, y, z) => { const p = new T.Group(); p.position.set(x, y, z); root.add(p); return p; };
    const legL = pivot(-0.26, 1.2, 0), legR = pivot(0.26, 1.2, 0);
    mk(pa, 0.48, 1.2, 0.52, 0, -0.6, 0, legL); mk(pa, 0.48, 1.2, 0.52, 0, -0.6, 0, legR);
    mk(M.mat('#2b2b33'), 0.5, 0.18, 0.6, 0, -1.12, 0.04, legL); mk(M.mat('#2b2b33'), 0.5, 0.18, 0.6, 0, -1.12, 0.04, legR);
    const torso = mk(sh, 1.04, 1.2, 0.56, 0, 1.8, 0);
    mk(M.mat(M.shade(shirt, 0.35)), 0.4, 0.4, 0.05, 0, 1.95, 0.29); // 로고
    const armL = pivot(-0.74, 2.32, 0), armR = pivot(0.74, 2.32, 0);
    mk(sh, 0.42, 0.5, 0.48, 0, -0.2, 0, armL); mk(sh, 0.42, 0.5, 0.48, 0, -0.2, 0, armR);
    mk(skin, 0.4, 0.66, 0.44, 0, -0.75, 0, armL); mk(skin, 0.4, 0.66, 0.44, 0, -0.75, 0, armR);
    const headP = pivot(0, 2.4, 0);
    const faceMat = new T.MeshStandardMaterial({ map: M.faceTex(style), roughness: 0.7 });
    const head = new T.Mesh(M.geo.box, [skin, skin, skin, skin, faceMat, skin]);
    head.scale.set(0.84, 0.84, 0.84); head.position.y = 0.46; head.castShadow = true; headP.add(head);
    const hairM = new T.Mesh(M.geo.box, ha); hairM.scale.set(0.92, 0.28, 0.92); hairM.position.set(0, 0.92, -0.02); headP.add(hairM);
    const hairB = new T.Mesh(M.geo.box, ha); hairB.scale.set(0.92, 0.6, 0.2); hairB.position.set(0, 0.62, -0.4); headP.add(hairB);
    const shadow = new T.Mesh(new T.CircleGeometry(0.9, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; root.add(shadow);
    const hold = new T.Group(); hold.position.set(0, 4.15, 0.1); root.add(hold);
    root.userData = { legL, legR, armL, armR, torso, headP, hold, shadow, phase: 0 };
    return root;
  };
  // 포즈: mode = 'idle' | 'run' | 'jump' | 'steal' | 'carry' | 'mill'
  M.poseAvatar = (av, mode, dt, spd, t, stealK, carrying) => {
    const u = av.userData;
    u.phase += dt * (mode === 'run' || mode === 'mill' ? Math.min(6 + spd * 0.35, 22) : 2);
    const s = Math.sin(u.phase);
    let lL = 0, lR = 0, aL = 0, aR = 0, lean = 0, bob = 0;
    if (mode === 'run' || mode === 'mill') { lL = s * 0.95; lR = -s * 0.95; aL = -s * 0.9; aR = s * 0.9; lean = 0.12; bob = Math.abs(Math.cos(u.phase)) * 0.16; }
    else if (mode === 'jump') { lL = -0.7; lR = 0.35; aL = -2.4; aR = -2.4; }
    else { aL = Math.sin(t * 1.6) * 0.05; aR = -aL; bob = Math.sin(t * 2) * 0.03; }
    if (mode === 'wave') { aR = -2.9; aL = 0.05; }
    else if (mode === 'dance') { const q = Math.sin(t * 8); aL = -1.6 + q * 0.9; aR = -1.6 - q * 0.9; lL = q * 0.45; lR = -q * 0.45; bob = Math.abs(q) * 0.25; lean = 0; }
    else if (mode === 'clap') { aL = aR = -1.35; }
    else if (mode === 'cheer') { const q = Math.abs(Math.sin(t * 6)); aL = aR = -2.9; bob = q * 0.45; lL = lR = -0.35 * q; }
    // ---- 유행 댄스 이모트 (원작 안무를 블록 캐릭터용으로 단순화한 동작) ----
    let Z = null; // 팔·다리 z(옆) 회전, 몸·머리 y/z 회전
    const D = G.DANCE && G.DANCE[mode];
    if (D) { const r = D(t); aL = r.aL ?? 0; aR = r.aR ?? 0; lL = r.lL ?? 0; lR = r.lR ?? 0; lean = r.lean ?? 0; bob = r.bob ?? 0; Z = r; }
    if (mode === 'steal') {
      const k = stealK; // 0~1
      if (k < 0.55) { const q = k / 0.55; aL = aR = -1.4 * q; lean = 0.55 * q; lL = lR = -0.4 * q; bob = -0.35 * q; }
      else { const q = (k - 0.55) / 0.45; aL = aR = -1.4 - 1.5 * q; lean = 0.55 * (1 - q); bob = -0.35 * (1 - q); }
    } else if (carrying) { aL = aR = -2.95; }
    const L = (a, b) => a + (b - a) * Math.min(1, dt * 14);
    u.legL.rotation.x = L(u.legL.rotation.x, lL); u.legR.rotation.x = L(u.legR.rotation.x, lR);
    u.armL.rotation.x = L(u.armL.rotation.x, aL); u.armR.rotation.x = L(u.armR.rotation.x, aR);
    u.armL.rotation.z = carrying || mode === 'steal' ? 0.18 : 0.05; u.armR.rotation.z = -u.armL.rotation.z;
    if (mode === 'wave') u.armR.rotation.z = -0.35 - Math.sin(t * 10) * 0.45;
    else if (mode === 'clap') { const c = Math.abs(Math.sin(t * 14)) * 0.5; u.armL.rotation.z = c; u.armR.rotation.z = -c; }
    else if (mode === 'dance') { u.torso.rotation.y = Math.sin(t * 4) * 0.35; u.headP.rotation.y = Math.sin(t * 4) * 0.3; }
    if (mode !== 'dance') { u.torso.rotation.y = 0; u.headP.rotation.y = 0; }
    u.legL.rotation.z = Z ? (Z.lLz ?? 0) : 0; u.legR.rotation.z = Z ? (Z.lRz ?? 0) : 0; u.headP.rotation.z = Z ? (Z.hz ?? 0) : 0;
    if (Z) { if (Z.aLz !== undefined) u.armL.rotation.z = Z.aLz; if (Z.aRz !== undefined) u.armR.rotation.z = Z.aRz; u.torso.rotation.y = Z.ty ?? 0; u.headP.rotation.y = Z.hy ?? (Z.ty ?? 0) * 0.8; }
    u.torso.rotation.x = L(u.torso.rotation.x, lean); u.headP.rotation.x = L(u.headP.rotation.x, lean * 0.6);
    u.torso.position.y = 1.8 + bob; u.headP.position.y = 2.4 + bob;
    u.armL.position.y = u.armR.position.y = 2.32 + bob;
    u.headP.position.z = u.armL.position.z = u.armR.position.z = Math.sin(u.torso.rotation.x) * 0.6;
  };
})();
