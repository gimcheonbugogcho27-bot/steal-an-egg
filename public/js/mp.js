// ===== 멀티플레이 (Supabase Realtime: presence + broadcast) =====
(function () {
  const T = THREE, M = G.M, W = G.W;
  const MP = G.MP = { others: new Map(), online: 1, ok: false, ch: null };
  const sid = G.uid(); // 탭마다 다른 접속 ID
  MP.sid = sid;
  const joinedAt = Date.now();
  let sendAcc = 0, baseAcc = 0, lastSent = '';

  function hashColor(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return new T.Color().setHSL((Math.abs(h) % 360) / 360, 0.65, 0.55); }

  MP.init = () => {
    if (!window.supabase || !G.SUPA || !G.SUPA.url) { G.ui.net('혼자 하기'); return; }
    try {
      const client = window.supabase.createClient(G.SUPA.url, G.SUPA.key, { realtime: { params: { eventsPerSecond: 30 } } });
      const ch = client.channel('steal-egg-world' + (G.room ? ':' + G.room : ''), { config: { presence: { key: sid }, broadcast: { self: false } } });
      MP.ch = ch; MP.client = client;
      ch.on('broadcast', { event: 'p' }, ({ payload }) => onPos(payload));
      ch.on('broadcast', { event: 'base' }, ({ payload }) => onBase(payload));
      ch.on('broadcast', { event: 'fx' }, ({ payload }) => onFx(payload));
      ch.on('broadcast', { event: 'g' }, ({ payload }) => { if (payload && payload.s !== sid && G.onNet) G.onNet(payload.e, payload, MP.others.get(payload.s)); });
      ch.on('presence', { event: 'sync' }, () => onSync());
      ch.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') { MP.ok = true; await ch.track({ name: G.S().name, at: joinedAt }); MP.sendBase(); G.ui.net('온라인'); setTimeout(() => MP.send('stateReq'), 1200); }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') { MP.ok = false; G.ui.net('연결 끊김'); }
      });
    } catch (e) { console.warn('MP', e); G.ui.net('혼자 하기'); }
  };

  // 접속자 목록 → 기지 배정 (먼저 들어온 순서대로 0~5번 기지)
  function onSync() {
    const st = MP.ch.presenceState();
    const list = Object.entries(st).map(([k, arr]) => ({ sid: k, name: arr[0].name, at: arr[0].at })).sort((a, b) => a.at - b.at || (a.sid < b.sid ? -1 : 1));
    MP.online = list.length;
    // 떠난 사람 제거
    for (const [k, o] of MP.others) if (!st[k]) removeOther(k);
    const oldIdx = G.myBaseIdx;
    const myOrder = list.findIndex(p => p.sid === sid);
    G.myBaseIdx = myOrder >= 0 && myOrder < W.bases.length ? myOrder : 0;
    const taken = new Set();
    list.forEach((p, i) => {
      if (i >= W.bases.length) return;
      taken.add(i);
      if (p.sid === sid) return;
      const o = getOther(p.sid, p.name); o.baseIdx = i;
    });
    W.bases.forEach((b, i) => {
      if (i === G.myBaseIdx) return;
      if (!taken.has(i)) { W.setBaseOwner(b, '', false); G.refreshBase(b, [], []); }
    });
    if (oldIdx !== G.myBaseIdx) {
      G.refreshBase(W.bases[oldIdx], [], []); W.setBaseOwner(W.bases[oldIdx], '', false);
    }
    G.refreshMyBase(); W.setBaseOwner(G.myBase(), G.S().name, true);
    for (const o of MP.others.values()) if (o.baseIdx !== undefined && o.baseIdx !== G.myBaseIdx) { const b = W.bases[o.baseIdx]; W.setBaseOwner(b, o.name, false); G.refreshBase(b, o.slots || [], o.pets || []); }
    MP.sendBase();
  }

  function getOther(k, name) {
    let o = MP.others.get(k);
    if (!o) {
      const c = hashColor(k), hex = '#' + c.getHexString();
      const av = M.makeAvatar(hex, M.shade(hex, -0.45), '#2a1a10', Math.random() < 0.5 ? 0 : 1);
      G.scene.add(av);
      o = { sid: k, name: name || '플레이어', av, x: 0, y: 0, z: -40, tx: 0, ty: 0, tz: -40, yaw: 0, mode: 'idle', carryKey: '', carryObj: null, tag: null, slots: [], pets: [], seen: performance.now() };
      av.position.set(0, 0, -40);
      MP.others.set(k, o);
      setTag(o);
      G.ui.toast(`${o.name} 님이 들어왔어요`, '#7dd3fc');
    }
    if (name && name !== o.name) { o.name = name; setTag(o); }
    return o;
  }
  function setTag(o) {
    if (o.tag) { o.av.remove(o.tag); o.tag.material.map.dispose(); }
    o.tag = M.label([{ t: o.name, c: '#ffffff' }], { s: 0.9 }); o.tag.position.y = 5.3; o.av.add(o.tag);
  }
  function removeOther(k) {
    const o = MP.others.get(k); if (!o) return;
    G.scene.remove(o.av); MP.others.delete(k);
    if (o.baseIdx !== undefined && o.baseIdx !== G.myBaseIdx) { G.refreshBase(W.bases[o.baseIdx], [], []); W.setBaseOwner(W.bases[o.baseIdx], '', false); }
    G.ui.toast(`${o.name} 님이 나갔어요`, '#9aa3c0');
  }

  function onPos(p) {
    if (!p || p.s === sid) return;
    const o = getOther(p.s, p.n);
    o.tx = +p.x || 0; o.ty = +p.y || 0; o.tz = +p.z || 0; o.yaw = +p.r || 0; o.mode = String(p.m || 'idle'); o.seen = performance.now();
    const ck = p.c ? p.c.join(',') : '';
    if (ck !== o.carryKey) {
      o.carryKey = ck;
      if (o.carryObj) { o.av.userData.hold.remove(o.carryObj); o.carryObj = null; }
      if (p.c) { const [z, r, h] = p.c.map(Number); if (G.ZONES[z] && G.RAR[r]) { o.carryObj = h ? M.makePet(z, r) : M.makeEgg(z, r); o.carryObj.scale.setScalar(0.75); o.carryObj.position.y = -0.2; o.av.userData.hold.add(o.carryObj); } }
    }
  }
  function onBase(p) {
    if (!p || p.s === sid || !Array.isArray(p.slots)) return;
    const o = getOther(p.s, p.n);
    const parse = (a, i, h) => a && G.ZONES[a[0]] && G.RAR[a[1]] ? { id: p.s + (h ? 'p' : 'e') + i + '-' + a.slice(0, 2).join('-'), z: a[0] | 0, r: a[1] | 0, h, tr: (Array.isArray(a[3]) ? a[3] : []).filter(t => G.TRAITS[t]).slice(0, 3), sz: Math.max(0.5, Math.min(3, +a[4] || 1)), t: Date.now(), p: 0 } : null;
    o.slots = p.slots.slice(0, G.SLOTS).map((a, i) => parse(a, i, false));
    o.pets = (Array.isArray(p.pets) ? p.pets : []).slice(0, G.EQUIP_MAX).map((a, i) => parse(a, i, true)).filter(Boolean);
    if (o.baseIdx !== undefined && o.baseIdx !== G.myBaseIdx) G.refreshBase(W.bases[o.baseIdx], o.slots, o.pets);
  }
  function onFx(p) {
    if (!p || p.s === sid) return;
    const o = MP.others.get(p.s); if (!o) return;
    if (p.k === 'steal' && G.RAR[p.r]) { W.emit(o.x, 3, o.z, G.RAR[p.r].c, 30); if (p.r >= 4) G.ui.toast(`${o.name} 님이 ${G.RAR[p.r].n} 알을 훔쳤어요!`, G.RAR[p.r].c); }
  }

  MP.sendBase = () => {
    if (!MP.ok) return;
    const S = G.S();
    MP.ch.send({ type: 'broadcast', event: 'base', payload: { s: sid, n: S.name, slots: S.slots.map(it => it ? [it.z, it.r, 0, it.tr || [], it.sz || 1] : null), pets: S.pets.filter(q => q.eq).map(q => [q.z, q.r, 1, q.tr || [], q.sz || 1]) } });
  };
  // 게임 이벤트 보내기 (claim, took, slap, drop, pick, stateReq, state)
  MP.send = (e, payload = {}) => { if (MP.ok) MP.ch.send({ type: 'broadcast', event: 'g', payload: { s: sid, e, ...payload } }); };
  MP.fx = (payload) => { if (MP.ok) MP.ch.send({ type: 'broadcast', event: 'fx', payload: { s: sid, ...payload } }); };

  const ang = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  MP.update = (dt, t, mode) => {
    const P = G.P;
    // 내 위치 보내기 (초당 10번, 움직임 없으면 초당 2번)
    sendAcc += dt; baseAcc += dt;
    if (MP.ok) {
      const c = P.carry ? [P.carry.item.z, P.carry.item.r, P.carry.item.h ? 1 : 0] : null;
      const msg = [P.x.toFixed(1), P.y.toFixed(1), P.z.toFixed(1), mode, c && c.join()].join('|');
      if ((sendAcc > 0.1 && msg !== lastSent) || sendAcc > 0.5) {
        sendAcc = 0; lastSent = msg;
        MP.ch.send({ type: 'broadcast', event: 'p', payload: { s: sid, n: G.S().name, x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), r: +G.avatar().rotation.y.toFixed(2), m: mode, c } });
      }
      if (baseAcc > 6) { baseAcc = 0; MP.sendBase(); }
    }
    // 다른 플레이어 보간
    const now = performance.now();
    for (const o of MP.others.values()) {
      const k = Math.min(1, dt * 12);
      const dx = o.tx - o.x, dz = o.tz - o.z;
      if (Math.hypot(dx, dz) > 40) { o.x = o.tx; o.z = o.tz; }
      o.x += dx * k; o.y += (o.ty - o.y) * k; o.z += dz * k;
      o.av.position.set(o.x, o.y, o.z);
      o.av.rotation.y += ang(o.av.rotation.y, o.yaw) * k;
      const sp = Math.hypot(dx, dz) / Math.max(dt, 0.001);
      M.poseAvatar(o.av, o.mode, dt, Math.min(sp, 60), t, o.mode === 'steal' ? 0.5 : 0, !!o.carryObj);
      if (o.carryObj) o.carryObj.rotation.y += dt * 2;
      o.av.visible = now - o.seen < 15000;
    }
  };
})();
