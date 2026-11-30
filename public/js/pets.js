// ===== 고퀄리티 펫 모델 (이름으로 종을 판단해 종별로 조립) =====
(function () {
  const T = THREE, M = G.M;
  const GEO = {
    s: new T.SphereGeometry(0.5, 32, 24), c: new T.ConeGeometry(0.5, 1, 24), cy: new T.CylinderGeometry(0.5, 0.5, 1, 20),
    cap: new T.CapsuleGeometry(0.5, 1, 8, 20), tor: new T.TorusGeometry(0.5, 0.12, 12, 40), half: new T.SphereGeometry(0.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    smile: new T.TorusGeometry(0.5, 0.09, 8, 24, Math.PI * 0.8), oct: new T.OctahedronGeometry(0.5, 0), ico: new T.IcosahedronGeometry(0.5, 1),
    box: new T.BoxGeometry(1, 1, 1), dode: new T.DodecahedronGeometry(0.5, 0)
  };
  // 날개막(삼각형)
  GEO.membrane = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1.6, 0.9, -0.2, 1.4, -0.4, -0.6, 0, 0, 0, 1.4, -0.4, -0.6, 0.7, -0.7, -0.5], 3)); g.computeVertexNormals(); return g; })();
  const cache = {};
  const PM = (col, o = {}) => {
    const k = col + JSON.stringify(o); if (cache[k]) return cache[k];
    const m = new T.MeshPhysicalMaterial({
      color: col, roughness: o.r ?? 0.48, metalness: o.m ?? 0, clearcoat: o.cc ?? 0.35, clearcoatRoughness: 0.35,
      sheen: o.fur ? 0.8 : 0, sheenColor: new T.Color(o.fur ? M.shade(col, 0.5) : '#000'), sheenRoughness: 0.6,
      emissive: new T.Color(o.e || '#000'), emissiveIntensity: o.ei ?? 1, transparent: !!o.op, opacity: o.op ?? 1,
      transmission: o.tr ?? 0, thickness: o.tr ? 1 : 0, side: o.ds ? T.DoubleSide : T.FrontSide, depthWrite: !o.op
    });
    return (cache[k] = m);
  };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  const has = (n, ...ks) => ks.some(k => n.includes(k));

  function kindOf(n) {
    if (has(n, '슬라임')) return 'slime';
    if (has(n, '골렘', '석상')) return 'golem';
    if (has(n, '세계수') && !has(n, '드래곤')) return 'tree';
    if (has(n, '버섯')) return 'mushroom';
    if (has(n, '해파리')) return 'jelly';
    if (has(n, '문어', '크라켄', '촉수')) return 'octo';
    if (has(n, '해마')) return 'seahorse';
    if (has(n, '고래')) return 'whale';
    if (has(n, '잉어', '아귀', '상어')) return 'fish';
    if (has(n, '전갈')) return 'scorp';
    if (has(n, '스카라브')) return 'beetle';
    if (n.endsWith('게')) return 'crab';
    if (has(n, '벌레')) return 'worm';
    if (has(n, '달팽이')) return 'snail';
    if (has(n, '거북')) return 'turtle';
    if (has(n, '개구리', '개굴')) return 'frog';
    if (has(n, '뱀', '장어')) return 'snake';
    if (has(n, '카멜레온', '도마뱀')) return 'lizard';
    if (has(n, '공룡', '티라노', '트리케라', '스테고')) return 'dino';
    if (has(n, '프테라')) return 'bird';
    if (has(n, '드래곤', '용', '룡', '레비아탄', '케찰코아틀')) return 'dragon';
    if (has(n, 'UFO')) return 'ufo';
    if (has(n, '새', '오리', '부엉', '올빼미', '펭귄', '피닉스', '매', '앵무', '두루미', '물총', '병아리')) return 'bird';
    if (has(n, '정령', '요정', '천사', '악마', '임프', '신관', '마법사', '샤먼', '세라핌', '이프리트', '픽시', '마왕', '외계인', '여왕', '병사', '거인', '타이탄', '파괴자', '갓', '우주신')) return 'spirit';
    return 'quad';
  }

  M.makePet = (z, r) => {
    const name = G.petName(z, r), h = hash(name), Z = G.ZONES[z], R = G.RAR[r];
    const g = new T.Group(), inner = new T.Group(); g.add(inner);
    const anim = [];
    // 색 정하기: 지역 색 + 이름 해시
    const zc = new T.Color(Z.ac), hs = {}; zc.getHSL(hs);
    const base = new T.Color().setHSL((hs.h + ((h % 100) / 100 - 0.5) * 0.35 + 1) % 1, 0.5 + (h % 7) * 0.04, 0.5 + ((h >> 3) % 5) * 0.03);
    let body = '#' + base.getHexString();
    const fixed = { 펭귄: '#2a2f3a', 상어: '#7a8a9a', 흑표범: '#2a2830', 북극: '#f4f8ff', 눈: '#f2f6ff', 설인: '#eef4ff', 순록: '#9a6a44', 곰: '#8a5a3a', 매머드: '#6a4428', 사슴: '#c88a52', 여우: '#f08a3a', 다람쥐: '#c07a3a', 토끼: '#f4ece4', 개구리: '#5ac85a', 개굴: '#5ac85a', 원숭이: '#9a6a44', 고릴라: '#3a3438', 낙타: '#d8b07a', 표범: '#f0b24a', 잉어: '#ff8a3a', 오리: '#fff6e0', 학: '#ffffff', 두루미: '#ffffff', 유니콘: '#ffffff', 너구리: '#8a6a50', 수달: '#7a5236' };
    for (const k in fixed) if (name.includes(k)) { body = fixed[k]; break; }
    if (r >= 6) body = '#' + new T.Color(body).lerp(new T.Color(R.c), 0.35).getHexString();
    const fur = !['slime', 'jelly', 'golem', 'fish', 'octo', 'seahorse', 'whale', 'beetle', 'crab', 'snake', 'lizard', 'turtle', 'frog', 'ufo'].includes(kindOf(name));
    const glow = r >= 4 ? { e: R.c, ei: 0.08 + (r - 4) * 0.05 } : {};
    const mB = PM(body, { fur, ...glow }), mL = PM(M.shade(body, 0.5), { fur }), mD = PM(M.shade(body, -0.35), { fur });
    const acc = '#' + new T.Color().setHSL((hs.h + 0.5) % 1, 0.75, 0.6).getHexString(), mA = PM(acc, { r: 0.35 });
    const mPink = PM('#ffadc6'), mWhite = PM('#ffffff', { r: 0.2, cc: 0.8 }), mBlack = PM('#16161e', { r: 0.15, cc: 1 }), mGold = PM('#ffcf3a', { m: 0.85, r: 0.22, e: '#7a5200', ei: 0.3 });
    const P = (par, geo, mat, p, s, rt) => { const m = new T.Mesh(GEO[geo], mat); m.position.set(p[0], p[1], p[2]); if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]); if (rt) m.rotation.set(rt[0], rt[1], rt[2]); m.castShadow = true; par.add(m); return m; };
    const grp = (par, p) => { const q = new T.Group(); q.position.set(p[0], p[1], p[2]); par.add(q); return q; };
    const iris = '#' + new T.Color().setHSL((h % 360) / 360, 0.7, 0.45).getHexString();
    // 큰 눈 (흰자-홍채-동공-하이라이트 2개)
    const eyes = (par, x, y, zz, s, opt = {}) => {
      for (const sx of [-1, 1]) {
        const e = grp(par, [sx * x, y, zz]); e.rotation.y = sx * (opt.out ?? 0.25);
        P(e, 's', mWhite, [0, 0, 0], [s, s * 1.12, s * 0.7]);
        P(e, 's', PM(opt.iris || iris, { r: 0.2, cc: 1, e: r >= 5 ? R.c : '#000', ei: 0.4 }), [0, -s * 0.05, s * 0.28], [s * 0.72, s * 0.8, s * 0.2]);
        P(e, 's', mBlack, [0, -s * 0.05, s * 0.36], [s * 0.42, s * 0.5, s * 0.1]);
        P(e, 's', PM('#ffffff', { e: '#ffffff', ei: 1 }), [s * 0.16, s * 0.18, s * 0.42], s * 0.2);
        P(e, 's', PM('#ffffff', { e: '#ffffff', ei: 1 }), [-s * 0.14, -s * 0.2, s * 0.4], s * 0.09);
        anim.push({ o: e, k: 'blink', ph: h % 7 });
      }
    };
    const smile = (par, y, zz, w) => { const m = P(par, 'smile', PM('#3a1a22'), [0, y, zz], [w, w, w]); m.rotation.z = Math.PI + Math.PI * 0.1; return m; };
    const cheeks = (par, x, y, zz, s = 0.17) => { for (const sx of [-1, 1]) P(par, 's', PM('#ff8fb0', { op: 0.75 }), [sx * x, y, zz], [s, s * 0.6, s * 0.3]); };
    const wings = (par, y, zz, s, mat, feather) => { for (const sx of [-1, 1]) { const w = grp(par, [sx * 0.55 * s, y, zz]); if (feather) for (let i = 0; i < 4; i++) P(w, 's', mat, [sx * (0.25 + i * 0.28) * s, -i * 0.12 * s, -i * 0.1 * s], [0.18 * s, (0.9 - i * 0.12) * s, (0.5 - i * 0.05) * s], [0, 0, sx * (0.6 + i * 0.25)]); else { const m = new T.Mesh(GEO.membrane, mat); m.scale.set(sx * s, s, s); w.add(m); } w.userData.wing = sx; anim.push({ o: w, k: 'wing', sx }); } };
    const k = kindOf(name);

    // ---------- 종별 조립 ----------
    if (k === 'quad') {
      const big = has(name, '곰', '고릴라', '매머드', '코뿔소', '설인', '바다코끼리', '타이탄', '킹') ? 1.15 : 1;
      const b = grp(inner, [0, 0, 0]); b.scale.setScalar(big);
      P(b, 'cap', mB, [0, 1.05, 0], [1.25, 0.75, 1.15], [Math.PI / 2, 0, 0]);
      P(b, 's', mL, [0, 0.88, 0.35], [1.0, 0.75, 1.3]);
      const hd = grp(b, [0, 1.85, 0.95]);
      P(hd, 's', mB, [0, 0, 0], [1.25, 1.12, 1.1]);
      const longSnout = has(name, '여우', '늑대', '사슴', '순록', '낙타', '유니콘', '페넥', '구미호');
      P(hd, 's', mL, [0, -0.2, 0.5], longSnout ? [0.55, 0.42, 0.7] : [0.62, 0.45, 0.48]);
      P(hd, 's', mBlack, [0, -0.08, longSnout ? 0.85 : 0.72], [0.18, 0.13, 0.12]);
      eyes(hd, 0.3, 0.12, 0.42, 0.3);
      smile(hd, -0.32, 0.68, 0.12); cheeks(hd, 0.45, -0.1, 0.38);
      // 귀
      if (has(name, '토끼')) for (const sx of [-1, 1]) { const e = P(hd, 's', mB, [sx * 0.25, 0.85, -0.1], [0.24, 0.95, 0.14], [-0.2, 0, -sx * 0.15]); P(hd, 's', mPink, [sx * 0.25, 0.85, -0.03], [0.14, 0.75, 0.08], [-0.2, 0, -sx * 0.15]); }
      else if (has(name, '곰', '너구리', '쥐', '수달', '바다표범', '코뿔소', '매머드', '고릴라', '설인', '원숭이')) for (const sx of [-1, 1]) { P(hd, 's', mB, [sx * 0.55, 0.45, -0.1], 0.36); P(hd, 's', mPink, [sx * 0.55, 0.45, -0.02], [0.2, 0.2, 0.12]); }
      else { const big2 = has(name, '페넥') ? 1.7 : 1; for (const sx of [-1, 1]) { P(hd, 'c', mB, [sx * 0.38, 0.62 * big2, -0.05], [0.42 * big2, 0.6 * big2, 0.2], [0, 0, -sx * 0.32]); P(hd, 'c', mPink, [sx * 0.37, 0.58 * big2, 0.02], [0.24 * big2, 0.42 * big2, 0.1], [0, 0, -sx * 0.32]); } }
      // 다리
      for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { P(b, 'cap', mB, [sx * 0.45, 0.38, sz * 0.5], [0.34, 0.3, 0.34]); P(b, 's', mL, [sx * 0.45, 0.1, sz * 0.5 + 0.08], [0.38, 0.2, 0.44]); }
      // 꼬리
      const tail = grp(b, [0, 1.15, -0.95]); anim.push({ o: tail, k: 'tail' });
      if (has(name, '구미호')) for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.28; const t2 = grp(tail, [0, 0, 0]); t2.rotation.set(-0.7, 0, a); P(t2, 's', i % 2 ? mB : mL, [0, 0.75, 0], [0.4, 1.3, 0.4]); P(t2, 's', mWhite, [0, 1.35, 0], 0.32); }
      else if (has(name, '다람쥐', '여우', '페넥', '늑대', '너구리')) { P(tail, 's', mB, [0, 0.6, -0.35], [0.65, 1.3, 0.6], [-0.5, 0, 0]); P(tail, 's', has(name, '너구리') ? mD : mWhite, [0, 1.2, -0.55], 0.42); }
      else if (has(name, '표범', '고양이', '냥', '사자', '쥐', '원숭이')) { P(tail, 'cap', mB, [0, 0.45, -0.3], [0.18, 0.7, 0.18], [-0.7, 0, 0]); P(tail, 's', has(name, '사자') ? mD : mB, [0, 0.85, -0.7], 0.26); if (has(name, '번개')) P(tail, 'oct', PM('#fff36a', { e: '#ffd000', ei: 1.4 }), [0, 1.0, -0.85], [0.35, 0.6, 0.12]); }
      else P(tail, 's', mB, [0, 0.1, -0.1], 0.38);
      // 특징
      if (has(name, '사슴', '순록')) for (const sx of [-1, 1]) { const a = grp(hd, [sx * 0.3, 0.55, -0.1]); a.rotation.z = -sx * 0.3; P(a, 'cy', PM('#e8d4a8'), [0, 0.4, 0], [0.09, 0.8, 0.09]); P(a, 'cy', PM('#e8d4a8'), [sx * 0.18, 0.6, 0], [0.07, 0.45, 0.07], [0, 0, -sx * 0.8]); P(a, 'cy', PM('#e8d4a8'), [-sx * 0.12, 0.72, 0], [0.06, 0.35, 0.06], [0, 0, sx * 0.6]); }
      if (has(name, '유니콘')) { const hn = P(hd, 'c', mGold, [0, 0.75, 0.35], [0.18, 0.9, 0.18], [0.4, 0, 0]); for (let i = 0; i < 6; i++) P(hd, 's', PM(['#ff9ad5', '#9ad5ff', '#d59aff'][i % 3]), [0, 0.45 - i * 0.12, -0.45 - i * 0.05], [0.3, 0.24, 0.3]); }
      if (has(name, '코뿔소')) P(hd, 'c', PM('#efe2c4'), [0, 0.15, 0.85], [0.26, 0.7, 0.26], [0.5, 0, 0]);
      if (has(name, '낙타')) { P(b, 's', mB, [0, 1.75, 0.25], [0.6, 0.55, 0.55]); P(b, 's', mB, [0, 1.75, -0.4], [0.6, 0.55, 0.55]); }
      if (has(name, '매머드', '바다코끼리')) for (const sx of [-1, 1]) P(hd, 'c', PM('#fff6e0', { cc: 0.8 }), [sx * 0.25, -0.55, 0.6], [0.12, 0.7, 0.12], [2.6, 0, -sx * 0.3]);
      if (has(name, '매머드')) for (let i = 0; i < 4; i++) P(hd, 's', mB, [0, -0.35 - i * 0.18, 0.78 + i * 0.05], 0.26 - i * 0.03);
      if (has(name, '사자')) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; P(hd, 's', PM(has(name, '수호') ? '#d89a3a' : M.shade(body, -0.25), { fur: true }), [Math.cos(a) * 0.62, Math.sin(a) * 0.55, -0.15], 0.42); }
      if (has(name, '표범')) for (let i = 0; i < 12; i++) P(b, 's', mD, [((h >> i) % 3 - 1) * 0.45, 1.25 + ((h >> (i + 2)) % 3) * 0.15, -0.6 + i * 0.12], [0.16, 0.06, 0.16]);
      if (has(name, '스핑크스')) { P(hd, 'box', PM('#2a5ad8'), [0, 0.1, -0.3], [1.35, 0.9, 0.5]); for (let i = 0; i < 5; i++) P(hd, 'box', mGold, [0, 0.45 - i * 0.18, -0.3], [1.38, 0.06, 0.52]); }
      if (has(name, '그리핀')) { P(hd, 'c', mGold, [0, -0.15, 0.75], [0.3, 0.5, 0.3], [Math.PI / 2, 0, 0]); wings(b, 1.6, -0.2, 1.1, PM('#f2e6c8', { fur: true }), true); }
      if (has(name, '이끼')) for (let i = 0; i < 7; i++) P(b, 's', PM('#4a8a3a', { fur: true }), [((h >> i) % 5 - 2) * 0.3, 1.75, -0.5 + i * 0.15], 0.3);
      if (has(name, '털', '설인', '북극곰왕')) for (let i = 0; i < 10; i++) P(b, 's', PM(M.shade(body, 0.1), { fur: true }), [((h >> i) % 5 - 2) * 0.28, 1.55 + (i % 2) * 0.12, -0.7 + i * 0.13], 0.32);
    } else if (k === 'bird') {
      const peng = has(name, '펭귄'), crane = has(name, '두루미', '학'), owl = has(name, '부엉', '올빼미'), fire = has(name, '피닉스', '불새'), ptero = has(name, '프테라');
      const bd = grp(inner, [0, 0, 0]);
      P(bd, 's', mB, [0, peng ? 1.3 : 1.15, 0], peng ? [1.3, 1.7, 1.15] : [1.35, 1.3, 1.45]);
      P(bd, 's', peng ? mWhite : mL, [0, peng ? 1.15 : 1.0, 0.35], peng ? [1.0, 1.4, 0.8] : [1.0, 0.95, 0.9]);
      const neck = crane ? 1.1 : 0;
      if (crane) P(bd, 'cy', mB, [0, 2.0, 0.45], [0.28, 1.3, 0.28], [0.25, 0, 0]);
      const hd = grp(bd, [0, (peng ? 2.35 : 2.0) + neck, crane ? 0.7 : 0.35]);
      P(hd, 's', mB, [0, 0, 0], owl ? [1.35, 1.15, 1.1] : 1.05);
      if (owl) { P(hd, 's', mL, [0, 0, 0.32], [1.1, 0.95, 0.6]); for (const sx of [-1, 1]) P(hd, 'c', mB, [sx * 0.45, 0.6, 0], [0.25, 0.5, 0.2], [0, 0, -sx * 0.4]); }
      const bk = has(name, '오리') ? PM('#ffb020') : ptero ? mD : PM('#ffa52a');
      if (has(name, '오리')) P(hd, 's', bk, [0, -0.12, 0.58], [0.5, 0.16, 0.45]);
      else P(hd, 'c', bk, [0, -0.08, ptero ? 0.85 : 0.6], ptero ? [0.24, 1.1, 0.22] : [0.22, 0.38, 0.2], [Math.PI / 2, 0, 0]);
      if (ptero) P(hd, 'c', mD, [0, 0.25, -0.6], [0.16, 0.9, 0.3], [-Math.PI / 2 - 0.3, 0, 0]);
      eyes(hd, owl ? 0.3 : 0.24, 0.12, owl ? 0.45 : 0.38, owl ? 0.36 : 0.26, { out: 0.35 });
      cheeks(hd, 0.36, -0.12, 0.38, 0.13);
      if (crane) P(hd, 's', PM('#ff2a3a'), [0, 0.45, 0], [0.3, 0.12, 0.3]);
      if (has(name, '앵무', '피닉스', '불새', '매', '천둥', '폭풍', '참새')) for (let i = 0; i < 3; i++) P(hd, 'c', fire ? PM('#ff6a1a', { e: '#ff4a00', ei: 1.5 }) : mA, [0, 0.55 + i * 0.05, -0.15 - i * 0.12], [0.12, 0.55 - i * 0.08, 0.12], [-0.4 - i * 0.25, 0, 0]);
      wings(bd, peng ? 1.6 : 1.35, -0.05, 1.2, peng ? mB : PM(M.shade(body, -0.12), { fur: true }), !ptero);
      if (ptero) for (const w of bd.children) if (w.userData.wing) w.scale.setScalar(1.4);
      const tl = grp(bd, [0, 1.0, -0.7]); anim.push({ o: tl, k: 'tail' });
      const tm = fire ? PM('#ff7a1a', { e: '#ff5000', ei: 1.6 }) : PM(M.shade(body, -0.15), { fur: true });
      for (let i = 0; i < (fire ? 7 : 4); i++) { const a = (i - (fire ? 3 : 1.5)) * 0.25; P(tl, fire ? 'c' : 's', tm, [Math.sin(a) * 0.3, 0.1, -0.3], fire ? [0.25, 1.4, 0.25] : [0.22, 0.12, 0.8], fire ? [-1.9, 0, a] : [0.3, a, 0]); }
      const legH = crane ? 1.0 : 0.3;
      for (const sx of [-1, 1]) { P(bd, 'cy', PM('#ffa52a'), [sx * 0.3, legH / 2, 0.1], [0.08, legH + 0.2, 0.08]); P(bd, 's', PM('#ffa52a'), [sx * 0.3, 0.06, 0.25], [0.28, 0.1, 0.38]); }
      if (crane) { bd.children[0].position.y += 0.7; bd.children[1].position.y += 0.7; }
    } else if (k === 'dragon' || k === 'dino' || k === 'lizard' || k === 'snake' || k === 'turtle' || k === 'frog') {
      const sea = has(name, '레비아탄'), feather = has(name, '케찰코아틀');
      if (k === 'snake' || sea || feather) {
        const elec = has(name, '전기');
        for (let i = 0; i < 9; i++) { const a = i * 0.7; P(inner, 's', i % 2 ? mB : mL, [Math.sin(a) * 0.8, 0.5 + i * 0.16, -1.0 + i * 0.22], 0.85 - i * 0.03); }
        const hd = grp(inner, [Math.sin(9 * 0.7) * 0.8, 2.1, 1.2]);
        P(hd, 's', mB, [0, 0, 0], [1.0, 0.8, 1.2]); P(hd, 's', mL, [0, -0.2, 0.4], [0.7, 0.4, 0.7]);
        eyes(hd, 0.28, 0.18, 0.45, 0.26); smile(hd, -0.22, 0.62, 0.14);
        if (sea || feather) for (const sx of [-1, 1]) P(hd, 'c', sea ? mGold : mA, [sx * 0.3, 0.45, -0.3], [0.14, 0.6, 0.14], [-0.6, 0, -sx * 0.3]);
        if (feather) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.35; P(hd, 'c', PM(['#3ad88a', '#ffcf3a', '#ff5a5a'][i % 3]), [Math.sin(a) * 0.5, 0.3, -0.4], [0.12, 0.9, 0.12], [-0.9, 0, a]); }
        if (sea) for (let i = 0; i < 5; i++) P(inner, 'c', PM('#5ad8ff', { e: '#2ab8ff', ei: 0.5 }), [Math.sin(i * 1.4) * 0.8, 1.0 + i * 0.32, -0.6 + i * 0.44], [0.15, 0.5, 0.25]);
        if (elec) for (let i = 0; i < 4; i++) P(inner, 'oct', PM('#fff36a', { e: '#ffd000', ei: 1.6 }), [Math.sin(i * 1.4) * 0.8, 0.9 + i * 0.35, -0.7 + i * 0.5], [0.2, 0.4, 0.06]);
      } else if (k === 'turtle') {
        P(inner, 's', PM(M.shade(body, -0.1), { cc: 0.9 }), [0, 0.75, 0], [1.9, 1.3, 2.0]);
        for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI * 2; P(inner, 'dode', PM(M.shade(body, 0.25), { cc: 0.9 }), i === 6 ? [0, 1.4, 0] : [Math.cos(a) * 0.55, 1.2, Math.sin(a) * 0.65], [0.55, 0.2, 0.55]); }
        P(inner, 'cy', PM('#f2dca0'), [0, 0.45, 0], [1.95, 0.15, 2.05]);
        const hd = grp(inner, [0, 0.85, 1.15]); P(hd, 's', PM('#8ad870'), [0, 0, 0], [0.75, 0.68, 0.75]); eyes(hd, 0.2, 0.12, 0.3, 0.2); smile(hd, -0.15, 0.36, 0.1);
        for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) P(inner, 's', PM('#8ad870'), [sx * 0.85, 0.35, sz * 0.75], [0.5, 0.25, 0.4], [0, sx * 0.5, 0]);
        if (has(name, '연꽃')) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P(inner, 's', PM('#ffb6d8'), [Math.cos(a) * 0.25, 1.65, Math.sin(a) * 0.25], [0.25, 0.12, 0.45], [0, -a, 0.4]); }
      } else if (k === 'frog') {
        P(inner, 's', mB, [0, 0.8, 0], [1.7, 1.25, 1.5]); P(inner, 's', mL, [0, 0.65, 0.35], [1.3, 0.9, 1.0]);
        for (const sx of [-1, 1]) { P(inner, 's', mB, [sx * 0.42, 1.45, 0.4], 0.6); }
        eyes(inner, 0.42, 1.55, 0.58, 0.42, { out: 0.15 });
        const sm = smile(inner, 0.9, 0.78, 0.38); sm.scale.z = 0.3;
        cheeks(inner, 0.6, 0.95, 0.65);
        for (const sx of [-1, 1]) { P(inner, 's', mB, [sx * 0.75, 0.35, -0.2], [0.6, 0.35, 0.9]); P(inner, 's', mL, [sx * 0.6, 0.08, 0.6], [0.45, 0.12, 0.4]); }
        if (has(name, '독')) for (let i = 0; i < 8; i++) P(inner, 's', PM('#1a1a2a'), [((h >> i) % 5 - 2) * 0.3, 1.2 + (i % 2) * 0.15, -0.4 + (i % 4) * 0.15], [0.2, 0.08, 0.2]);
      } else {
        // 드래곤 / 공룡 / 도마뱀
        const upright = has(name, '티라노', '아기공룡');
        const bd = grp(inner, [0, 0, 0]);
        P(bd, 's', mB, [0, upright ? 1.25 : 0.95, 0], upright ? [1.3, 1.6, 1.35] : [1.3, 1.0, 1.9]);
        P(bd, 's', mL, [0, upright ? 1.1 : 0.8, 0.35], upright ? [1.0, 1.3, 0.9] : [1.0, 0.7, 1.4]);
        const hd = grp(bd, upright ? [0, 2.35, 0.5] : [0, 1.55, 1.25]);
        P(hd, 's', mB, [0, 0, 0], [1.1, 0.95, 1.1]); P(hd, 's', mL, [0, -0.22, 0.48], [0.72, 0.42, 0.65]);
        for (const sx of [-1, 1]) P(hd, 's', mBlack, [sx * 0.14, -0.1, 0.8], 0.07);
        eyes(hd, 0.3, 0.15, 0.4, 0.28); smile(hd, -0.32, 0.72, 0.14); cheeks(hd, 0.42, -0.1, 0.42, 0.14);
        if (k === 'dragon') { for (const sx of [-1, 1]) { P(hd, 'c', PM('#f6e6c0', { cc: 0.8 }), [sx * 0.3, 0.55, -0.2], [0.15, 0.6, 0.15], [-0.5, 0, -sx * 0.25]); } wings(bd, 1.6, -0.3, 0.8, PM(M.shade(body, -0.25), { ds: true, op: 0.95, e: acc, ei: 0.15 })); }
        if (has(name, '트리케라')) { P(hd, 'cy', PM(acc), [0, 0.2, -0.35], [1.4, 0.12, 1.2], [Math.PI / 2 - 0.4, 0, 0]); for (const p of [[-0.3, 0.45], [0.3, 0.45], [0, -0.05]]) P(hd, 'c', PM('#fff2d6'), [p[0], p[1], 0.35 + (p[1] < 0 ? 0.55 : 0)], [0.13, 0.55, 0.13], [0.8, 0, 0]); }
        if (has(name, '스테고')) for (let i = 0; i < 6; i++) P(bd, 'c', PM(acc), [0, 1.55 + Math.sin(i * 0.6) * 0.1, 0.7 - i * 0.3], [0.12, 0.6, 0.45], [0, 0, 0]);
        if (has(name, '티라노')) for (const sx of [-1, 1]) P(bd, 'cap', mB, [sx * 0.55, 1.5, 0.55], [0.12, 0.2, 0.12], [-0.9, 0, 0]);
        if (has(name, '카멜레온')) { const t = P(bd, 'tor', mB, [0, 0.8, -1.15], [0.6, 0.6, 1.6], [0, Math.PI / 2, 0]); }
        else { const tl = grp(bd, [0, upright ? 0.8 : 0.85, upright ? -0.6 : -0.9]); anim.push({ o: tl, k: 'tail' }); for (let i = 0; i < 5; i++) P(tl, 's', i % 2 ? mB : mD, [0, -i * 0.05, -i * 0.35], 0.6 - i * 0.1); }
        if (k === 'dragon' || has(name, '공룡')) for (let i = 0; i < 5; i++) P(bd, 'c', PM(acc), [0, (upright ? 2.0 : 1.48) - i * 0.06, 0.55 - i * 0.35], [0.12, 0.35, 0.18]);
        for (const [sx, sz] of upright ? [[-1, 0], [1, 0]] : [[-1, 0.6], [1, 0.6], [-1, -0.6], [1, -0.6]]) { P(bd, 'cap', mB, [sx * 0.55, 0.35, sz], [0.36, 0.3, 0.36]); P(bd, 's', mL, [sx * 0.55, 0.08, sz + 0.12], [0.4, 0.15, 0.5]); }
        if (has(name, '불', '화산', '용암', '마그마')) for (let i = 0; i < 4; i++) P(bd, 'c', PM('#ff7a1a', { e: '#ff4a00', ei: 1.5 }), [0, 1.6, 0.3 - i * 0.35], [0.14, 0.45, 0.14]);
      }
    } else if (k === 'fish' || k === 'whale' || k === 'seahorse') {
      inner.position.y = 0.6;
      if (k === 'seahorse') {
        for (let i = 0; i < 7; i++) P(inner, 's', i % 2 ? mB : mL, [0, 1.8 - i * 0.24, Math.sin(i * 0.7) * 0.25], 0.9 - i * 0.08);
        P(inner, 'tor', mB, [0, 0.15, -0.1], [0.5, 0.5, 1.5], [0, Math.PI / 2, 0]);
        const hd = grp(inner, [0, 2.3, 0.15]); P(hd, 's', mB, [0, 0, 0], 0.85); P(hd, 'cy', mB, [0, -0.1, 0.55], [0.22, 0.6, 0.22], [Math.PI / 2, 0, 0]);
        eyes(hd, 0.25, 0.12, 0.3, 0.24); for (let i = 0; i < 3; i++) P(hd, 'c', mA, [0, 0.45 - i * 0.1, -0.3 - i * 0.12], [0.1, 0.4, 0.1], [-0.7, 0, 0]);
        anim.push({ o: inner, k: 'float' });
      } else {
        const L = k === 'whale' ? 2.6 : 1.9, angler = has(name, '아귀'), shark = has(name, '상어');
        P(inner, 's', mB, [0, 1.0, 0], [1.3, 1.25, L]); P(inner, 's', mL, [0, 0.75, 0.2], [1.0, 0.8, L * 0.85]);
        eyes(inner, 0.48, 1.25, L * 0.36, 0.32, { out: 0.6 });
        smile(inner, 0.8, L * 0.46, angler ? 0.32 : 0.16);
        if (angler || shark) for (let i = 0; i < 6; i++) P(inner, 'c', mWhite, [(i - 2.5) * 0.12, angler ? 0.76 : 0.82, L * 0.48], [0.07, 0.16, 0.07], [Math.PI, 0, 0]);
        const tl = grp(inner, [0, 1.0, -L / 2]); anim.push({ o: tl, k: 'fin' });
        for (const sy of [-1, 1]) P(tl, 'c', mD, [0, sy * 0.3, -0.4], [0.12, 0.9, 0.6], [sy * 0.9 - (sy > 0 ? 0 : 0), 0, 0]);
        P(inner, 'c', mD, [0, 1.7, -0.1], shark ? [0.15, 0.9, 0.7] : [0.1, 0.5, 0.8], [-0.3, 0, 0]);
        for (const sx of [-1, 1]) { const f = grp(inner, [sx * 0.62, 0.8, 0.2]); P(f, 's', mD, [sx * 0.2, 0, 0], [0.5, 0.08, 0.35]); anim.push({ o: f, k: 'wing', sx }); }
        if (angler) { P(inner, 'cy', mD, [0, 1.9, 0.6], [0.05, 0.8, 0.05], [0.6, 0, 0]); P(inner, 's', PM('#fff7a0', { e: '#fff070', ei: 2 }), [0, 2.25, 1.0], 0.26); }
        if (has(name, '잉어')) for (let i = 0; i < 6; i++) P(inner, 's', PM('#ffffff'), [((h >> i) % 3 - 1) * 0.4, 1.4, -0.6 + i * 0.25], [0.3, 0.08, 0.3]);
        if (k === 'whale') { P(inner, 's', PM('#9adfff', { op: 0.7, e: '#5ac8ff', ei: 0.5 }), [0, 2.1, 0.5], [0.25, 0.7, 0.25]); for (let i = 0; i < 20; i++) P(inner, 's', PM('#ffffff', { e: '#c8b8ff', ei: 1.5 }), [((h >> i) % 7 - 3) * 0.17, 1.3 + ((h >> (i + 1)) % 5) * 0.12, ((h >> (i + 3)) % 9 - 4) * 0.25], 0.05); }
        anim.push({ o: inner, k: 'float' });
      }
    } else if (k === 'jelly' || k === 'octo') {
      inner.position.y = 0.5;
      const jelly = k === 'jelly';
      const mm = jelly ? PM(body, { op: 0.62, e: body, ei: 0.45, cc: 1, r: 0.1 }) : mB;
      P(inner, jelly ? 'half' : 's', mm, [0, jelly ? 1.4 : 1.6, 0], jelly ? [1.8, 1.6, 1.8] : [1.6, 1.5, 1.5]);
      if (jelly) P(inner, 's', PM('#ffffff', { e: body, ei: 1.2, op: 0.8 }), [0, 1.6, 0], 0.6);
      eyes(inner, 0.32, jelly ? 1.75 : 1.65, jelly ? 0.8 : 0.68, 0.3); smile(inner, jelly ? 1.5 : 1.35, jelly ? 0.86 : 0.72, 0.14); cheeks(inner, 0.5, 1.5, 0.7);
      const n = jelly ? 7 : 8;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, t2 = grp(inner, [Math.cos(a) * 0.55, jelly ? 1.35 : 1.0, Math.sin(a) * 0.55]);
        for (let j = 0; j < 5; j++) P(t2, 's', jelly ? mm : (j % 2 ? mB : mL), [Math.cos(a) * j * (jelly ? 0.02 : 0.12), -j * 0.24, Math.sin(a) * j * (jelly ? 0.02 : 0.12)], (jelly ? 0.14 : 0.32) - j * 0.03);
        anim.push({ o: t2, k: 'tent', ph: i });
      }
      if (has(name, '크라켄')) for (const sx of [-1, 1]) P(inner, 'c', mGold, [sx * 0.4, 2.4, 0], [0.14, 0.5, 0.14], [0, 0, -sx * 0.3]);
      anim.push({ o: inner, k: 'float' });
    } else if (k === 'slime') {
      const dark = has(name, '블랙홀');
      const mm = PM(dark ? '#1a1030' : body, { op: 0.7, cc: 1, r: 0.05, e: dark ? '#6a3aff' : body, ei: 0.25 });
      P(inner, 's', mm, [0, 0.85, 0], [1.9, 1.6, 1.8]);
      P(inner, 'ico', PM(dark ? '#000' : M.shade(body, 0.3), { e: dark ? '#b07aff' : body, ei: 0.8 }), [0, 0.8, -0.1], 0.6);
      P(inner, 's', PM('#ffffff', { op: 0.6, e: '#fff', ei: 0.6 }), [-0.45, 1.35, 0.55], [0.35, 0.22, 0.15]);
      eyes(inner, 0.32, 1.05, 0.78, 0.3); smile(inner, 0.72, 0.86, 0.16); cheeks(inner, 0.6, 0.85, 0.78);
      if (dark) { const ring = P(inner, 'tor', PM('#c08aff', { e: '#a060ff', ei: 1.5 }), [0, 0.85, 0], [2.6, 2.6, 0.4], [Math.PI / 2.4, 0, 0]); anim.push({ o: ring, k: 'spin' }); }
      anim.push({ o: inner, k: 'squish' });
    } else if (k === 'golem') {
      const stone = PM(has(name, '용암', '마그마') ? '#3a2622' : '#9a948a', { r: 0.85, cc: 0 }), crack = PM(has(name, '용암', '마그마') ? '#ff6a1a' : acc, { e: has(name, '용암', '마그마') ? '#ff5000' : acc, ei: 1.6 });
      P(inner, 'dode', stone, [0, 1.3, 0], [1.7, 1.5, 1.3]);
      P(inner, 'dode', stone, [0, 2.35, 0.2], [1.0, 0.9, 0.9]);
      for (const sx of [-1, 1]) { P(inner, 'dode', stone, [sx * 1.0, 1.2, 0.1], [0.6, 1.0, 0.6]); P(inner, 'dode', stone, [sx * 0.45, 0.35, 0], [0.6, 0.7, 0.6]); }
      for (let i = 0; i < 4; i++) P(inner, 'box', crack, [((h >> i) % 3 - 1) * 0.35, 1.0 + i * 0.25, 0.62], [0.06, 0.35, 0.04], [0, 0, ((h >> i) % 3 - 1) * 0.5]);
      for (const sx of [-1, 1]) P(inner, 's', PM('#ffffff', { e: crack.emissive.getStyle(), ei: 2 }), [sx * 0.2, 2.4, 0.62], [0.16, 0.12, 0.06]);
      if (has(name, '망치', '천둥')) P(inner, 'box', PM('#8a93a8', { m: 0.8, r: 0.3 }), [1.2, 1.9, 0.3], [0.5, 0.8, 0.5]);
    } else if (k === 'tree') {
      P(inner, 'cy', PM('#7a5232', { r: 0.8 }), [0, 0.9, 0], [0.9, 1.8, 0.9]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P(inner, 's', PM(['#4fae3a', '#6fce4a', '#3a8e2a'][i % 3], { fur: true, e: r >= 6 ? R.c : '#000', ei: 0.15 }), [Math.cos(a) * 0.7, 2.3 + (i % 2) * 0.3, Math.sin(a) * 0.7], 1.0); }
      P(inner, 's', PM('#5fbe42', { fur: true }), [0, 2.9, 0], 1.2);
      eyes(inner, 0.22, 1.25, 0.43, 0.22); smile(inner, 0.95, 0.46, 0.12);
      for (let i = 0; i < 6; i++) P(inner, 's', PM('#ffd84a', { e: '#ffb000', ei: 1.4 }), [Math.cos(i) * 1.1, 2.2 + (i % 3) * 0.4, Math.sin(i) * 1.1], 0.14);
    } else if (k === 'mushroom') {
      P(inner, 'cap', PM('#f6ead6'), [0, 0.75, 0], [0.9, 0.55, 0.9]);
      P(inner, 'half', PM(body, { e: body, ei: 0.25, cc: 0.8 }), [0, 1.35, 0], [2.0, 1.4, 2.0]);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; P(inner, 's', PM('#ffffff', { e: '#ffffff', ei: 0.3 }), [Math.cos(a) * 0.6, 1.75, Math.sin(a) * 0.6], [0.22, 0.1, 0.22]); }
      eyes(inner, 0.2, 0.9, 0.42, 0.2); smile(inner, 0.62, 0.45, 0.1); cheeks(inner, 0.32, 0.72, 0.42, 0.1);
    } else if (k === 'scorp' || k === 'beetle' || k === 'crab' || k === 'worm' || k === 'snail') {
      const shell = PM(k === 'beetle' ? '#ffcf3a' : body, { m: k === 'beetle' ? 0.8 : 0.1, r: 0.25, cc: 1 });
      if (k === 'worm') { for (let i = 0; i < 6; i++) P(inner, 's', i % 2 ? mB : mL, [0, 0.55 + Math.sin(i) * 0.1, -1.0 + i * 0.38], 0.85 - Math.abs(i - 3) * 0.04); const hd = grp(inner, [0, 0.95, 1.3]); P(hd, 's', mB, [0, 0, 0], 1.0); eyes(hd, 0.25, 0.1, 0.38, 0.26); smile(hd, -0.2, 0.46, 0.12); for (const sx of [-1, 1]) { P(hd, 'cy', mD, [sx * 0.2, 0.6, 0], [0.04, 0.5, 0.04]); P(hd, 's', PM(acc, { e: acc, ei: 1 }), [sx * 0.2, 0.88, 0], 0.15); } }
      else if (k === 'snail') { P(inner, 'cap', mL, [0, 0.35, 0.2], [0.8, 1.2, 0.6], [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++) P(inner, 'tor', PM(has(name, '용암') ? '#ff6a1a' : body, { e: has(name, '용암') ? '#ff4000' : '#000', ei: 0.8 }), [0, 1.2, -0.25], (1.6 - i * 0.5), [0, Math.PI / 2, 0]); P(inner, 's', PM(M.shade(body, -0.2)), [0, 1.2, -0.25], [0.6, 1.4, 1.4]); const hd = grp(inner, [0, 0.8, 1.1]); P(hd, 's', mL, [0, 0, 0], 0.75); eyes(hd, 0.2, 0.05, 0.3, 0.2); for (const sx of [-1, 1]) P(hd, 'cy', mL, [sx * 0.15, 0.5, 0], [0.05, 0.5, 0.05]); }
      else {
        P(inner, 's', shell, [0, 0.8, 0], k === 'crab' ? [1.9, 0.9, 1.4] : [1.4, 0.9, 1.8]);
        if (k === 'beetle') P(inner, 'box', PM('#5a3a10', { m: 0.6 }), [0, 1.2, 0], [0.04, 0.2, 1.6]);
        const hd = grp(inner, [0, k === 'crab' ? 1.15 : 0.85, k === 'crab' ? 0.6 : 0.95]);
        if (k === 'crab') for (const sx of [-1, 1]) { P(hd, 'cy', mD, [sx * 0.3, 0.3, 0], [0.06, 0.5, 0.06]); }
        eyes(hd, k === 'crab' ? 0.3 : 0.22, k === 'crab' ? 0.6 : 0.15, 0.2, 0.22);
        smile(hd, k === 'crab' ? 0.05 : -0.1, 0.32, 0.1);
        for (const sx of [-1, 1]) { const cl = grp(inner, [sx * (k === 'crab' ? 1.0 : 0.6), 0.75, k === 'crab' ? 0.6 : 1.05]); P(cl, 's', shell, [sx * 0.2, 0, 0.3], [0.55, 0.42, 0.6]); P(cl, 'c', mD, [sx * 0.15, 0.1, 0.65], [0.15, 0.35, 0.15], [Math.PI / 2, 0, 0]); anim.push({ o: cl, k: 'claw', sx }); }
        for (let j = 0; j < 3; j++) for (const sx of [-1, 1]) P(inner, 'cy', mD, [sx * 0.85, 0.35, 0.4 - j * 0.45], [0.07, 0.7, 0.07], [0, 0, sx * 1.0]);
        if (k === 'scorp') { const tl = grp(inner, [0, 0.9, -0.9]); anim.push({ o: tl, k: 'tail' }); for (let i = 0; i < 5; i++) P(tl, 's', i % 2 ? shell : mD, [0, 0.3 + i * 0.32, -0.3 + i * 0.12 - (i > 2 ? (i - 2) * 0.3 : 0)], 0.42 - i * 0.03); P(tl, 'c', PM('#ff3a5a', { e: '#ff1a3a', ei: 1.2 }), [0, 1.85, 0.25], [0.18, 0.45, 0.18], [1.9, 0, 0]); }
      }
    } else if (k === 'ufo') {
      inner.position.y = 0.6;
      P(inner, 's', PM('#c8d0e0', { m: 0.8, r: 0.2 }), [0, 1.0, 0], [2.6, 0.55, 2.6]);
      P(inner, 's', PM('#9affea', { op: 0.55, cc: 1, r: 0.05 }), [0, 1.35, 0], [1.2, 1.0, 1.2]);
      const al = grp(inner, [0, 1.35, 0]); P(al, 's', PM('#7dff8a'), [0, 0, 0], [0.6, 0.65, 0.55]); eyes(al, 0.13, 0.05, 0.22, 0.16);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P(inner, 's', PM(['#ff5a5a', '#ffd84a', '#5aff9a', '#5ac8ff'][i % 4], { e: ['#ff5a5a', '#ffd84a', '#5aff9a', '#5ac8ff'][i % 4], ei: 1.5 }), [Math.cos(a) * 1.15, 0.95, Math.sin(a) * 1.15], 0.14); }
      anim.push({ o: inner, k: 'float' });
    } else { // spirit / 인형형
      inner.position.y = 0.4;
      const evil = has(name, '악마', '임프', '마왕', '파괴자'), angel = has(name, '천사', '세라핌', '요정', '픽시', '오로라'), alien = has(name, '외계', '갓');
      const fireHair = has(name, '이프리트', '불꽃');
      const robe = PM(evil ? '#3a0a1a' : angel ? '#ffffff' : body, { fur: !angel, e: evil ? '#ff2040' : angel ? '#fff6d0' : '#000', ei: evil ? 0.15 : angel ? 0.2 : 1 });
      P(inner, 'c', robe, [0, 0.9, 0], [1.3, 1.5, 1.3]);
      P(inner, 's', robe, [0, 1.6, 0], [1.0, 0.7, 0.9]);
      const hd = grp(inner, [0, 2.35, 0.05]);
      const skin = alien ? PM('#7dff8a') : evil ? PM('#ff6a6a') : PM('#ffe2cc', { cc: 0.3 });
      P(hd, 's', skin, [0, 0, 0], alien ? [1.3, 1.45, 1.15] : 1.2);
      eyes(hd, alien ? 0.3 : 0.25, alien ? 0.05 : 0.05, 0.48, alien ? 0.38 : 0.28, alien ? { iris: '#0a0a0a' } : {}); smile(hd, -0.28, 0.55, 0.12); cheeks(hd, 0.4, -0.15, 0.45, 0.14);
      for (const sx of [-1, 1]) P(inner, 's', skin, [sx * 0.62, 1.4, 0.25], 0.3);
      if (!alien) { const hairC = fireHair ? PM('#ff7a1a', { e: '#ff4a00', ei: 1.6 }) : PM(M.shade(acc, -0.2), { fur: true }); P(hd, 's', hairC, [0, 0.28, -0.1], [1.28, 0.9, 1.2]); if (fireHair) for (let i = 0; i < 5; i++) P(hd, 'c', hairC, [(i - 2) * 0.22, 0.85, -0.1], [0.22, 0.7, 0.22]); }
      if (alien) for (const sx of [-1, 1]) { P(hd, 'cy', PM('#5ac86a'), [sx * 0.3, 0.85, 0], [0.05, 0.6, 0.05], [0, 0, -sx * 0.3]); P(hd, 's', PM('#ff6af0', { e: '#ff6af0', ei: 1.5 }), [sx * 0.42, 1.15, 0], 0.16); }
      if (evil) { for (const sx of [-1, 1]) P(hd, 'c', PM('#2a0a0a', { e: '#ff2040', ei: 0.3 }), [sx * 0.42, 0.65, 0], [0.18, 0.6, 0.18], [0, 0, -sx * 0.45]); wings(inner, 1.7, -0.4, 0.9, PM('#3a0a1a', { ds: true, e: '#ff2040', ei: 0.2 })); const tl = grp(inner, [0, 0.6, -0.55]); P(tl, 'cy', robe, [0, 0, -0.3], [0.06, 0.7, 0.06], [-1.1, 0, 0]); P(tl, 'c', PM('#ff2040', { e: '#ff2040', ei: 1 }), [0, 0.25, -0.65], [0.2, 0.3, 0.08]); anim.push({ o: tl, k: 'tail' }); }
      if (angel) { const n = has(name, '세라핌') ? 3 : 1; for (let i = 0; i < n; i++) wings(inner, 1.4 + i * 0.5, -0.4, 1.0 - i * 0.12, PM('#ffffff', { e: '#fff6d0', ei: 0.4, op: has(name, '요정', '픽시') ? 0.6 : 1, fur: true }), !has(name, '요정', '픽시')); }
      if (has(name, '마법사', '대마법')) { P(hd, 'c', PM('#4a2aa8', { fur: true }), [0, 0.95, -0.1], [1.0, 1.3, 1.0], [-0.15, 0, 0]); P(hd, 'cy', PM('#4a2aa8'), [0, 0.38, -0.05], [1.6, 0.06, 1.6]); P(hd, 'oct', mGold, [0, 1.0, 0.35], 0.22); }
      if (has(name, '샤먼')) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3; P(hd, 'c', PM(['#ff5a5a', '#ffd84a', '#3ad88a'][i % 3]), [Math.sin(a) * 0.5, 0.75, -0.25], [0.12, 0.8, 0.12], [-0.3, 0, a]); }
      if (has(name, '신관')) P(hd, 'cy', mGold, [0, 0.85, -0.1], [0.75, 0.8, 0.75]);
      if (has(name, '여왕', '킹', '왕')) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P(hd, 'c', mGold, [Math.cos(a) * 0.35, 0.72, Math.sin(a) * 0.35 - 0.05], [0.14, 0.35, 0.14]); }
      if (has(name, '병사', '거인', '타이탄')) { P(hd, 's', PM('#b8bcc8', { m: 0.85, r: 0.25 }), [0, 0.2, -0.05], [1.32, 0.95, 1.28]); P(hd, 'box', PM('#ff3a3a'), [0, 0.75, -0.05], [0.12, 0.35, 1.0]); }
      if (has(name, '정령') && !angel) { const orb = P(inner, 'ico', PM('#ffffff', { e: R.c, ei: 1.8 }), [0, 3.4, 0], 0.3); anim.push({ o: orb, k: 'spin' }); }
      anim.push({ o: inner, k: 'float' });
    }

    // ---------- 등급 장식 ----------
    if (r >= 4) { // 주변을 도는 반짝이
      const orbit = new T.Group(); orbit.position.y = 1.4; g.add(orbit);
      for (let i = 0; i < 3 + r - 4; i++) { const a = i / (3 + r - 4) * Math.PI * 2; P(orbit, 'oct', PM(R.c, { e: R.c, ei: 2 }), [Math.cos(a) * 1.7, Math.sin(i * 2) * 0.4, Math.sin(a) * 1.7], 0.16); }
      anim.push({ o: orbit, k: 'orbit' });
    }
    if (r >= 6 && !has(name, '천사', '세라핌')) { const halo = P(g, 'tor', PM('#fff6c0', { e: '#ffe680', ei: 1.8 }), [0, 3.25, 0.2], [0.75, 0.75, 0.5], [Math.PI / 2, 0, 0]); anim.push({ o: halo, k: 'halo' }); }
    if (r === 7) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P(g, 'c', mGold, [Math.cos(a) * 0.32, 3.0, 0.2 + Math.sin(a) * 0.32], [0.14, 0.32, 0.14]); }
    if (r >= 3) {
      const aura = new T.Mesh(M.geo.ring, M.glowMat(R.c, 0.75)); aura.rotation.x = -Math.PI / 2; aura.scale.setScalar(2.8); aura.position.y = 0.04; g.add(aura); g.userData.aura = aura;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: M.glowTex, color: R.c, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false })); sp.scale.set(4.2, 4.2, 1); sp.position.y = 1.3; g.add(sp);
    }
    // 바닥 그림자
    const sh = new T.Mesh(new T.CircleGeometry(1.1, 24), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
    const s = 0.7 + r * 0.06; inner.scale.multiplyScalar(s);
    g.userData.inner = inner; g.userData.anim = anim; g.userData.kind = k; g.userData.baseY = inner.position.y;
    return g;
  };

  // 펫 애니메이션 (기지·운반 중)
  M.animPet = (g, t) => {
    const u = g.userData; if (!u.anim) return;
    const inner = u.inner;
    let floatY = 0;
    for (const a of u.anim) {
      const o = a.o;
      switch (a.k) {
        case 'blink': { const b = ((t + a.ph) % 4) < 0.12 ? 0.1 : 1; o.scale.y += (b - o.scale.y) * 0.5; break; }
        case 'wing': o.rotation.z = a.sx * (0.15 + Math.sin(t * 9) * 0.35); break;
        case 'tail': o.rotation.y = Math.sin(t * 5) * 0.35; break;
        case 'fin': o.rotation.y = Math.sin(t * 6) * 0.4; break;
        case 'claw': o.rotation.y = a.sx * Math.sin(t * 4) * 0.25; break;
        case 'tent': o.rotation.x = Math.sin(t * 3 + a.ph) * 0.25; o.rotation.z = Math.cos(t * 2.5 + a.ph) * 0.2; break;
        case 'orbit': o.rotation.y = t * 1.6; o.children.forEach((c, i) => c.rotation.y = t * 3 + i); break;
        case 'spin': o.rotation.y = t * 2; o.rotation.z = t * 0.7; break;
        case 'halo': o.position.y = 3.25 + Math.sin(t * 2) * 0.08; break;
        case 'float': floatY = Math.sin(t * 2) * 0.2 + 0.25; break;
        case 'squish': { const q = Math.sin(t * 3) * 0.06; o.scale.y = o.userData.sy0 ?? (o.userData.sy0 = o.scale.y); o.scale.set(o.userData.sx0 ?? (o.userData.sx0 = o.scale.x), o.userData.sy0, o.userData.sz0 ?? (o.userData.sz0 = o.scale.z)); o.scale.x *= 1 + q; o.scale.z *= 1 + q; o.scale.y *= 1 - q; break; }
      }
    }
    inner.position.y = (u.baseY || 0) + (floatY || Math.abs(Math.sin(t * 2.4)) * 0.12);
    if (u.aura) u.aura.material.opacity = 0.5 + Math.sin(t * 3) * 0.25;
  };
})();
