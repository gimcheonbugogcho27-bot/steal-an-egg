// ===== UI · 사운드 · 상점 · 인덱스 =====
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const UI = G.ui = {};
  let S;

  // ---------- 사운드 (WebAudio 합성) ----------
  let ac = null, muted = G.ls.get('egg_mute') === '1';
  G.sfx = (k) => {
    if (muted) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const N = ac.currentTime;
    const tone = (f, d, type = 'sine', v = 0.15, f2, delay = 0) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, N + delay); if (f2) o.frequency.exponentialRampToValueAtTime(f2, N + delay + d);
      g.gain.setValueAtTime(v, N + delay); g.gain.exponentialRampToValueAtTime(0.001, N + delay + d);
      o.connect(g).connect(ac.destination); o.start(N + delay); o.stop(N + delay + d + 0.02);
    };
    const noise = (d, v = 0.2, lp = 800) => {
      const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = lp; g.gain.value = v;
      s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start();
    };
    ({
      jump: () => tone(320, 0.15, 'square', 0.05, 640),
      grab: () => { tone(500, 0.08, 'triangle', 0.12, 900); tone(900, 0.12, 'triangle', 0.1, 1400, 0.08); },
      deposit: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, null, i * 0.07)),
      coin: () => { tone(988, 0.08, 'square', 0.06); tone(1319, 0.2, 'square', 0.06, null, 0.08); },
      buy: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.12, 'sine', 0.12, null, i * 0.06)),
      hit: () => { noise(0.25, 0.35, 600); tone(200, 0.25, 'sawtooth', 0.1, 60); },
      hatch: () => { noise(0.15, 0.2, 3000); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.25, 'sine', 0.1, null, 0.1 + i * 0.08)); },
      discover: () => [523, 659, 784, 1046, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, null, i * 0.09)),
      alarm: () => { for (let i = 0; i < 3; i++) tone(880, 0.12, 'square', 0.06, 660, i * 0.18); },
      lock: () => { tone(300, 0.3, 'sawtooth', 0.06, 1200); tone(1200, 0.2, 'sine', 0.08, null, 0.25); },
      zone: () => tone(440, 0.4, 'sine', 0.06, 880),
      fuse: () => { tone(200, 2.4, 'sawtooth', 0.05, 1600); noise(2.4, 0.06, 2000); },
      thunder: () => noise(1.2, 0.35, 300),
      slap: () => { noise(0.12, 0.5, 2500); tone(180, 0.12, 'square', 0.08, 90); },
      pop: () => tone(880, 0.08, 'sine', 0.08, 1320),
      crack: () => { noise(0.08, 0.35, 4000); tone(1200, 0.05, 'square', 0.05, 600); },
      reveal: () => { noise(0.4, 0.25, 6000); [523, 784, 1046, 1568, 2093].forEach((f, i) => tone(f, 0.5, 'triangle', 0.08, null, i * 0.07)); },
      roar: () => { noise(1.1, 0.5, 400); tone(90, 1.0, 'sawtooth', 0.14, 45); tone(140, 0.8, 'square', 0.06, 70, 0.1); },
      no: () => tone(220, 0.2, 'square', 0.06, 160)
    }[k] || (() => { }))();
  };

  // ---------- 펫 썸네일 렌더러 ----------
  let thumbR, thumbS, thumbC; const thumbCache = {};
  function petThumb(z, r) {
    const k = z + '-' + r; if (thumbCache[k]) return thumbCache[k];
    try {
      if (!thumbR) {
        thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        thumbR.setSize(256, 256); thumbR.outputColorSpace = THREE.SRGBColorSpace; thumbR.toneMapping = THREE.ACESFilmicToneMapping;
        thumbS = new THREE.Scene(); thumbS.add(new THREE.HemisphereLight(0xffffff, 0x666688, 1.6));
        const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(3, 5, 6); thumbS.add(d);
        thumbC = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
      }
      const pet = G.M.makePet(z, r); pet.rotation.y = 0.6; thumbS.add(pet);
      const s = 0.7 + r * 0.06; thumbC.position.set(2.2 * s, 2.0 * s + 0.8, 6.0 * s + 1.4); thumbC.lookAt(0, 1.25 * s + 0.15, 0); pet.rotation.y = 0.15; if (pet.userData.anim) G.M.animPet(pet, 0.7);
      thumbR.render(thumbS, thumbC);
      thumbCache[k] = thumbR.domElement.toDataURL('image/png');
      thumbS.remove(pet);
    } catch (e) { thumbCache[k] = ''; }
    return thumbCache[k];
  }
  UI.petThumb = petThumb;

  // ---------- 기본 HUD ----------
  UI.init = () => {
    S = G.S();
    $('#hud').classList.remove('hide'); $('#ctrl').classList.remove('hide'); $('#side').classList.remove('hide'); $('#rside').classList.remove('hide');
    $('#btnShop').onclick = () => UI.openShop('trait');
    $('#btnIndex').onclick = () => UI.openIndex(Math.max(0, G.P.zone));
    $('#btnEgg').onclick = () => UI.openEggs();
    $('#btnPet').onclick = () => UI.openPets();
    $('#btnPen').onclick = () => { if (G.expandPen()) { UI.toast('펫 우리가 넓어졌어요! +4칸', '#7dffb0'); } else UI.toast(`우리 넓히기에 $${G.fmt(G.penCost())}이 필요해요`, '#ff5a6a'); };
    $('#btnRank').onclick = () => UI.openRank();
    $('#btnChat').onclick = () => UI.openChat();
    $('#btnSet').onclick = () => UI.openSettings();
    const press = (el, fn) => el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
    press($('#btnJump'), () => G.jump());
    press($('#btnAct'), () => G.action());
    $('#modalBg').addEventListener('click', e => { if (e.target.id === 'modalBg') UI.close(); });
    // 지역 트랙
    $('#track').innerHTML = G.ZONES.map((z, i) => `<i style="background:${z.ac}" title="${esc(z.n)}"></i>`).join('') + '<b id="trackMe"></b>';
    UI.zone(-1);
    UI.bag();
  };
  let lastFrame = 0;
  UI.frame = (inc) => {
    const now = performance.now(); if (now - lastFrame < 120) return; lastFrame = now;
    S = G.S();
    $('#money').textContent = '$' + G.fmt(S.money);
    $('#inc').textContent = '+$' + G.fmt(inc) + '/s';
    $('#spd').textContent = G.fmt(S.speed) + ' (' + G.moveSpeed().toFixed(0) + 'm/s)';
    const P = G.P, pct = Math.max(0, Math.min(1, P.z / (G.ZONES.length * G.ZONE_LEN)));
    $('#trackMe').style.left = (pct * 100) + '%';
    const c = P.ctx, act = $('#btnAct');
    if (c) { act.classList.remove('off'); act.querySelector('span').textContent = c.label; } else act.classList.add('off');
    { const n = Date.now(), ph = n % G.NIGHT.cycle, el = $('#night');
      if (ph < G.NIGHT.len) { el.className = 'on'; el.textContent = `밤 · 부화 30배 ${Math.ceil((G.NIGHT.len - ph) / 1000)}초`; }
      else { const left = Math.ceil((G.NIGHT.cycle - ph) / 1000); el.className = ''; el.textContent = `밤까지 ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; } }
    $('#btnEgg').querySelector('small').textContent = `${S.slots.filter(Boolean).length}/${G.SLOTS}`;
    $('#btnPet').querySelector('small').textContent = `${G.eqCount()}/${G.EQUIP_MAX} 장착`;
    $('#btnPen').querySelector('small').textContent = `${S.pets.length}/${S.penCap}`;
    $('#btnPen').querySelector('em').textContent = `+4 $${G.fmt(G.penCost())}`;
    $('#online').textContent = (G.room ? G.roomLabel() + ' · ' : '') + (G.MP && G.MP.ok ? `접속 ${G.MP.online}명` : (UI.netState || '연결 중…'));
    const B = G.Boss.active, bb = $('#bossBar');
    if (B && (B.state === 'chase' || B.state === 'roar')) {
      const d = Math.hypot(P.x - B.x, P.z - B.zz);
      bb.classList.remove('hide'); bb.style.setProperty('--c', B.def.e);
      bb.innerHTML = `<b>보스 ${esc(B.def.n)}</b> 추격 중 · ${Math.round(d)}m<div class="g"><div style="width:${Math.max(4, Math.min(100, 100 - d * 2))}%"></div></div><small>보스 ${Math.round(B.spd)} vs 나 ${G.moveSpeed().toFixed(0)}</small>`;
    } else bb.classList.add('hide');
    if (G.ui.liveRefresh) G.ui.liveRefresh();
  };
  UI.net = st => { UI.netState = st; };
  // 채팅 · 이모트 창
  UI.openChat = () => {
    open('채팅 · 이모트', `<p class="hint">정해진 말만 보낼 수 있어요. 머리 위에 말풍선이 떠요.</p><div class="chatgrid">${G.CHAT.map((t, i) => `<button data-c="${i}">${esc(t)}</button>`).join('')}</div><h4 class="sub">이모트</h4><div class="chatgrid emo">${G.EMOTES.map(e => `<button data-e="${e.k}" class="${e.hot ? 'hot' : ''}">${e.hot ? '<i>유행</i>' : ''}${esc(e.n)}</button>`).join('')}</div>`, 'chat');
    body().querySelectorAll('[data-c]').forEach(b => b.onclick = () => { G.chat(+b.dataset.c); UI.close(); });
    body().querySelectorAll('[data-e]').forEach(b => b.onclick = () => { G.emote(b.dataset.e); if (G.MP) G.MP.send('chat', { i: -1 }); UI.close(); });
  };
  UI.chatLog = (name, txt) => {
    const el = $('#chatlog'); const d = document.createElement('div'); d.innerHTML = `<b>${esc(name)}</b> ${esc(txt)}`; el.appendChild(d);
    while (el.children.length > 4) el.firstChild.remove();
    setTimeout(() => d.classList.add('out'), 6000); setTimeout(() => d.remove(), 6600);
  };
  // 알 부화 연출: 흔들림 → 금 → 빛 → 펫 등장
  const hq = []; let hOn = false;
  UI.hatchShow = (it, nw) => { hq.push({ it, nw }); if (!hOn) nextHatch(); };
  function nextHatch() {
    const q = hq.shift(); if (!q) { hOn = false; return; } hOn = true;
    const { it, nw } = q, R = G.RAR[it.r], Z = G.ZONES[it.z], el = $('#hatchFx');
    const rainbow = it.r >= 6;
    el.style.setProperty('--c', R.c); el.style.setProperty('--a', Z.ac);
    el.className = 'show' + (rainbow ? ' rb' : '');
    el.innerHTML = `<div class="rays"></div><div class="hegg"><svg class="crk" viewBox="0 0 100 130"><path d="M50 18 L44 40 L56 52 L46 70 L58 86" /><path d="M30 60 L42 66 L36 80" /><path d="M72 50 L62 60 L70 72" /></svg></div><div class="flash"></div>
      <div class="reveal"><img src="${UI.petThumb(it.z, it.r)}" alt=""><div class="hname">${nw ? '<span class="new">NEW!</span>' : ''}${esc(G.petName(it.z, it.r))}</div>
      <div class="hinfo"><b style="color:${R.c}">${R.n}</b> · ${esc(Z.n)} · ${G.sizeText(it.sz)} · $${G.fmt(G.fullIncome(it))}/s</div>
      ${nw ? `<div class="hbonus">도감 등록! 속도 +${nw.spd} · $${G.fmt(nw.money)}</div>` : ''}<div class="heq">${it.eq ? '장착되었어요' : '펫 버튼에서 장착하세요'}</div></div><small class="tap">눌러서 닫기</small>`;
    [500, 900, 1250].forEach(ms => setTimeout(() => G.sfx('crack'), ms));
    setTimeout(() => { G.sfx('reveal'); if (nw) G.sfx('discover'); }, 1550);
    let done = false;
    const close = () => { if (done) return; done = true; el.className = ''; setTimeout(nextHatch, 300); };
    setTimeout(() => { el.onclick = close; }, 1700);
    setTimeout(close, nw ? 5200 : 4000);
  }
  // 화면 위 큰 알림 (특별 알 등장 등)
  const alertQ = []; let alertOn = false;
  UI.alert = (msg, c) => { alertQ.push({ msg, c }); if (!alertOn) nextAlert(); };
  function nextAlert() {
    const a = alertQ.shift(); if (!a) { alertOn = false; return; } alertOn = true;
    const el = $('#alert'); el.textContent = a.msg; el.style.setProperty('--c', a.c);
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    UI.toast(a.msg, a.c);
    setTimeout(nextAlert, 2500);
  }
  // 하단 가방(인벤토리)
  UI.bag = () => {
    S = G.S(); const el = $('#bag'); if (!el) return;
    const bag = S.bag || [];
    el.classList.toggle('empty', !bag.length);
    el.innerHTML = `<div class="bh">가방 ${bag.length}<small>로비에서 눌러 부화 둥지에 놓기</small></div><div class="bi">${bag.length ? bag.map((it, i) => {
      const R = G.RAR[it.r];
      const pic = it.h ? `<img src="${petThumb(it.z, it.r)}" alt="">` : `<i class="eggpic" style="--a:${G.ZONES[it.z].ac};--c:${R.c}"></i>`;
      return `<button data-i="${i}" style="--c:${R.c}">${pic}<span>${R.n}</span></button>`;
    }).join('') : '<em>훔친 알이 여기 들어와요</em>'}</div>`;
    el.querySelectorAll('.bi button').forEach(b => b.onclick = e => {
      e.stopPropagation();
      if (G.P.z > 0) { UI.toast('로비로 돌아와서 기지에 놓을 수 있어요', '#ffb020'); return; }
      G.placeFromBag(+b.dataset.i);
    });
  };
  UI.shake = d => { G.shakeT = Math.max(G.shakeT || 0, d); };
  UI.zone = (zi) => {
    const el = $('#zoneName');
    if (zi < 0) { el.textContent = '로비'; el.style.color = '#fff'; return; }
    const Z = G.ZONES[zi]; el.textContent = `${zi + 1}. ${Z.n}`; el.style.color = Z.ac;
    const rec = G.recSpeed(zi), low = G.S().speed < rec;
    const bn = $('#banner'); bn.innerHTML = `<small>지역 ${zi + 1} / ${G.ZONES.length}</small>${esc(Z.n)}<small class="${low ? 'warn' : 'okk'}">보스 ${esc(G.BOSSES[zi].n)} · 권장 속도 ${G.fmt(rec)}${low ? ' (부족해요!)' : ''}</small>`; bn.style.setProperty('--c', Z.ac);
    bn.classList.remove('show'); void bn.offsetWidth; bn.classList.add('show');
  };
  UI.carry = (it) => {
    const el = $('#carry');
    if (!it) { el.classList.add('hide'); return; }
    const R = G.RAR[it.r];
    el.innerHTML = `<b style="color:${R.c}">${esc(G.itemName(it))}</b> 운반 중 · 로비로 도망쳐! <small>달리기 ×${G.carryPen(it).toFixed(2)} (${R.n} ×${R.pen} · 크기 ×${(it.sz || 1).toFixed(1)})</small>`;
    el.classList.remove('hide');
  };
  UI.toast = (msg, c = '#fff') => {
    const d = document.createElement('div'); d.className = 'toast'; d.style.setProperty('--c', c); d.textContent = msg;
    $('#toasts').prepend(d); setTimeout(() => d.classList.add('out'), 2800); setTimeout(() => d.remove(), 3300);
    const all = $('#toasts').children; if (all.length > 4) all[all.length - 1].remove();
  };
  const once = {}; UI.toastOnce = (k, m, c) => { if (once[k] && performance.now() - once[k] < 3000) return; once[k] = performance.now(); UI.toast(m, c); };
  UI.float = (txt, c) => { const d = document.createElement('div'); d.className = 'float'; d.style.color = c; d.textContent = txt; d.style.left = (45 + Math.random() * 10) + '%'; $('#floats').appendChild(d); setTimeout(() => d.remove(), 1100); };
  const popQ = []; let popOn = false;
  UI.popup = (title, html, c, it) => { popQ.push({ title, html, c, it }); if (!popOn) nextPop(); };
  function nextPop() {
    const p = popQ.shift(); if (!p) { popOn = false; return; } popOn = true;
    const el = $('#popup');
    const img = p.it ? petThumb(p.it.z, p.it.r) : '';
    el.innerHTML = `${img ? `<img src="${img}" alt="">` : ''}<h3 style="color:${p.c}">${esc(p.title)}</h3><p>${p.html}</p>`;
    el.style.setProperty('--c', p.c); el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    setTimeout(() => { el.classList.remove('show'); setTimeout(nextPop, 350); }, 3200);
  }

  // ---------- 모달 ----------
  function open(title, html, cls = '') {
    $('#modal').className = 'modal ' + cls;
    $('#modal').innerHTML = `<header><h2>${title}</h2><button class="x" aria-label="닫기">✕</button></header><div class="body">${html}</div>`;
    $('#modal .x').onclick = UI.close;
    $('#modalBg').classList.add('show');
  }
  UI.close = () => { $('#modalBg').classList.remove('show'); UI.liveRefresh = null; };
  const body = () => $('#modal .body');
  const money = () => `<div class="wallet">보유 <b>$${G.fmt(G.S().money)}</b></div>`;
  const traitChip = t => { const T = G.TRAITS[t]; const bg = T.c === 'rainbow' ? 'linear-gradient(90deg,#ff5a5a,#ffd84a,#5aff9a,#5ac8ff,#b45aff)' : T.c; return `<span class="chip" style="background:${bg}">${esc(T.n)} ×${T.m}</span>`; };

  // 상점
  UI.openShop = (tab = 'trait') => {
    open('상점', '', 'shop');
    const render = () => {
      S = G.S();
      let h = `<div class="tabs"><button data-t="trait" class="${tab === 'trait' ? 'on' : ''}">변이 (알·펫에 바르기)</button><button data-t="trail" class="${tab === 'trail' ? 'on' : ''}">트레일</button></div>${money()}`;
      if (tab === 'trait') {
        h += `<p class="hint">구매한 변이는 <b>펫</b> 버튼에서 펫에 바를 수 있어요. 한 마리에 최대 3개, 배수는 곱해져요.<br><b>최종 수익 = 기본 수익 × 변이 배수 × 크기 배수</b></p><div class="grid">`;
        G.TRAITS.forEach((T, i) => {
          const bg = T.c === 'rainbow' ? 'linear-gradient(135deg,#ff5a5a,#ffd84a,#5aff9a,#5ac8ff,#b45aff)' : `radial-gradient(circle at 35% 30%,#fff8,${T.c} 45%,#0004)`;
          h += `<div class="card"><div class="orb" style="background:${bg}"></div><b>${esc(T.n)}</b><small>수익 ×${T.m}</small><small>보유 ${S.inv[i]}개</small><button class="buy" data-i="${i}" ${S.money < T.cost ? 'disabled' : ''}>$${G.fmt(T.cost)}</button></div>`;
        });
      } else {
        h += `<p class="hint">트레일은 달릴 때 뒤에 남는 빛이에요. 이동 속도 보너스도 있어요.</p><div class="grid">`;
        G.TRAILS.forEach((T, i) => {
          const own = S.trails[i], eq = S.trail === i;
          const bg = T.c === 'rainbow' ? 'linear-gradient(90deg,#ff5a5a,#ffd84a,#5aff9a,#5ac8ff,#b45aff)' : `linear-gradient(90deg,transparent,${T.c})`;
          h += `<div class="card ${eq ? 'eq' : ''}"><div class="streak" style="background:${bg}"></div><b>${esc(T.n)}</b><small>속도 +${Math.round(T.b * 100)}%</small><button class="buy" data-i="${i}" ${!own && S.money < T.cost ? 'disabled' : ''}>${own ? (eq ? '장착 해제' : '장착') : '$' + G.fmt(T.cost)}</button></div>`;
        });
      }
      body().innerHTML = h + '</div>';
      body().querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
      body().querySelectorAll('.buy').forEach(b => b.onclick = () => {
        const i = +b.dataset.i;
        const ok = tab === 'trait' ? G.buyTrait(i) : G.buyTrail(i);
        if (!ok) { G.sfx('no'); UI.toast('돈이 부족해요', '#ff5a6a'); }
        else UI.toast(tab === 'trait' ? `${G.TRAITS[i].n} 변이 구매!` : `${G.TRAILS[i].n} 트레일`, '#7dffb0');
        render();
      });
    };
    render();
  };

  // 인덱스
  UI.openIndex = (zi = 0) => {
    open('인덱스 · 지역별 펫 도감', '', 'index');
    const render = () => {
      S = G.S();
      const total = G.ZONES.length * 8, got = Object.keys(S.found).length;
      let h = `<div class="prog"><div style="width:${got / total * 100}%"></div><span>${got} / ${total} 발견</span></div>`;
      h += `<div class="ztabs">${G.ZONES.map((Z, i) => { const n = Z.pets.filter((_, r) => S.found[i + '-' + r]).length; return `<button data-z="${i}" class="${i === zi ? 'on' : ''}" style="--c:${Z.ac}">${esc(Z.n)}<small>${n}/8</small></button>`; }).join('')}</div>`;
      h += `<p class="hint">새로운 펫을 처음 얻으면 <b>속도</b>와 <b>돈</b>을 받아요. 알을 기지에 두면 부화해요.</p><div class="pets">`;
      G.ZONES[zi].pets.forEach((name, r) => {
        const f = S.found[zi + '-' + r], R = G.RAR[r];
        h += `<div class="pet ${f ? '' : 'lock'}" style="--c:${R.c}"><div class="pic"><img src="${petThumb(zi, r)}" alt=""></div><b>${f ? esc(name) : '???'}</b><small style="color:${R.c}">${R.n}</small><small>${f ? '$' + G.fmt(G.incomeOf({ z: zi, r, h: true })) + '/s' : `보상 속도+${R.spd}`}</small></div>`;
      });
      body().innerHTML = h + '</div>';
      body().querySelectorAll('.ztabs button').forEach(b => b.onclick = () => { zi = +b.dataset.z; render(); });
      const on = body().querySelector('.ztabs .on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
    };
    render();
  };

  // 기지 관리
  const itemRow = (it, k, extra) => {
    const R = G.RAR[it.r], now = Date.now();
    const pp = it.p || 0, boost = G.isNight(now) ? G.NIGHT.boost : 1;
    const HT = G.hatchTime(it);
    const prog = it.h ? '' : `<div class="bar"><div style="width:${Math.min(100, pp / HT * 100)}%"></div><span>${it.ready ? '펫 우리가 가득 — 우리를 넓히면 부화' : it.t ? `부화 ${Math.max(0, Math.ceil((HT - pp) / boost))}초${boost > 1 ? ' (밤 30배!)' : ''}` : `부화 시간 ${HT}초 · 부화 둥지에 놓으면 시작`}</span></div>`;
    const pic = it.h ? `<img src="${petThumb(it.z, it.r)}" alt="">` : `<div class="eggpic" style="--a:${G.ZONES[it.z].ac};--c:${R.c}"></div>`;
    return `<div class="row" style="--c:${R.c}"><div class="pic">${pic}</div><div class="info"><b>${esc(G.itemName(it))}</b><small style="color:${R.c}">${R.n} · ${esc(G.ZONES[it.z].n)} · ${G.sizeText(it.sz)} · ${G.incomeText(it)}</small><div>${(it.tr || []).map(traitChip).join('')}</div><small class="formula">${G.incomeFormula(it)}${it.h ? '' : ' (부화 후)'}</small>${prog}</div>${extra || ''}</div>`;
  };
  // 알 버튼: 부화 중인 알
  UI.openEggs = () => {
    open('알 · 부화 중', '', 'eggs');
    const render = () => {
      S = G.S();
      const n = S.slots.filter(Boolean).length;
      let h = `<div class="sizeinfo"><b>알 크기에 따라 달라지는 것</b><span>수익 배수 — 큰 알일수록 커져요</span><span>달리는 속도 — 큰 알을 들면 느려져요</span><span>부화 시간 — 큰 알일수록 오래 걸려요</span><em>최종 수익 = 기본 수익 × 변이 배수 × 크기 배수</em></div><p class="hint">기지의 부화 둥지 <b>${n} / ${G.SLOTS}</b> · 밤에는 부화가 30배 빨라요. 부화 전 알은 돈을 벌지 않아요.</p>`;
      if (!n) h += '<div class="row empty">부화 중인 알이 없어요</div>';
      S.slots.forEach((it, k) => { if (it) h += itemRow(it, k, `<button class="buy ghostbtn tobag" data-k="${k}">가방으로</button>`); });
      if (S.bag.length) { h += `<h4 class="sub">가방에 있는 알 ${S.bag.length}개</h4>`; S.bag.forEach((it, i) => { h += itemRow(it, i, `<button class="buy place" data-i="${i}">둥지에 놓기</button>`); }); h += `<button class="ghost" id="placeAll">가방의 알 모두 놓기</button>`; }
      body().innerHTML = h;
      body().querySelectorAll('.tobag').forEach(b => b.onclick = () => { G.slotToBag(+b.dataset.k); render(); });
      body().querySelectorAll('.place').forEach(b => b.onclick = () => { G.placeFromBag(+b.dataset.i); render(); });
      const pa = body().querySelector('#placeAll'); if (pa) pa.onclick = () => { while (S.bag.length && G.placeFromBag(0)); render(); };
    };
    render();
    UI.liveRefresh = (() => { let last = 0; return () => { if (!$('#modal').classList.contains('eggs')) return; const n = performance.now(); if (n - last > 1000) { last = n; const y = body().scrollTop; render(); body().scrollTop = y; } }; })();
  };
  // 펫 버튼: 장착 · 최고 펫 장착 · 특성
  UI.openPets = () => {
    if (G.Tut) G.Tut.petOpened = true;
    open('펫', '', 'petpanel');
    let sel = '';
    const render = () => {
      S = G.S();
      const eq = G.eqCount(), pets = [...S.pets].sort((a, b) => (b.eq - a.eq) || G.fullIncome(b) - G.fullIncome(a));
      let h = `<div class="petTop"><div><b>장착 ${eq} / ${G.EQUIP_MAX}</b><small>장착한 펫만 돈을 벌고 기지에서 돌아다녀요</small></div><button class="big best" id="best">최고 펫 장착</button></div>`;
      h += `<div class="penRow"><span>펫 우리 <b>${S.pets.length} / ${S.penCap}</b></span><button class="buy" id="pen" ${S.money < G.penCost() ? 'disabled' : ''}>우리 +4칸 $${G.fmt(G.penCost())}</button></div>`;
      if (!pets.length) h += '<div class="row empty">아직 펫이 없어요. 알을 부화시키세요!</div>';
      pets.forEach(p => { h += `<div class="sel ${sel === p.id ? 'on' : ''}" data-id="${p.id}">${itemRow(p, 0, `<button class="buy eqbtn ${p.eq ? 'on' : ''}" data-id="${p.id}">${p.eq ? '장착 해제' : '장착'}</button>`)}</div>`; });
      const sp = S.pets.find(p => p.id === sel);
      if (sp) {
        h += `<div class="traitpick"><h4>${esc(G.itemName(sp))}에 바를 변이</h4><div class="grid">`;
        G.TRAITS.forEach((T, i) => { h += `<button class="tp" data-i="${i}" ${S.inv[i] <= 0 ? 'disabled' : ''}>${traitChip(i)}<small>보유 ${S.inv[i]}</small></button>`; });
        h += `</div><button class="ghost" id="goShop">변이 사러 가기</button></div>`;
      }
      body().innerHTML = h;
      $('#best').onclick = () => { G.equipBest(); UI.toast('가장 많이 버는 펫으로 장착했어요!', '#7dffb0'); render(); };
      $('#pen').onclick = () => { if (G.expandPen()) UI.toast('펫 우리가 넓어졌어요!', '#7dffb0'); else UI.toast('돈이 부족해요', '#ff5a6a'); render(); };
      body().querySelectorAll('.sel').forEach(d => d.onclick = () => { sel = d.dataset.id; render(); body().querySelector('.traitpick')?.scrollIntoView({ block: 'nearest' }); });
      body().querySelectorAll('.eqbtn').forEach(b => b.onclick = e => { e.stopPropagation(); const p = S.pets.find(q => q.id === b.dataset.id); const err = G.equipPet(b.dataset.id, !p.eq); if (err) UI.toast(err, '#ffb020'); render(); });
      body().querySelectorAll('.tp').forEach(b => b.onclick = () => { const e = G.applyTrait(sel, +b.dataset.i); UI.toast(e || '변이를 발랐어요!', e ? '#ffb020' : '#7dffb0'); render(); });
      const gs = body().querySelector('#goShop'); if (gs) gs.onclick = () => UI.openShop('trait');
    };
    render();
  };
  UI.openBase = UI.openPets;

  // 판매
  UI.openSell = () => {
    open('판매소', '', 'sell');
    const render = () => {
      S = G.S();
      let h = `${money()}<p class="hint">펫은 알보다 2배 비싸요. 크기가 클수록 비싸요.</p>`;
      const any = S.slots.some(Boolean) || S.bag.length > 0 || S.pets.length > 0;
      if (!any) h += '<div class="row empty">팔 것이 없어요. 알을 훔쳐 오세요!</div>';
      if (S.bag.length) h += '<h4 class="sub">가방</h4>';
      S.bag.forEach((it, i) => { h += itemRow(it, i, `<button class="buy" data-g="${i}">$${G.fmt(G.sellOf(it))}</button>`); });
      if (S.slots.some(Boolean)) h += '<h4 class="sub">부화 중인 알</h4>';
      S.slots.forEach((it, k) => { if (it) h += itemRow(it, k, `<button class="buy" data-k="${k}">$${G.fmt(G.sellOf(it))}</button>`); });
      if (S.pets.length) h += '<h4 class="sub">펫</h4>';
      S.pets.forEach(p => { h += itemRow(p, 0, `<button class="buy" data-p="${p.id}">$${G.fmt(G.sellOf(p))}</button>`); });
      if (any) h += `<button class="ghost" id="sellLow">일반·드문 전부 판매 (장착 펫 제외)</button>`;
      body().innerHTML = h;
      body().querySelectorAll('.buy').forEach(b => b.onclick = () => { const v = b.dataset.g !== undefined ? G.sellBag(+b.dataset.g) : b.dataset.p ? G.sellPet(b.dataset.p) : G.sellSlot(+b.dataset.k); UI.toast(`$${G.fmt(v)} 획득!`, '#ffd84a'); render(); });
      const sl = body().querySelector('#sellLow');
      if (sl) sl.onclick = () => { let v = 0; S.slots.forEach((it, k) => { if (it && it.r <= 1) v += G.sellSlot(k); }); for (let i = S.bag.length - 1; i >= 0; i--) if (S.bag[i].r <= 1) v += G.sellBag(i); S.pets.filter(p => p.r <= 1 && !p.eq).forEach(p => v += G.sellPet(p.id)); UI.toast(`$${G.fmt(v)} 획득!`, '#ffd84a'); render(); };
    };
    render();
  };

  // 퓨즈 (기지 + 가방에서 고르기, 결과는 가방으로)
  UI.openFuse = () => {
    open('퓨즈 머신', '', 'fuse');
    let pick = [], busy = false;
    const render = () => {
      S = G.S();
      pick = pick.filter(r => G.getRef(r));
      const r0 = pick.length ? G.getRef(pick[0]).r : -1;
      let h = `<p class="hint">같은 등급 3개를 넣으면 <b>한 단계 높은 등급의 알</b>이 가방에 들어와요. 지역은 가장 높은 것, 변이는 최대 3개까지 이어져요.</p>`;
      h += `<div class="fslots">${[0, 1, 2].map(i => { const it = pick[i] ? G.getRef(pick[i]) : null; return `<div class="fs" style="--c:${it ? G.RAR[it.r].c : '#556'}">${it ? esc(G.itemName(it)) : '+'}</div>`; }).join('')}<div class="arrow">→</div><div class="fs out" style="--c:${r0 >= 0 && r0 < 7 ? G.RAR[r0 + 1].c : '#556'}">${r0 >= 0 && r0 < 7 ? G.RAR[r0 + 1].n + ' 알' : '?'}</div></div>`;
      h += `<button class="big" id="doFuse" ${pick.length === 3 && !busy ? '' : 'disabled'}>${busy ? '퓨즈 중…' : '퓨즈!'}</button>`;
      const row = (it, ref) => { const ok = it.r < 7 && (r0 < 0 || it.r === r0); return `<div class="sel ${pick.includes(ref) ? 'on' : ''} ${ok ? '' : 'dim'}" data-r="${ref}">${itemRow(it, 0)}</div>`; };
      if (S.bag.length) h += '<h4 class="sub">가방</h4>';
      S.bag.forEach((it, i) => { h += row(it, 'g' + i); });
      if (S.slots.some(Boolean)) h += '<h4 class="sub">부화 중인 알</h4>';
      S.slots.forEach((it, k) => { if (it) h += row(it, 'b' + k); });
      if (S.pets.length) h += '<h4 class="sub">펫</h4>';
      S.pets.forEach(p => { h += row(p, 'p' + p.id); });
      body().innerHTML = h;
      body().querySelectorAll('.sel').forEach(d => d.onclick = () => {
        if (busy) return;
        const ref = d.dataset.r, it = G.getRef(ref);
        if (pick.includes(ref)) pick = pick.filter(q => q !== ref);
        else if (pick.length < 3 && it.r < 7 && (r0 < 0 || it.r === r0)) pick.push(ref);
        render();
      });
      body().querySelector('#doFuse').onclick = async () => {
        busy = true; render();
        const it = await G.fuse(pick);
        busy = false; pick = [];
        if (it) UI.popup('퓨즈 성공!', `${esc(G.itemName(it))}이(가) 가방에 들어갔어요`, G.RAR[it.r].c);
        if ($('#modalBg').classList.contains('show') && $('#modal').classList.contains('fuse')) render();
      };
    };
    render();
  };

  // 랭킹
  UI.openRank = async () => {
    open(G.room ? `랭킹 · ${esc(G.roomLabel())}` : '랭킹 · 전체', '<p class="hint">불러오는 중…</p>', 'rank');
    G.cloud.save();
    const rows = await G.cloud.top();
    if (!$('#modal').classList.contains('rank')) return;
    const me = G.S();
    body().innerHTML = rows.length ? `<ol class="rank">${rows.map((r, i) => `<li class="${r.nickname === me.name ? 'me' : ''}"><span class="n">${i + 1}</span><b>${esc(r.nickname)}</b><small>도감 ${r.discovered}</small><em>$${G.fmt(r.income)}/s</em></li>`).join('')}</ol>` : '<p class="hint">랭킹 서버에 연결할 수 없어요. 게임 진행은 이 기기에 저장돼요.</p>';
    W_draw(rows);
  };
  function W_draw(rows) { if (rows.length && G.W.drawBoard) G.W.drawBoard(rows); }

  // 설정
  UI.openSettings = () => {
    S = G.S();
    open('설정', `
      <label class="f">닉네임<input id="nick" maxlength="16" value="${esc(S.name)}"></label>
      <div class="f">그래픽 <div class="seg">${['low', 'mid', 'high'].map(q => `<button data-q="${q}" class="${G.quality === q ? 'on' : ''}">${{ low: '낮음', mid: '보통', high: '높음' }[q]}</button>`).join('')}</div></div>
      <div class="f">소리 <div class="seg"><button id="snd" class="${muted ? '' : 'on'}">${muted ? '꺼짐' : '켜짐'}</button></div></div>
      <label class="f">반 코드 (같은 코드끼리만 만나요)<input id="roomIn" maxlength="12" placeholder="예: 4-4" value="${esc(G.room)}"></label><button class="ghost" id="roomSet">반 바꾸기 (다시 시작돼요)</button>
      <button class="ghost" id="tutAgain">튜토리얼 다시 보기</button>
      <button class="ghost" id="admOpen">관리자 (선생님)</button>
      <div class="f">이어하기 코드 <code>${esc(S.id)}</code><small>다른 기기에서 이 코드를 넣으면 이어서 할 수 있어요</small></div>
      <label class="f">코드로 불러오기<input id="code" placeholder="코드 붙여넣기"></label><button class="ghost" id="loadCode">불러오기</button>
      <p class="hint">조작: WASD/방향키 이동 · 스페이스 점프 · E 행동 · 마우스 드래그 시점 · 휠 확대<br>태블릿: 왼쪽 화면 드래그 이동 · 오른쪽 드래그 시점 · 두 손가락 확대</p>
      <button class="danger" id="reset">처음부터 다시 하기</button>`, 'set');
    $('#nick').onchange = e => { S.name = e.target.value.trim().slice(0, 16) || S.name; G.saveNow(); UI.toast('닉네임 변경!', '#7dffb0'); };
    body().querySelectorAll('[data-q]').forEach(b => b.onclick = () => { G.ls.set('egg_q', b.dataset.q); G.saveNow(); location.reload(); });
    $('#snd').onclick = () => { muted = !muted; G.ls.set('egg_mute', muted ? '1' : '0'); UI.openSettings(); };
    $('#loadCode').onclick = async () => { const ok = await G.importCode($('#code').value); if (!ok) UI.toast('코드를 찾을 수 없어요', '#ff5a6a'); };
    $('#roomSet').onclick = () => { G.ls.set('egg_room', G.cleanRoom($('#roomIn').value)); G.saveNow(); location.reload(); };
    $('#tutAgain').onclick = () => { G.Tut.restart(); UI.close(); };
    if (G.Admin) G.Admin.bindButton();
    let armed = false;
    $('#reset').onclick = e => { if (!armed) { armed = true; e.target.textContent = '정말요? 한 번 더 누르면 초기화'; return; } G.resetSave(); };
  };
})();
