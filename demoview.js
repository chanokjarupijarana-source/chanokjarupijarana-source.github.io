/* SmartWarehouse iPhone view — V11.68 โหมด Demo ชั้นแสดงผล (โหลดเฉพาะตอนอยู่โหมด Demo)
 *  - ชื่อ Location → LOC00001… (เรียงตาม Master · ไม่เหลือเค้าเดิม) — เปลี่ยนแค่ "ตัวหนังสือที่แสดง" ไม่แตะข้อมูล/การคำนวณ
 *  - ตัวเลขจำนวน → คูณตัวคูณลับของเครื่องนี้ (×0.35–0.6 หรือ ×1.6–2.8) แล้วปัดเป็นเลขกลม
 *      ชุด Capacity / Used / Available: Capacity เลขกลม 2 หลักแรก, Used ปัดหลักเดียวกัน, Available = Capacity − Used (บวกกันพอดี) · % คำนวณใหม่
 *  - ไม่แตะ: ช่องกรอก, เวลา/วันที่, เปอร์เซ็นต์ทั่วไป, เลขทศนิยม, เลขที่ติดตัวอักษร, เลขขึ้นต้น 0, ช่วง 03–37, ตัวเลขบนผัง 3D
 */
(function () {
  'use strict';
  if (window.__swhDemoView) return; window.__swhDemoView = true;

  // ---------- ตัวคูณลับต่อเครื่อง (เก็บใน localStorage swh-iv-* ซึ่งไม่ถูกสลับตามโหมด) ----------
  function getK() {
    var k = NaN;
    try { k = parseFloat(localStorage.getItem('swh-iv-demoK')); } catch (e) { }
    if (!(k > 0)) {
      var r = (crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296);
      k = r < 0.5 ? 0.35 + r / 0.5 * 0.25 : 1.6 + (r - 0.5) / 0.5 * 1.2;
      try { localStorage.setItem('swh-iv-demoK', String(k)); } catch (e) { }
    }
    return k;
  }
  var K = getK();

  // ---------- ตัวเลข ----------
  function nice(v) {                      // ปัดเหลือ 2 หลักแรก: 44,939 → 45,000 · 254 → 250
    if (v < 100) return Math.round(v);
    var p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
    return Math.round(v / p) * p;
  }
  function stepOf(v) { return v < 100 ? 1 : Math.pow(10, Math.floor(Math.log10(v)) - 1); }
  function fmt(n, like) { return (like.indexOf(',') >= 0 || n >= 1000) ? n.toLocaleString('en-US') : String(n); }
  function num(s) { return Number(String(s).replace(/,/g, '')); }
  var YEAR = /^(19[5-9]\d|20\d\d|25[4-9]\d|26\d\d)$/;
  var UNIT_AFTER = /^\s*(วินาที|นาที|ชั่วโมง|ชม\.?|วัน|เดือน|ปี|days?|day|hrs?|hours?|min|mins|sec|secs|ms|s\b|px|°|เท่า|x\b)/i;
  // ตัวเลขที่เราแสดงแล้วต่อท้ายด้วยอักขระล่องหน U+FEFF — ส่วนที่คัดลอกค่าไปแสดงต่อ (เช่น Dashboard ชั้นบนใน shadow root) จะไม่ถูกคูณซ้ำ
  // (JavaScript นับ U+FEFF เป็นช่องว่าง: Number()/parseFloat() ของหน้าเดิมยังอ่านค่าได้ตามปกติ)
  var MARK = '\uFEFF';
  function out(t) { return t + MARK; }
  var FINE = false;                       // กราฟรายวัน: ปัดละเอียด (หลักสิบ) ให้เห็นการเปลี่ยนแปลงแต่ละวัน
  function scaleOne(s, after, before) {
    if (/^0\d/.test(s)) return s;                          // 03, 0101 = เลขช่อง/ลำดับ
    var v = num(s);
    if (!(v >= 10) || (YEAR.test(s) && s.indexOf(',') < 0)) return s;
    if (UNIT_AFTER.test(after) || MONTH.test(after) || MONTH_BEFORE.test(before || '')) return s;
    return out(fmt(FINE ? Math.round(v * K / 10) * 10 : nice(v * K), s));
  }
  // เลขเดี่ยว ๆ ที่ไม่ติดตัวอักษร/จุด/โคลอน/ทับ/ขีด และไม่ใช่เปอร์เซ็นต์
  var NUM = /(^|[^0-9A-Za-z_.,:\/\-–#])(\d{1,3}(?:,\d{3})+|\d+)(?![0-9A-Za-z_.,:\/%\-–\uFEFF])/g;
  var MONTH = /^\s*(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC|ม\.?ค|ก\.?พ|มี\.?ค|เม\.?ย|พ\.?ค|มิ\.?ย|ก\.?ค|ส\.?ค|ก\.?ย|ต\.?ค|พ\.?ย|ธ\.?ค|มกรา|กุมภา|มีนา|เมษา|พฤษภา|มิถุนา|กรกฎา|สิงหา|กันยา|ตุลา|พฤศจิกา|ธันวา)/i;
  var MONTH_BEFORE = /(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[a-z]*\.?\s*$/i;
  function scaleText(t) {
    if (!/\d\d/.test(t)) return t;
    return t.replace(NUM, function (m, pre, n, off, all) { return pre + scaleOne(n, all.slice(off + m.length, off + m.length + 10), all.slice(Math.max(0, off - 8), off + pre.length)); });
  }

  // ---------- ชื่อ Location ----------
  var LOC = new Map(), FALL = new Map(), locSig = '';
  var CODE = /^(?:\d{2}[A-Z]{2}\d{4}|[A-Z]{2,7}\d{3,6})$/, NOTLOC = /^(?:DM|LOC|LPN|SKU|PK|V)\d+$/;
  function pad(n) { return 'LOC' + String(n).padStart(5, '0'); }
  function fnv(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function fakeLoc(w) {
    if (LOC.has(w)) return LOC.get(w);
    if (!CODE.test(w) || NOTLOC.test(w)) return null;
    if (!FALL.has(w)) FALL.set(w, 'LOC9' + String(fnv('loc|' + w) % 10000).padStart(4, '0'));   // ไม่มีใน Master (เช่น ชื่อบนผัง)
    return FALL.get(w);
  }
  function rebuildLoc() {
    var st = window.WMS && WMS.state; if (!st || !st.get) return false;
    var rack = st.get('rack.rows') || [], man = st.get('manual.rows') || [];
    var sig = rack.length + '|' + man.length; if (sig === locSig) return false;
    var set = new Set();
    rack.forEach(function (r) { var c = String(r.location || '').trim().toUpperCase(); if (c) set.add(c); });
    man.forEach(function (r) { var c = String(r.location || '').trim().toUpperCase(); if (c) set.add(c); });
    var arr = Array.from(set).sort(); LOC = new Map(); arr.forEach(function (c, i) { LOC.set(c, pad(i + 1)); });
    locSig = sig; return true;
  }
  function locText(t) {
    if (!/[A-Za-z]/.test(t) || !/\d{3}/.test(t)) return t;
    return t.replace(/[A-Za-z0-9][A-Za-z0-9_\-]*/g, function (w) { var u = w.toUpperCase(), f = /[a-z]/.test(w) ? null : fakeLoc(u); return f || w; });
  }

  // ---------- ชุด Capacity / Used / Available (บวกกันพอดี) ----------
  var GID = /^(.+?)(Capacity|Cap|UsedVal|Used|Available|Avail)(Pallet|Unit)?$/;
  function groupOf(el) {
    var m = el.id && GID.exec(el.id); if (!m) return null;
    var kind = m[2] === 'Capacity' || m[2] === 'Cap' ? 'cap' : (m[2].indexOf('Used') === 0 ? 'used' : 'avail');
    return { key: m[1] + '|' + (m[3] === 'Unit' ? 'U' : 'P'), prefix: m[1], kind: kind, unit: m[3] === 'Unit' };
  }
  var GROUPS = new Map(), PCT = new WeakMap();          // key → {cap, used, avail, pct}
  function regGroup(el) {
    var g = groupOf(el); if (!g) return null;
    var G = GROUPS.get(g.key); if (!G) { G = { prefix: g.prefix, unit: g.unit }; GROUPS.set(g.key, G); }
    G[g.kind] = el;

    return G;
  }

  // ---------- เก็บข้อความจริง / แสดงข้อความสมมติ ----------
  var ORIG = new WeakMap();                 // text node → {o: ต้นฉบับ, s: ที่แสดง}
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|NOSCRIPT|CODE|PRE)$/;
  function skipEl(el) {
    for (var e = el; e && e !== document.body; e = e.parentElement) {
      if (SKIP.test(e.tagName) || e.isContentEditable) return 'all';
      if (e.id === 'swhSnap' || e.id === 'swhPw' || e.id === 'swhDemoBadge') return 'all';
    }
    return '';
  }
  // ไม่คูณตัวเลขซ้ำ: Dashboard ชั้นบน (shadow root) คัดลอกค่าจากหน้าเดิมที่แปลงแล้ว → ใน shadow root แปลงเฉพาะกราฟ (svg)
  function noNumbers(el) {
    if (!el.closest) return true;
    if (el.closest('#page-floor2layout, .f3d-root, [class*="floor3d"], [id^="f3d"], [id^="f2le"], #topClock, time, [data-source], [data-gauge]')) return true;
    var rn = el.getRootNode && el.getRootNode();
    return !!(rn && rn !== document && rn.host && !el.closest('svg'));
  }
  function origOf(node) {
    var r = ORIG.get(node), v = node.nodeValue;
    if (r && v === r.s) return r.o;
    return v;
  }
  function setText(node, o, s) { ORIG.set(node, { o: o, s: s }); if (node.nodeValue !== s) node.nodeValue = s; }
  function textNodesOf(el) { var a = []; for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) a.push(c); return a; }

  function applyGroup(G) {
    var cap = G.cap, used = G.used, avail = G.avail;
    if (!cap || (!used && !avail)) return false;
    function val(el) { var t = el && textNodesOf(el)[0]; if (!t) return null; var o = origOf(t), m = /-?\d{1,3}(?:,\d{3})+|-?\d+/.exec(o); return m ? { t: t, o: o, m: m, v: num(m[0]) } : null; }
    var C = val(cap), U = used && val(used), A = avail && val(avail);
    if (!C) return false;
    if (!(C.v > 0)) { [C, U, A].forEach(function (x) { if (x) setText(x.t, x.o, x.o); }); return true; }
    var c2 = nice(C.v * K), step = stepOf(c2);
    var uReal = U ? U.v : C.v - A.v;
    var u2 = Math.round(uReal * K / step) * step; if (uReal > 0 && u2 === 0) u2 = step;
    var a2 = c2 - u2;
    function put(x, n) { if (!x) return; setText(x.t, x.o, x.o.slice(0, x.m.index) + out(fmt(n, x.m[0])) + x.o.slice(x.m.index + x.m[0].length)); }
    put(C, c2); put(U, u2); put(A, a2);
    if (!G.unit && G.prefix) { var rn = cap.getRootNode && cap.getRootNode(); G.pct = rn && rn.getElementById ? rn.getElementById(G.prefix + 'Pct') : null; if (G.pct) PCT.set(G.pct, G); }
    if (G.pct) {
      var t = textNodesOf(G.pct)[0];
      if (t) { var o = origOf(t), pm = /(\d+(?:\.\d+)?)%/.exec(o); if (pm) { var d = (pm[1].split('.')[1] || '').length; setText(t, o, o.slice(0, pm.index) + (u2 / c2 * 100).toFixed(d) + '%' + o.slice(pm.index + pm[0].length)); } }
    }
    return true;
  }

  function fixText(node) {
    var p = node.parentElement; if (!p || skipEl(p)) return;
    var o = origOf(node); if (!o || !/\d/.test(o)) { if (ORIG.has(node) && o === node.nodeValue) ORIG.delete(node); return; }
    var G = regGroup(p) || PCT.get(p) || (p.id && /Pct$/.test(p.id) ? GROUPS.get(p.id.slice(0, -3) + '|P') : null);
    if (G && G.cap && (G.used || G.avail)) { dirtyGroups.add(G); return; }
    var s = locText(o);
    if (!noNumbers(p)) {
      var tx = p.closest && p.closest('text');
      FINE = !!(tx && /used|capacity|value|diff|stock-bar|bar-label/i.test(tx.getAttribute('class') || ''));
      s = scaleText(s); FINE = false;
    }
    setText(node, o, s);
  }
  function fixAttr(el, name) {
    if (skipEl(el)) return;
    var key = '__swhA_' + name, v = el.getAttribute(name); if (v == null) return;
    var r = el[key]; var o = (r && v === r.s) ? r.o : v;
    var s = locText(o); if (!noNumbers(el)) s = scaleText(s);
    el[key] = { o: o, s: s }; if (v !== s) el.setAttribute(name, s);
  }
  var ATTRS = ['title', 'aria-label', 'data-title', 'data-tooltip'];
  var dirtyGroups = new Set();
  // Shadow DOM (หน้า Dashboard ที่เห็นจริงอยู่ใน shadow root) — เฝ้าทุก shadow root ด้วย
  var ROOTS = new WeakSet();
  function watchRoot(sr) { if (!sr || ROOTS.has(sr)) return; ROOTS.add(sr); try { mo.observe(sr, OPTS); } catch (e) { } pending.add(sr); schedule(); }
  function findShadows(root) {
    if (!root.querySelectorAll) return;
    var all = root.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) if (all[i].shadowRoot) watchRoot(all[i].shadowRoot);
  }
  try {
    var att = Element.prototype.attachShadow;
    if (att) Element.prototype.attachShadow = function () { var sr = att.apply(this, arguments); try { watchRoot(sr); } catch (e) { } return sr; };
  } catch (e) { }
  function walk(root) {
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType === 1 && root.shadowRoot) watchRoot(root.shadowRoot);
    if ((root.nodeType !== 1 && root.nodeType !== 11) || (root.nodeType === 1 && SKIP.test(root.tagName))) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) fixText(n);
    var els = root.querySelectorAll ? Array.prototype.slice.call(root.querySelectorAll('[title],[aria-label],[data-title],[data-tooltip]')) : [];
    if (root.nodeType === 1) els.push(root);
    for (var i = 0; i < els.length; i++) for (var j = 0; j < ATTRS.length; j++) if (els[i].hasAttribute(ATTRS[j])) fixAttr(els[i], ATTRS[j]);
  }
  function flushGroups() { dirtyGroups.forEach(applyGroup); dirtyGroups.clear(); }

  // ---------- เฝ้าการเปลี่ยนแปลงของหน้า ----------
  var pending = new Set(), scheduled = false, busy = false;
  var OPTS = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'data-title', 'data-tooltip'] };
  function schedule() { if (!scheduled) { scheduled = true; (window.requestAnimationFrame || setTimeout)(run); } }
  function run() {
    scheduled = false; busy = true;
    try {
      if (rebuildLoc()) { pending.clear(); pending.add(document.body); findShadows(document.body); }
      pending.forEach(function (n) { if (n.isConnected !== false) walk(n); }); pending.clear(); flushGroups();
    } catch (e) { try { console.warn('[demoview]', e); } catch (x) { } }
    busy = false;
  }
  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === 'characterData') { var r = ORIG.get(m.target); if (r && m.target.nodeValue === r.s) continue; pending.add(m.target); }
      else if (m.type === 'attributes') { var k = m.target['__swhA_' + m.attributeName]; if (k && m.target.getAttribute(m.attributeName) === k.s) continue; pending.add(m.target); }
      else for (var j = 0; j < m.addedNodes.length; j++) pending.add(m.addedNodes[j]);
    }
    if (pending.size) schedule();
  });
  function begin() {
    mo.observe(document.documentElement, OPTS);
    if (document.body) { pending.add(document.body); schedule(); }
    var tick = 0;
    setInterval(function () {
      if (rebuildLoc()) { pending.add(document.body); findShadows(document.body); schedule(); }
      else if (++tick % 3 === 0 && document.body) findShadows(document.body);
    }, 2000);
  }
  begin();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { pending.add(document.body); findShadows(document.body); schedule(); });
  window.WMS = window.WMS || {};
  window.WMS.demoView = { K: function () { return K; }, loc: function (c) { return fakeLoc(String(c).toUpperCase()); }, scale: scaleText, nice: nice, groups: function () { return GROUPS.size; } };
})();
