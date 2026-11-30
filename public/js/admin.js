// ===== 관리자 패널 (선생님용, 비밀번호로 열기) =====
(function () {
  const PW = '0412';
  const A = G.Admin = { unlocked: false };
  G.fly = false; G.noclip = false;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LABEL = { money: '돈 지급', double: '돈 2배', speed: '속도 설정', trait: '변이 지급', egg: '알 지급', hatch: '알 즉시 부화' };

  function makeEgg(z, r, sz, tr) {
    return { id: G.uid(), z, r, sz, tr: tr || [], h: false, t: 0, p: 0 };
  }

  // 명령 적용 (내 기기 또는 방송으로 받은 기기 모두 여기서 처리)
  A.apply = (c, from) => {
    const S = G.S();
    switch (c.cmd) {
      case 'money': S.money += +c.n || 0; break;
      case 'double': S.money *= 2; break;
      case 'speed': S.speed = Math.max(0, +c.n || 0); break;
      case 'trait': { const ti = +c.ti | 0; if (G.TRAITS[ti]) S.inv[ti] = (S.inv[ti] || 0) + Math.max(1, +c.n | 0); break; }
      case 'egg': {
        const z = +c.z | 0, r = +c.r | 0;
        if (!G.ZONES[z] || !G.RAR[r]) return;
        S.bag.push(makeEgg(z, r, Math.min(3, Math.max(0.6, +c.sz || 1))));
        break;
      }
      case 'hatch': {
        (S.slots || []).forEach(it => { if (it && !it.h) it.p = G.hatchTime(it); });
        break;
      }
      default: return;
    }
    G.saveNow();
    if (from !== undefined) G.ui.toast(`선생님이 ${LABEL[c.cmd] || '지급'}을 해주셨어요!`, '#ffd84a');
  };

  // 대상: 'me' 내 기기, 'all' 전체 서버, 그 밖에는 플레이어 sid
  function send(to, c) {
    if (to === 'me') return A.apply(c);
    if (!G.MP || !G.MP.ok) return G.ui.toast('온라인 연결이 없어요. 전체/개별 지급은 연결 후 가능해요', '#ff5a6a');
    G.MP.send('admin', Object.assign({ to }, c));
    if (to === 'all') A.apply(c);
    G.ui.toast('지급했어요', '#7dffb0');
  }

  A.open = () => {
    if (A.unlocked) return A.panel();
    $('#modal').innerHTML = `<header><h2>관리자</h2><button class="x" aria-label="닫기">✕</button></header>
      <div class="body"><label class="f">비밀번호<input id="admPw" type="password" inputmode="numeric" maxlength="8"></label>
      <button id="admGo">들어가기</button></div>`;
    $('#modal .x').onclick = G.ui.close;
    $('#modalBg').classList.add('show');
    const go = () => {
      if ($('#admPw').value === PW) { A.unlocked = true; A.panel(); }
      else { G.sfx('no'); G.ui.toast('비밀번호가 틀려요', '#ff5a6a'); }
    };
    $('#admGo').onclick = go;
    $('#admPw').onkeydown = e => { if (e.key === 'Enter') go(); };
    setTimeout(() => $('#admPw') && $('#admPw').focus(), 50);
  };

  A.panel = () => {
    const S = G.S();
    const players = G.MP ? [...G.MP.others.entries()] : [];
    const targets = `<option value="me">나 (내 기기)</option><option value="all">전체 서버 (모든 접속자)</option>` +
      players.map(([sid, o]) => `<option value="${esc(sid)}">${esc(o.name)}</option>`).join('');
    const cmds = Object.entries(LABEL).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    const traits = G.TRAITS.map((t, i) => `<option value="${i}">${esc(t.n)} ×${t.m}</option>`).join('');
    const zones = G.ZONES.map((z, i) => `<option value="${i}">${esc(z.n)}</option>`).join('');
    const rars = G.RAR.map((r, i) => `<option value="${i}">${esc(r.n)}</option>`).join('');
    $('#modal').innerHTML = `<header><h2>관리자</h2><button class="x" aria-label="닫기">✕</button></header>
      <div class="body">
        <p class="hint">내 현재 돈 $${G.fmt(S.money)} · 속도 ${G.fmt(S.speed)}</p>
        <div class="f">대상 <select id="admTo">${targets}</select></div>
        <div class="f">명령 <select id="admCmd">${cmds}</select></div>
        <label class="f">값 (돈·속도·변이 개수)<input id="admN" type="number" value="1000" min="0"></label>
        <div class="f">변이 <select id="admTi">${traits}</select></div>
        <div class="f">알 지역 <select id="admZ">${zones}</select></div>
        <div class="f">알 등급 <select id="admR">${rars}</select></div>
        <label class="f">알 크기 (0.6~3)<input id="admSz" type="number" step="0.1" value="1" min="0.6" max="3"></label>
        <button id="admRun">실행</button>
        <div class="f">빠른 실행 (내 기기)
          <div class="seg">
            <button id="admMe2">돈 2배</button>
            <button id="admSpeedMax">속도 100만</button>
            <button id="admHatch">내 알 즉시 부화</button>
          </div>
        </div>
        <div class="f">이동 기능 (내 기기)
          <div class="seg">
            <button id="admFly" class="${G.fly ? 'on' : ''}">비행 ${G.fly ? '끄기' : '켜기'}</button>
            <button id="admNoclip" class="${G.noclip ? 'on' : ''}">벽 통과 ${G.noclip ? '끄기' : '켜기'}</button>
          </div>
          <small>비행: 스페이스 위 · Shift 아래 · 벽 통과 중에는 벽·장애물을 무시해요</small>
        </div>
        <button class="ghost" id="admRefresh">접속자 목록 새로고침</button>
      </div>`;
    $('#modal .x').onclick = G.ui.close;
    $('#modalBg').classList.add('show');
    const val = id => $(id).value;
    $('#admRun').onclick = () => {
      const cmd = val('#admCmd');
      const c = { cmd, n: +val('#admN') || 0, ti: +val('#admTi'), z: +val('#admZ'), r: +val('#admR'), sz: +val('#admSz') || 1 };
            send(val('#admTo'), c);
      G.ui.bag && G.ui.bag();
    };
    $('#admMe2').onclick = () => send('me', { cmd: 'double' });
    $('#admHatch').onclick = () => send('me', { cmd: 'hatch' });
    $('#admSpeedMax').onclick = () => send('me', { cmd: 'speed', n: 1e6 });
    $('#admFly').onclick = () => { G.fly = !G.fly; document.body.classList.toggle('flying', G.fly); A.panel(); };
    $('#admNoclip').onclick = () => { G.noclip = !G.noclip; A.panel(); };
    $('#admRefresh').onclick = () => A.panel();
  };

  // 모바일 상승/하강 버튼 (비행 중에만 보임)
  const holdBtn = (id, key) => {
    const el = document.getElementById(id); if (!el) return;
    const on = e => { e.preventDefault(); e.stopPropagation(); G[key] = true; el.setPointerCapture && el.setPointerCapture(e.pointerId); };
    const off = () => { G[key] = false; };
    el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off);
    el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
  };
  holdBtn('btnUp', 'flyUp'); holdBtn('btnDown', 'flyDown');

  // 화면 구석의 관리자 버튼 (설정 밖)
  const fab = document.createElement('button');
  fab.id = 'btnAdmin'; fab.textContent = '관리자'; fab.title = '선생님 전용';
  fab.onclick = () => A.open();
  document.body.appendChild(fab);
})();
