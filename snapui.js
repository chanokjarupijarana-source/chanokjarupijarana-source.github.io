/* SmartWarehouse V11.50 — แถบ "ข้อมูล ณ …" + ปุ่ม "ขอข้อมูลล่าสุด" บนหน้า Dashboard (เฉพาะ iPhone view)
 * V11.66: ปุ่มสลับโหมด ข้อมูลจริง ↔ ข้อมูลสมมติ (Demo) · กลับข้อมูลจริงต้องใส่รหัสดูข้อมูลทุกครั้ง
 * V11.72: แถบย่อเป็นปุ่มเล็กเองหลัง 8 วินาที · ลากย้ายตำแหน่งได้ (จำไว้) · ป้าย DEMO เล็กมุมซ้ายบน
 *         ซูมหน้าด้วย 2 นิ้วแล้วแถบ/ป้ายไม่ขยายตามจนบังจอ */
(function () {
  'use strict';
  if (window.__swhSnapUi) return; window.__swhSnapUi = true;
  var TITLE = 'SWH-REFRESH', AUTO_MIN = 30, WAIT_MAX = 15 * 60 * 1000, RK = 'swh-iv-req';
  var info = null, timer = null, el = null, msgEl = null, btn = null, stateTxt = '';
  var s = (screen.width && screen.width < 1000) ? Math.max(1, Math.min(4, (window.innerWidth || 1440) / screen.width)) : 1;

  function ask(msg, wait) {
    return new Promise(function (res) {
      var sw = navigator.serviceWorker && navigator.serviceWorker.controller; if (!sw) return res(null);
      var ch = new MessageChannel(); ch.port1.onmessage = function (e) { res(e.data); }; sw.postMessage(msg, [ch.port2]);
      setTimeout(function () { res(null); }, wait || 4000);
    });
  }
  function fmt(iso) { try { return new Date(iso).toLocaleString('th-TH', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } }
  function ago(iso) {
    var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return 'เมื่อสักครู่'; if (m < 60) return m + ' นาทีก่อน'; if (m < 48 * 60) return Math.round(m / 60) + ' ชม.ก่อน'; return Math.round(m / 1440) + ' วันก่อน';
  }
  function css() {
    var st = document.createElement('style');
    st.textContent = '#swhSnap{position:fixed;left:0;top:0;transform-origin:0 0;touch-action:none;-webkit-user-select:none;user-select:none;z-index:2147483000;background:#0b1f36ee;color:#fff;border:1px solid #2d5a8a;' +
      'border-radius:' + (14 * s) + 'px;padding:' + (8 * s) + 'px ' + (12 * s) + 'px;font:' + (13 * s) + 'px/1.35 -apple-system,Segoe UI,Tahoma,sans-serif;box-shadow:0 ' + (6 * s) + 'px ' + (24 * s) + 'px #0007;max-width:' + (360 * s) + 'px}' +
      '#swhSnap b{font-weight:600}#swhSnap .r{display:flex;align-items:center;gap:' + (8 * s) + 'px}' +
      '#swhSnap button{font:inherit;font-weight:600;border:0;border-radius:' + (10 * s) + 'px;padding:' + (6 * s) + 'px ' + (10 * s) + 'px;background:#2f80ed;color:#fff;white-space:nowrap}' +
      '#swhSnap button:disabled{opacity:.55}#swhSnap .m{margin-top:' + (4 * s) + 'px;color:#bcd3ee;font-size:' + (12 * s) + 'px}#swhSnap .m:empty{display:none}' +
      '#swhSnap .x{background:transparent;color:#9db4cf;padding:0 ' + (4 * s) + 'px}#swhSnap.min .m,#swhSnap.min .t,#swhSnap.min [data-a=req],#swhSnap.min [data-a=mode],#swhSnap.min [data-a=diag]{display:none}' +
      '#swhSnap.min{padding:' + (6 * s) + 'px ' + (8 * s) + 'px;border-radius:999px;opacity:.88}#swhSnap.min [data-a=min]{color:#fff;font-size:' + (16 * s) + 'px;padding:0 ' + (2 * s) + 'px}' +
      '#swhSnap button.dm{background:#7c3aed}#swhSnap.demo{background:#3b1d6eee;border-color:#a78bfa}#swhSnap.demo button.dm{background:#0f766e}' +
      '#swhDemoBadge{position:fixed;left:0;top:0;transform-origin:0 0;z-index:2147483000;background:#7c3aedd9;color:#fff;border-radius:999px;padding:' + (2 * s) + 'px ' + (8 * s) + 'px;' +
      'font:700 ' + (10 * s) + 'px/1.3 -apple-system,Segoe UI,Tahoma,sans-serif;pointer-events:none;letter-spacing:.03em}' +
      '#swhPw{position:fixed;inset:0;z-index:2147483600;background:#0009;display:flex;align-items:center;justify-content:center}' +
      '#swhPw form{width:' + (340 * s) + 'px;max-width:92vw;background:#0f2540;color:#e8f0fa;border:1px solid #33597f;border-radius:' + (16 * s) + 'px;padding:' + (20 * s) + 'px;font:' + (15 * s) + 'px/1.45 -apple-system,Segoe UI,Tahoma,sans-serif}' +
      '#swhPw input{width:100%;box-sizing:border-box;font-size:' + (17 * s) + 'px;padding:' + (10 * s) + 'px;border-radius:' + (10 * s) + 'px;border:1px solid #33597f;background:#0a1b30;color:#fff;margin:' + (8 * s) + 'px 0}' +
      '#swhPw .b{display:flex;gap:' + (8 * s) + 'px}#swhPw button{flex:1;font:inherit;font-weight:600;border:0;border-radius:' + (10 * s) + 'px;padding:' + (10 * s) + 'px;background:#2f80ed;color:#fff}#swhPw button.c{background:#33597f}#swhPw .e{color:#ff9a9a;min-height:1.4em;font-size:' + (13 * s) + 'px}';
    document.head.appendChild(st);
  }
  function render() {
    if (!el) {
      css(); el = document.createElement('div'); el.id = 'swhSnap';
      el.innerHTML = '<div class="r"><span class="t"></span><button type="button" data-a="req">ขอข้อมูลล่าสุด</button><button type="button" class="dm" data-a="mode"></button><button type="button" class="x" data-a="diag" title="ตรวจการทำงานโหมด Demo" hidden>ⓘ</button><button type="button" class="x" data-a="min" title="ย่อ">–</button></div><div class="m"></div>';
      document.body.appendChild(el); msgEl = el.querySelector('.m'); btn = el.querySelector('[data-a=req]');
      el.addEventListener('click', function (e) {
        if (justDragged) { e.stopPropagation(); e.preventDefault(); return; }   // ลากย้าย ไม่ใช่กดปุ่ม
        var a = e.target && e.target.getAttribute('data-a');
        if (a === 'req') request(true);
        if (a === 'mode') switchMode(demo() ? 'real' : 'demo');
        if (a === 'diag') showDiag();
        if (a === 'min') { el.classList.toggle('min'); render(); }
        else if (a && el.classList.contains('min')) { el.classList.remove('min'); render(); }
        poke();
      }, true);
      dragInit();
      ['resize', 'orientationchange'].forEach(function (t) { window.addEventListener(t, placeAll); });
      if (window.visualViewport) { visualViewport.addEventListener('resize', placeAll); visualViewport.addEventListener('scroll', placeAll); }
      poke();
    }
    el.classList.toggle('demo', demo());
    el.querySelector('.t').innerHTML = demo() ? '🎭 <b>ข้อมูลสมมติ (Demo)</b>' : '📱 ข้อมูล ณ <b>' + fmt(info.meta.at) + '</b> (' + ago(info.meta.at) + ')';
    btn.hidden = demo();
    el.querySelector('[data-a=diag]').hidden = !demo();
    el.querySelector('[data-a=mode]').textContent = demo() ? '🔒 ข้อมูลจริง' : '🎭 Demo';
    el.querySelector('[data-a=mode]').title = demo() ? 'กลับไปดูข้อมูลจริง (ต้องใส่รหัสดูข้อมูล)' : 'สลับเป็นข้อมูลสมมติ ไว้เปิดให้คนอื่นดู';
    var mn = el.querySelector('[data-a=min]'), small = el.classList.contains('min');
    mn.textContent = small ? (demo() ? '🎭' : '📱') : '–'; mn.title = small ? 'แสดงแถบ (ลากเพื่อย้ายได้)' : 'ย่อ (ลากเพื่อย้ายได้)';
    var bd = document.getElementById('swhDemoBadge');
    if (demo() && !bd) { bd = document.createElement('div'); bd.id = 'swhDemoBadge'; bd.textContent = 'DEMO · ข้อมูลสมมติ'; document.body.appendChild(bd); }
    if (!demo() && bd) bd.remove();
    msgEl.textContent = stateTxt;
    placeAll();
  }

  // ---- V11.72: ย่อเอง / ลากย้าย / ไม่ขยายตามการซูมหน้า
  var POS_KEY = 'swh-iv-barpos', pos = { x: 1, y: 0.55 }, idleT = null, dragging = null, justDragged = false;
  try { var sp = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); if (sp && sp.x >= 0 && sp.x <= 1 && sp.y >= 0 && sp.y <= 1) pos = sp; } catch (e) { }
  function poke() {                       // มีการแตะ → นับใหม่ 8 วินาทีแล้วย่อเป็นปุ่มเล็ก
    clearTimeout(idleT);
    idleT = setTimeout(function () { if (el && !stateTxt && !el.classList.contains('min') && !dragging) { el.classList.add('min'); render(); } }, 8000);
  }
  function vv() {
    var v = window.visualViewport;
    return v ? { k: v.scale || 1, x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height } : { k: 1, x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
  }
  // ซูมเพิ่มจากขนาดปกติของหน้า (iPhone เปิดหน้า PC แบบย่อทั้งหน้า: ขนาดปกติ = 1/s)
  function zoom(v) { return Math.max(1, (v.k || 1) * s); }
  function place(node, fx, fy) {
    if (!node) return;
    var v = vv(), k = zoom(v), m = 10 * s / k;
    var w = node.offsetWidth / k, h = node.offsetHeight / k;
    node.style.transform = k > 1.01 ? 'scale(' + (1 / k) + ')' : '';
    node.style.left = Math.round(v.x + m + fx * Math.max(0, v.w - w - 2 * m)) + 'px';
    node.style.top = Math.round(v.y + m + fy * Math.max(0, v.h - h - 2 * m)) + 'px';
  }
  function placeAll() { place(el, pos.x, pos.y); place(document.getElementById('swhDemoBadge'), 0, 0); }
  function dragInit() {
    el.addEventListener('pointerdown', function (e) {
      dragging = { id: e.pointerId, sx: e.clientX, sy: e.clientY, l: el.getBoundingClientRect(), moved: false };
    });
    el.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== dragging.id) return;
      var dx = e.clientX - dragging.sx, dy = e.clientY - dragging.sy;
      if (!dragging.moved && Math.hypot(dx, dy) < 8) return;
      if (!dragging.moved) { dragging.moved = true; try { el.setPointerCapture(e.pointerId); } catch (x) { } }
      var v = vv(), k = zoom(v), m = 10 * s / k, w = el.offsetWidth / k, h = el.offsetHeight / k;
      var left = dragging.l.left + dx, top = dragging.l.top + dy;            // พิกัดบนจอที่เห็น (client)
      pos = { x: Math.min(1, Math.max(0, (left - v.x - m) / Math.max(1, v.w - w - 2 * m))), y: Math.min(1, Math.max(0, (top - v.y - m) / Math.max(1, v.h - h - 2 * m))) };
      placeAll(); e.preventDefault();
    });
    function end(e) {
      if (!dragging || e.pointerId !== dragging.id) return;
      if (dragging.moved) { justDragged = true; setTimeout(function () { justDragged = false; }, 50); try { localStorage.setItem(POS_KEY, JSON.stringify(pos)); } catch (x) { } }
      dragging = null; poke();
    }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  function say(t) { stateTxt = t; if (el) render(); }

  // ---- Login อัตโนมัติ (สำเนาไม่มีรหัสผ่านจริง — Service Worker ตอบเอง)
  function autoLogin() {
    var tries = 0, done = false;
    (function chk() {
      var g = document.getElementById('swAuthGate'), f = document.getElementById('swAuthForm');
      if (!done && g && f && !g.hidden && window.WMS && window.WMS.supabaseClient) {
        done = true;
        var e = document.getElementById('swAuthEmail'), p = document.getElementById('swAuthPassword');
        e.value = (info && info.meta.user && info.meta.user.email) || 'snapshot@view'; p.value = 'snapshot';
        if (f.requestSubmit) f.requestSubmit(); else document.getElementById('swAuthSubmit').click();
      }
      if (!done && ++tries < 120) setTimeout(chk, 250);
    })();
  }

  // ---- GitHub (ใช้ Token ที่อยู่ในสำเนาเข้ารหัส — สิทธิ์เฉพาะ repo นี้)
  function gh(method, path, body) {
    var g = info.meta.gh, api = (g.api || 'https://api.github.com').replace(/\/$/, '');
    return fetch(api + '/repos/' + g.owner + '/' + g.repo + path, {
      method: method, cache: 'no-store',
      headers: { Authorization: 'Bearer ' + g.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { if (!r.ok) throw new Error('GitHub HTTP ' + r.status + (j && j.message ? ' · ' + j.message : '')); return j; }); });
  }
  function saved() { try { return JSON.parse(localStorage.getItem(RK) || 'null'); } catch (e) { return null; } }
  function save(v) { try { if (v) localStorage.setItem(RK, JSON.stringify(v)); else localStorage.removeItem(RK); } catch (e) { } }

  function request(manual) {
    if (demo()) return;
    var cur = saved();
    if (cur && Date.now() - cur.t < WAIT_MAX && cur.sid === info.sid) { watch(); return; }
    if (btn) btn.disabled = true;
    say('กำลังส่งคำขอไปที่ Main1…');
    gh('GET', '/issues?state=open&per_page=30').then(function (list) {
      var ex = (list || []).filter(function (i) { return String(i.title || '').indexOf(TITLE) === 0 && !i.pull_request; })[0];
      return ex || gh('POST', '/issues', { title: TITLE, body: 'ขอข้อมูลล่าสุดจาก iPhone · ' + new Date().toLocaleString('th-TH') + (manual ? '' : ' (อัตโนมัติเมื่อเปิดแอป)') });
    }).then(function (iss) {
      save({ n: iss.number, t: Date.now(), sid: info.sid }); watch();
    }).catch(function (e) {
      if (btn) btn.disabled = false; say('ส่งคำขอไม่สำเร็จ: ' + e.message);
    });
  }
  function watch() {
    clearTimeout(timer);
    var cur = saved(); if (!cur) return;
    if (btn) btn.disabled = true;
    var n = 0;
    (function loop() {
      if (Date.now() - cur.t > WAIT_MAX) { save(null); if (btn) btn.disabled = false; say('ยังไม่ได้ข้อมูลใหม่ — Main1 อาจไม่ได้เปิด LIVE อยู่ (คำขอยังค้างไว้ จะได้ข้อมูลเมื่อ Main1 เปิด)'); return; }
      fetch('/snap.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (sj) {
        if (sj && sj.id && sj.id !== info.sid) { save(null); say('ข้อมูลใหม่มาแล้ว (' + fmt(sj.at) + ') — กำลังโหลด…'); setTimeout(function () { location.href = '/?u=' + sj.id; }, 600); return true; }
      }).catch(function () { }).then(function (moved) {
        if (moved) return;
        var p = (n++ % 2 === 0) ? gh('GET', '/issues/' + cur.n).then(function (i) {
          var t = String(i.title || ''), mins = Math.round((Date.now() - cur.t) / 60000);
          if (i.state === 'open' && t.indexOf('กำลังเก็บ') >= 0) say('Main1 กำลังเก็บข้อมูลทุกหน้า… (' + mins + ' นาที)');
          else if (i.state === 'open') say('ส่งคำขอแล้ว · รอ Main1 รับคำขอ (เช็กทุก 1 นาที)… ' + (mins ? '(' + mins + ' นาที)' : ''));
          else if (t.indexOf('ผิดพลาด') >= 0) { save(null); if (btn) btn.disabled = false; say('Main1 แจ้ง' + t.slice(t.indexOf('ผิดพลาด'))); return 'stop'; }
          else say('Main1 อัปโหลดเสร็จแล้ว · รอ GitHub เผยแพร่ (~1 นาที)…');
        }).catch(function () { }) : Promise.resolve();
        p.then(function (r) { if (r !== 'stop') timer = setTimeout(loop, 10000); });
      });
    })();
  }

  // ---- V11.66 สลับโหมด ข้อมูลจริง ↔ ข้อมูลสมมติ (Demo)
  function demo() { return !!(info && info.mode === 'demo'); }
  function idb() { return new Promise(function (res, rej) { var r = indexedDB.open('swh-iv', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv', { keyPath: 'id' }); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function kv(id, val) {
    return idb().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('kv', val === undefined ? 'readonly' : 'readwrite'), st = t.objectStore('kv');
        var r = val === undefined ? st.get(id) : st.put(Object.assign({ id: id }, val));
        t.oncomplete = function () { d.close(); res(val === undefined ? (r.result || null) : true); }; t.onerror = function () { d.close(); rej(t.error); };
      });
    });
  }
  function u8(b) { return Uint8Array.from(atob(b), function (c) { return c.charCodeAt(0); }); }
  function checkPassword(pw) {   // ตรวจรหัสดูข้อมูลกับสำเนาล่าสุด (PBKDF2 + AES-GCM ในเครื่อง ไม่ส่งรหัสไปไหน)
    return kv('check').catch(function () { return null; }).then(function (c) {
      return c && c.check ? c : fetch('/snap.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); });
    }).then(function (sn) {
      if (!sn || !sn.check) throw new Error('ตรวจรหัสไม่ได้ — ต่ออินเทอร์เน็ตแล้วลองใหม่');
      return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (base) {
        var salt = new Uint8Array(sn.salt.match(/../g).map(function (x) { return parseInt(x, 16); }));
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: sn.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      }).then(function (key) {
        var buf = u8(sn.check), n = new DataView(buf.buffer).getUint32(0);
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.subarray(4, 16) }, key, buf.subarray(16, 16 + n));
      }).then(function (p) { return new TextDecoder().decode(p) === 'SMARTWH-OK'; }, function () { return false; });
    });
  }
  function askPw() {
    return new Promise(function (res) {
      var w = document.createElement('div'); w.id = 'swhPw';
      w.innerHTML = '<form><b>กลับไปดูข้อมูลจริง</b><div>ใส่รหัสดูข้อมูล (รหัสเดียวกับตอนเปิดแอปครั้งแรก)</div><input type="password" autocomplete="current-password"><div class="e"></div><div class="b"><button type="button" class="c">ยกเลิก</button><button type="submit">ยืนยัน</button></div></form>';
      document.body.appendChild(w);
      var f = w.querySelector('form'), inp = w.querySelector('input'), er = w.querySelector('.e'), ok = w.querySelector('button[type=submit]');
      inp.focus();
      w.querySelector('.c').onclick = function () { w.remove(); res(false); };
      f.onsubmit = function (ev) {
        ev.preventDefault(); ok.disabled = true; er.textContent = 'กำลังตรวจรหัส…';
        checkPassword(inp.value).then(function (good) {
          if (good) { w.remove(); res(true); } else { er.textContent = 'รหัสไม่ถูกต้อง'; ok.disabled = false; inp.select(); }
        }, function (e) { er.textContent = e.message; ok.disabled = false; });
      };
    });
  }
  // แยกข้อมูลที่หน้า Dashboard เก็บในเครื่อง (localStorage / IndexedDB) ของแต่ละโหมด — ข้อมูลจริงที่ค้างอยู่ไม่โผล่ในโหมด Demo
  function isolate(from, to) {
    var keep = function (k) { return /^swh-iv/.test(k); }, saveLs = {};
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (!keep(k)) saveLs[k] = localStorage.getItem(k); }
    return kv('ls-' + from, { v: saveLs }).then(function () { return kv('ls-' + to); }).then(function (rec) {
      Object.keys(saveLs).forEach(function (k) { localStorage.removeItem(k); });
      try { sessionStorage.clear(); } catch (e) { }
      var v = (rec && rec.v) || {}; Object.keys(v).forEach(function (k) { try { localStorage.setItem(k, v[k]); } catch (e) { } });
      var dbs = indexedDB.databases ? indexedDB.databases() : Promise.resolve([]);
      return dbs.then(function (list) {
        return Promise.all((list || []).filter(function (d) { return d.name && d.name !== 'swh-iv'; }).map(function (d) {
          return new Promise(function (r) { var q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = function () { r(); }; });
        }));
      }).catch(function () { });
    });
  }
  function switchMode(to) {
    var from = demo() ? 'demo' : 'real';
    if (to === from) return;
    var gate = to === 'real' ? askPw() : Promise.resolve(confirm('สลับเป็นข้อมูลสมมติ (Demo)?\n\nรหัส/ชื่อ Model และตัวเลขจำนวนจะถูกเปลี่ยนทุกหน้า ไว้เปิดให้คนอื่นดู\nกลับข้อมูลจริงต้องใส่รหัสดูข้อมูล'));
    gate.then(function (go) {
      if (!go) return;
      say(to === 'demo' ? 'กำลังสลับเป็นข้อมูลสมมติ…' : 'กำลังกลับข้อมูลจริง…');
      return isolate(from, to).then(function () { return ask({ type: 'setMode', mode: to }); }).then(function () {
        if (to !== 'demo') return;
        say('กำลังเตรียมข้อมูลสมมติ… (ครั้งแรกของแต่ละสำเนาอาจใช้ 1–2 นาที)');      // V11.67: เตรียมก่อนเปิดหน้า กันหน้า Dashboard รอนานจนหมดเวลา
        return ask({ type: 'warm' }, 240000);
      }).then(function () { location.replace('/dashboard'); });
    });
  }

  function showDiag() {   // V11.67: สรุปการทำงานโหมด Demo (ชื่อ endpoint / สถานะ / เวลา เท่านั้น — ไม่มีข้อมูลจริง)
    ask({ type: 'diag' }).then(function (x) {
      var w = document.createElement('div'); w.id = 'swhPw';
      var st = (window.WMS && WMS.state) ? { stock: (WMS.state.get('stock.rows') || []).length, rack: (WMS.state.get('rack.rows') || []).length, manual: (WMS.state.get('manual.rows') || []).length, sce: (WMS.state.get('sce.rows') || []).length } : null;
      var txt = JSON.stringify({ app: st, sw: x }, null, 1);
      w.innerHTML = '<form><b>ตรวจโหมด Demo</b><div style="font-size:.8em;color:#9db4cf">ถ่ายภาพหน้าจอนี้ส่งให้ผู้ดูแลได้ (ไม่มีข้อมูลจริง)</div><pre style="max-height:55vh;overflow:auto;font-size:.7em;white-space:pre-wrap;background:#0a1b30;padding:8px;border-radius:8px"></pre><div class="b"><button type="button" class="c">ปิด</button><button type="submit">คัดลอก</button></div></form>';
      w.querySelector('pre').textContent = txt; document.body.appendChild(w);
      w.querySelector('.c').onclick = function () { w.remove(); };
      w.querySelector('form').onsubmit = function (ev) { ev.preventDefault(); try { navigator.clipboard.writeText(txt); } catch (e) { } };
    });
  }

  function start() {
    ask({ type: 'info' }).then(function (x) {
      if (!x || !x.meta) return;
      info = x; render(); autoLogin();
      if (demo()) { setInterval(render, 60000); return; }   // V11.66: โหมด Demo ไม่ขอข้อมูลใหม่ ไม่ใช้ GitHub
      var cur = saved();
      if (cur && cur.sid !== info.sid) { save(null); cur = null; }
      if (cur) watch();
      else if (Date.now() - new Date(info.meta.at).getTime() > AUTO_MIN * 60000) request(false);
      setInterval(render, 60000);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState !== 'visible') return;
        render();
        fetch('/snap.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (sj) {
          if (sj && sj.id && sj.id !== info.sid) { say('มีข้อมูลใหม่ (' + fmt(sj.at) + ') — กำลังโหลด…'); setTimeout(function () { location.href = '/?u=' + sj.id; }, 600); }
          else if (!saved() && Date.now() - new Date(info.meta.at).getTime() > AUTO_MIN * 60000) request(false);
        }).catch(function () { });
      });
    });
  }
  window.WMS = window.WMS || {}; window.WMS.snapView = { request: request, info: function () { return info; }, switchMode: switchMode, demo: function () { return demo(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
