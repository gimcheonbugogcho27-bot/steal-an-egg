// ===== 튜토리얼: 처음 온 사람에게 화살표로 차근차근 안내 =====
(function () {
  const T = THREE, M = G.M, W = G.W;
  const TU = G.Tut = { step: -1 };
  const $ = s => document.querySelector(s);
  let arrow, ring, el, edge, hl = null, lastStep = -2, hadCarry = false;
  const STEPS = [
    { t: '러닝머신에 올라가 속도를 100까지 올려요', sub: '숲 보스(닭)보다 빨라져야 알을 들고 도망칠 수 있어요', world: () => W.mills[0], done: S => S.speed >= 100 },
    { t: '도로로 나가 받침대의 알을 훔쳐요', sub: '알 앞에서 행동 버튼(E)을 눌러요', world: () => nearestPed(), done: () => !!G.P.carry },
    { t: '보스를 피해 로비로 도망쳐요!', sub: '로비에 들어오면 알이 가방에 들어가요', world: () => ({ x: 0, z: -6 }), done: S => !G.P.carry && (S.bag.length > 0 || S.slots.some(Boolean) || S.pets.length > 0) },
    { t: '아래 가방의 알을 눌러 부화 둥지에 놓아요', sub: '기지의 둥지에서 알이 부화해요', ui: '#bag .bi button, #bag', done: S => S.slots.some(Boolean) || S.pets.length > 0 },
    { t: '알이 부화할 때까지 기다려요', sub: '밤(5분마다 10초)에는 30배 빨리 부화해요', world: () => G.myBase(), done: S => S.pets.length > 0 },
    { t: '오른쪽 「펫」 버튼을 눌러 보세요', sub: '「최고 펫 장착」으로 가장 많이 버는 펫을 장착해요', ui: '#btnPet', done: () => TU.petOpened }
  ];
  function nearestPed() {
    let best = null, bd = 1e9;
    for (const p of W.peds) { if (!p.item || p.zone > 0 || p.special) continue; const d = Math.hypot(p.x - G.P.x, p.z - G.P.z); if (d < bd) { bd = d; best = p; } }
    return best || { x: 0, z: 10 };
  }

  TU.init = () => {
    const S = G.S();
    if (S.tut === undefined) S.tut = (S.pets.length > 0 || S.speed >= 1000) ? 99 : 0; // 이미 해 본 사람은 건너뜀
    arrow = new T.Group();
    const cone = new T.Mesh(new T.ConeGeometry(0.9, 1.8, 20), new T.MeshStandardMaterial({ color: '#ffd84a', emissive: new T.Color('#ffb000'), emissiveIntensity: 0.9 }));
    cone.rotation.x = Math.PI; arrow.add(cone);
    const stem = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 1.6, 14), cone.material); stem.position.y = 1.6; arrow.add(stem);
    ring = new T.Mesh(M.geo.ring, M.glowMat('#ffd84a', 0.9)); ring.rotation.x = -Math.PI / 2;
    G.scene.add(arrow); G.scene.add(ring);
    el = $('#tut'); edge = $('#tutEdge');
    $('#tutSkip').onclick = () => { if (!confirmSkip()) return; S.tut = 99; render(); };
    render();
  };
  let skipArm = 0;
  function confirmSkip() { const now = performance.now(); if (now - skipArm < 2500) return true; skipArm = now; $('#tutSkip').textContent = '한 번 더 누르면 건너뛰기'; setTimeout(() => { $('#tutSkip').textContent = '건너뛰기'; }, 2500); return false; }
  TU.restart = () => { const S = G.S(); S.tut = 0; TU.petOpened = false; render(); };

  function render() {
    const S = G.S(), st = STEPS[S.tut];
    if (hl) { document.querySelectorAll('.tut-hl').forEach(e => e.classList.remove('tut-hl')); hl = null; }
    if (!st) { el.classList.add('hide'); arrow.visible = ring.visible = false; edge.classList.add('hide'); return; }
    el.classList.remove('hide');
    el.querySelector('.tn').textContent = `튜토리얼 ${S.tut + 1} / ${STEPS.length}`;
    el.querySelector('.tt').textContent = st.t;
    el.querySelector('.ts').textContent = st.sub;
    if (st.ui) { const t = document.querySelector(st.ui.split(',')[0]) || document.querySelector(st.ui.split(',')[1]); if (t) { t.classList.add('tut-hl'); hl = t; } }
  }

  const v = new T.Vector3();
  TU.update = (dt, t) => {
    const S = G.S(); if (!arrow) return;
    let st = STEPS[S.tut];
    if (st) {
      if (S.tut === 2 && !G.P.carry && !(S.bag.length > 0 || S.slots.some(Boolean) || S.pets.length > 0) && hadCarry) { S.tut = 1; G.ui.toast('잡혔어요! 다시 알을 훔쳐 보세요', '#ffb020'); hadCarry = false; render(); return; }
      hadCarry = !!G.P.carry;
      if (st.done(S)) {
        S.tut++; G.sfx('buy');
        if (S.tut >= STEPS.length) { S.tut = 99; S.money += 500; G.ui.popup('튜토리얼 완료!', '보상 $500을 받았어요. 이제 더 먼 지역의 희귀한 알에 도전해 보세요!', '#ffd84a'); }
        else G.ui.toast('잘했어요! 다음 단계로', '#7dffb0');
        render(); st = STEPS[S.tut];
      }
    }
    if (S.tut !== lastStep) { lastStep = S.tut; render(); }
    if (!st || !st.world) { arrow.visible = ring.visible = false; edge.classList.add('hide'); if (st && st.ui && hl && !document.body.contains(hl)) render(); return; }
    const tg = st.world(); if (!tg) return;
    arrow.visible = ring.visible = true;
    arrow.position.set(tg.x, 6.5 + Math.sin(t * 4) * 0.6, tg.z); arrow.rotation.y = t * 2;
    ring.position.set(tg.x, 0.12, tg.z); ring.scale.setScalar(5 + Math.sin(t * 4) * 0.6);
    // 화면 밖이면 가장자리에 방향 화살표
    v.set(tg.x, 3, tg.z).project(G.camera);
    const behind = v.z > 1, off = behind || Math.abs(v.x) > 0.92 || Math.abs(v.y) > 0.92;
    if (off) {
      let x = v.x, y = v.y; if (behind) { x = -x; y = -y; }
      const a = Math.atan2(-y, x), r = Math.min(innerWidth, innerHeight) * 0.38;
      edge.style.transform = `translate(${innerWidth / 2 + Math.cos(a) * r - 28}px, ${innerHeight / 2 + Math.sin(a) * r - 28}px) rotate(${a}rad)`;
      edge.classList.remove('hide');
    } else edge.classList.add('hide');
  };
})();
