/* SmartWarehouse V11.50 — แถบ "ข้อมูล ณ …" + ปุ่ม "ขอข้อมูลล่าสุด" บนหน้า Dashboard (เฉพาะ iPhone view) */
(function () {
  'use strict';
  if (window.__swhSnapUi) return; window.__swhSnapUi = true;
  var TITLE = 'SWH-REFRESH', AUTO_MIN = 30, WAIT_MAX = 15 * 60 * 1000, RK = 'swh-iv-req';
  var info = null, timer = null, el = null, msgEl = null, btn = null, stateTxt = '';
  var s = (screen.width && screen.width < 1000) ? Math.max(1, Math.min(4, (window.innerWidth || 1440) / screen.width)) : 1;

  function ask(msg) {
    return new Promise(function (res) {
      var sw = navigator.serviceWorker && navigator.serviceWorker.controller; if (!sw) return res(null);
      var ch = new MessageChannel(); ch.port1.onmessage = function (e) { res(e.data); }; sw.postMessage(msg, [ch.port2]);
      setTimeout(function () { res(null); }, 4000);
    });
  }
  function fmt(iso) { try { return new Date(iso).toLocaleString('th-TH', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } }
  function ago(iso) {
    var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return 'เมื่อสักครู่'; if (m < 60) return m + ' นาทีก่อน'; if (m < 48 * 60) return Math.round(m / 60) + ' ชม.ก่อน'; return Math.round(m / 1440) + ' วันก่อน';
  }
  function css() {
    var st = document.createElement('style');
    st.textContent = '#swhSnap{position:fixed;right:' + (12 * s) + 'px;bottom:' + (12 * s) + 'px;z-index:2147483000;background:#0b1f36ee;color:#fff;border:1px solid #2d5a8a;' +
      'border-radius:' + (14 * s) + 'px;padding:' + (8 * s) + 'px ' + (12 * s) + 'px;font:' + (13 * s) + 'px/1.35 -apple-system,Segoe UI,Tahoma,sans-serif;box-shadow:0 ' + (6 * s) + 'px ' + (24 * s) + 'px #0007;max-width:' + (360 * s) + 'px}' +
      '#swhSnap b{font-weight:600}#swhSnap .r{display:flex;align-items:center;gap:' + (8 * s) + 'px}' +
      '#swhSnap button{font:inherit;font-weight:600;border:0;border-radius:' + (10 * s) + 'px;padding:' + (6 * s) + 'px ' + (10 * s) + 'px;background:#2f80ed;color:#fff;white-space:nowrap}' +
      '#swhSnap button:disabled{opacity:.55}#swhSnap .m{margin-top:' + (4 * s) + 'px;color:#bcd3ee;font-size:' + (12 * s) + 'px}#swhSnap .m:empty{display:none}' +
      '#swhSnap .x{background:transparent;color:#9db4cf;padding:0 ' + (4 * s) + 'px}#swhSnap.min .m,#swhSnap.min .t{display:none}';
    document.head.appendChild(st);
  }
  function render() {
    if (!el) {
      css(); el = document.createElement('div'); el.id = 'swhSnap';
      el.innerHTML = '<div class="r"><span class="t"></span><button type="button" data-a="req">ขอข้อมูลล่าสุด</button><button type="button" class="x" data-a="min" title="ย่อ">–</button></div><div class="m"></div>';
      document.body.appendChild(el); msgEl = el.querySelector('.m'); btn = el.querySelector('[data-a=req]');
      el.addEventListener('click', function (e) {
        var a = e.target && e.target.getAttribute('data-a');
        if (a === 'req') request(true);
        if (a === 'min') el.classList.toggle('min');
      });
    }
    el.querySelector('.t').innerHTML = '📱 ข้อมูล ณ <b>' + fmt(info.meta.at) + '</b> (' + ago(info.meta.at) + ')';
    msgEl.textContent = stateTxt;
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

  function start() {
    ask({ type: 'info' }).then(function (x) {
      if (!x || !x.meta) return;
      info = x; render(); autoLogin();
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
  window.WMS = window.WMS || {}; window.WMS.snapView = { request: request, info: function () { return info; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
