/* SmartWarehouse V11.50 — iPhone view (สำเนาเข้ารหัสบน GitHub Pages)
 * V11.66: โหมดข้อมูลสมมติ (Demo) — แปลงคำตอบ API จากสำเนาจริงเป็นข้อมูลสมมติก่อนส่งให้หน้า Dashboard (ดู demo.js)
 * ตอบทุกคำขอของหน้า Dashboard จากสำเนาที่ถอดรหัสไว้ในเครื่อง (ดูอย่างเดียว)
 *   GET  → ข้อมูลตามที่ Main1 เก็บไว้ (ตรงทุกตัว หรือ ใกล้เคียงที่สุด: path + ชื่อพารามิเตอร์ชุดเดียวกัน)
 *   Login → ผ่านอัตโนมัติด้วยบัญชีที่ใช้เก็บข้อมูล (ไม่มีรหัสผ่าน/โทเคนจริงอยู่ในเครื่อง)
 *   บันทึก/แก้ไข/สั่งรัน → ตอบ 503 "ดูอย่างเดียว"
 */
'use strict';
const VER = '11.72.0';
importScripts('/demo.js?v=' + VER);
const PASS = new Set(['/', '/index.html', '/sw.js', '/snapui.js', '/demo.js', '/demoview.js', '/snap.json', '/manifest.webmanifest', '/icon-180.png', '/icon-512.png', '/favicon.ico']);
const EXTRA = ['range', 'prefer', 'accept-profile', 'range-unit', 'accept'];
let S = null, loading = null;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('swh-iv', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function kvPut(id, val) {
  const d = await idb();
  return new Promise(res => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(Object.assign({ id }, val)); t.oncomplete = () => { d.close(); res(true); }; t.onerror = () => { d.close(); res(false); }; });
}
async function kvGet(id) {
  const d = await idb();
  return new Promise(res => { const t = d.transaction('kv').objectStore('kv').get(id); t.onsuccess = () => { d.close(); res(t.result || null); }; t.onerror = () => { d.close(); res(null); }; });
}

const isApi = p => p.startsWith('/supabase/') || p.startsWith('/gateway/') || p === '/gateway-bootstrap.js';
function extras(path, headers) {
  if (!isApi(path)) return '';
  return EXTRA.map(n => { let v = headers.get(n) || ''; if (n === 'accept' && !/pgrst|csv/.test(v)) v = ''; return n + '=' + v; }).join('&');
}
const qkeys = sp => [...new Set([...sp.keys()])].sort().join(',');

async function state() {
  const cur = await kvGet('current');
  if (!cur) return null;
  if (S && S.sid === cur.sid) return S;
  if (loading) return loading;
  loading = (async () => {
    const cache = await caches.open('swh-snap-' + cur.sid);
    const r = await cache.match('/__snapc/index');
    if (!r) return null;
    const ix = await r.json();
    const exact = new Map(), byPath = new Map(), post = new Map(), postPath = new Map();
    ix.entries.forEach((e, i) => {
      e.i = i;
      if (e.m === 'POST') { post.set(e.k, e); postPath.set(e.p, e); return; }
      exact.set(e.k, e);
      const u = new URL(e.u, 'https://x'); e.qk = qkeys(u.searchParams);
      if (!byPath.has(e.p)) byPath.set(e.p, []);
      byPath.get(e.p).push(e);
    });
    S = { sid: cur.sid, cache, meta: ix.meta, exact, byPath, post, postPath };
    return S;
  })();
  try { return await loading; } finally { loading = null; }
}

function json(status, obj) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Snap': '1' } });
}
const RO = 'iPhone view — ดูอย่างเดียว (สำเนาจาก Main1) บันทึก/แก้ไข/สั่งรันไม่ได้';

function b64u(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function session(user) {
  const now = Math.floor(Date.now() / 1000), exp = now + 12 * 3600, u = user || {};
  const tok = b64u({ alg: 'none', typ: 'JWT' }) + '.' + b64u({ sub: u.id, email: u.email, aud: 'authenticated', role: 'authenticated', iat: now, exp, snapshot: true }) + '.snapshot';
  return { access_token: tok, token_type: 'bearer', expires_in: exp - now, expires_at: exp, refresh_token: 'snapshot', user: u };
}

async function serve(s, e, req) {
  const dv = await isDemo().catch(() => false);   // V11.68: โหมด Demo → ใส่ชั้นแสดงผล (ชื่อ Location / เลขกลม) ก่อนสคริปต์ของหน้า
  const r = await s.cache.match('/__snapc/' + e.i);
  if (!r) return null;
  const h = new Headers(e.h || {}); h.set('X-Snap', '1');
  const st = e.st || 200;
  if (st === 204 || st === 304) return new Response(null, { status: 204, headers: h });
  let body = await r.arrayBuffer();
  if (/text\/html/i.test(h.get('content-type') || '') && (req.mode === 'navigate' || req.destination === 'document')) {
    let html = new TextDecoder().decode(body);
    html = html.replace(/<meta[^>]+name=["']viewport["'][^>]*>/i, '');
    html = html.replace(/<head[^>]*>/i, m => m + (dv ? '<script src="/demoview.js?v=' + VER + '"></script>' : '') + '<meta name="viewport" content="width=1440"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png">');
    html = html.replace(/<\/body>/i, '<script src="/snapui.js?v=' + VER + '"></script></body>');
    body = new TextEncoder().encode(html);
    h.delete('content-length');
  }
  return new Response(body, { status: st, statusText: st === 206 ? 'Partial Content' : '', headers: h });
}

async function sha256hex(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('');
}

self.addEventListener('fetch', ev => {
  const req = ev.request, url = new URL(req.url);
  if (url.origin !== self.location.origin) return;              // เว็บอื่น (เช่น api.github.com) ไม่ยุ่ง
  if (url.pathname === '/sw.js' || url.pathname === '/snap.json' || url.pathname.startsWith('/snap/')) return;
  if (PASS.has(url.pathname)) { if (req.method === 'GET') ev.respondWith(siteFile(req)); return; }
  ev.respondWith(handle(req, url));
});

// ไฟล์ของหน้าเว็บ iPhone view เอง: ใช้ของใหม่จากเน็ตก่อน · ไม่มีเน็ต → ใช้ที่เก็บไว้ในเครื่อง
async function siteFile(req) {
  const c = await caches.open('swh-site'), key = new URL(req.url).pathname;
  try {
    const r = await fetch(req, { cache: 'no-store' });
    if (r.ok) await c.put(key, r.clone());
    return r;
  } catch (e) {
    const m = await c.match(key);
    if (m) return m;
    throw e;
  }
}

// ------------------------------------------------------------------ V11.66 โหมดข้อมูลสมมติ (Demo)
let MODE = null, D = null, dLoading = null;
const DEMO_MSG = 'โหมดข้อมูลสมมติ (Demo) — ไม่มีไฟล์/ข้อมูลส่วนนี้ในโหมดนี้';
async function isDemo() { if (MODE === null) { const m = await kvGet('mode').catch(() => null); MODE = (m && m.mode) || 'real'; } return MODE === 'demo'; }
const ctype = e => String((e.h && (e.h['content-type'] || e.h['Content-Type'])) || '');
// V11.67: บันทึกการทำงานโหมด Demo (ไม่มีข้อมูลจริง — มีแค่ชื่อ endpoint / สถานะ / เวลา) ไว้ดูที่ปุ่ม ⓘ บน iPhone
const DIAG = { build: null, events: [] };
function diag(t, x) { DIAG.events.push(Object.assign({ t: new Date().toISOString().slice(11, 19), ev: t }, x || {})); if (DIAG.events.length > 60) DIAG.events.shift(); }
const SKIP_TX = /\/rest\/v1\/(master_rack|master_manual)$/;   // ผัง/Location ไม่มีรหัส Model และไม่ต้องสุ่มตัวเลข → ส่งตามเดิม (เร็ว)
async function demoState(s) {
  if (D && D.sid === s.sid) return D;
  if (dLoading) return dLoading;
  dLoading = (async () => {
    const t0 = Date.now();
    let salt = await kvGet('demoSalt').catch(() => null);
    if (!salt) { salt = { v: [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('') }; await kvPut('demoSalt', salt); }
    const seed = s.sid + '|' + salt.v, saved = await kvGet('demoMap').catch(() => null);
    let m = null, scanned = 0, parsed = 0, mb = 0;
    if (saved && saved.seed === seed && saved.map) { try { m = SWHDemo.load(saved.map); } catch (x) { m = null; } }
    if (!m) {
      const c = SWHDemo.collector(), all = [...s.exact.values(), ...s.post.values()];
      for (const e of all) {
        if (!isApi(e.p) || !/json/i.test(ctype(e)) || SKIP_TX.test(e.p)) continue;
        const r = await s.cache.match('/__snapc/' + e.i); if (!r) continue;
        const txt = await r.text(); scanned++; mb += txt.length / 1e6;
        if (!SWHDemo.HINT.test(txt)) continue;            // ไม่มีช่องรหัส/ชื่อ Model → ไม่ต้องแยกวิเคราะห์
        try { c.add(JSON.parse(txt)); parsed++; } catch (x) { }
      }
      m = c.done(seed);
      kvPut('demoMap', { seed, map: SWHDemo.save(m) }).catch(() => { });
    }
    D = { sid: s.sid, m, out: new Map(), stock: new Map() };
    DIAG.build = { ms: Date.now() - t0, cached: !scanned, scanned, parsed, mb: Math.round(mb * 10) / 10, codes: m.codes, names: m.names };
    diag('build', DIAG.build);
    return D;
  })();
  try { return await dLoading; } catch (x) { diag('build-error', { msg: String(x && x.message || x).slice(0, 160) }); throw x; } finally { dLoading = null; }
}
function demoHeaders(e) {
  const h = new Headers(e.h || {}); h.set('X-Snap', '1'); h.set('X-Snap-Demo', '1'); h.delete('content-length');
  const cr = h.get('content-range'); if (cr) h.set('content-range', cr.replace(/\/\d+$/, '/*'));   // ไม่บอกจำนวนแถวจริง
  return h;
}
// หน้าที่ขอ: ?offset=&limit= (supabase-js) หรือ header Range
function pageOf(u, x) {
  const sp = new URL(u, 'https://x').searchParams;
  if (sp.has('offset') || sp.has('limit')) { const a = Number(sp.get('offset') || 0), n = sp.has('limit') ? Number(sp.get('limit')) : Infinity; return [a, a + n - 1]; }
  const m = /(?:^|&)range=(\d+)-(\d*)/.exec(x || ''); return m ? [Number(m[1]), m[2] === '' ? Infinity : Number(m[2])] : null;
}
async function demoStock(s, d, e, req, url) {
  const sp = new URL(e.u, 'https://x').searchParams; sp.delete('offset'); sp.delete('limit'); sp.sort();
  const key = e.p + '?' + sp.toString() + '|' + (e.x || '').replace(/(?:^|&)range=[^&]*/, '');
  let rows = d.stock.get(key);
  if (!rows) {
    const pages = new Map();
    for (const x of (s.byPath.get(e.p) || [])) {
      if (x.m !== 'GET' || x.qk !== e.qk) continue;
      const q = new URL(x.u, 'https://x').searchParams; q.delete('offset'); q.delete('limit'); q.sort();
      if (q.toString() !== sp.toString()) continue;
      const rg = pageOf(x.u, x.x), st = rg ? rg[0] : 0; if (pages.has(st)) continue;
      const r = await s.cache.match('/__snapc/' + x.i); if (!r) continue;
      try { const a = JSON.parse(await r.text()); if (Array.isArray(a)) pages.set(st, a); } catch (z) { }
    }
    const raw = [...pages.entries()].sort((a, b) => a[0] - b[0]).flatMap(p => p[1]);
    rows = SWHDemo.stockRows(d.m, raw); d.stock.set(key, rows);
  }
  const want = pageOf(url.pathname + url.search, 'range=' + (req.headers.get('range') || '').trim());
  diag('stock', { p: e.p, from: want ? want[0] : 0, rows: rows.length });
  const a = want ? want[0] : 0, b = want && want[1] !== Infinity ? want[1] : rows.length - 1, part = rows.slice(a, b + 1);
  const h = demoHeaders(e); h.set('content-range', part.length ? a + '-' + (a + part.length - 1) + '/*' : '*/*');
  return new Response(JSON.stringify(part), { status: e.st === 206 ? 206 : 200, headers: h });
}
async function demoServe(s, e, req, url) {
  const t0 = Date.now();
  try {
    const r = await demoServe0(s, e, req, url);
    if (Date.now() - t0 > 3000) diag('slow', { p: e.p, ms: Date.now() - t0 });
    return r;
  } catch (x) {
    diag('error', { p: e.p, msg: String(x && x.message || x).slice(0, 160) });
    return json(503, { code: 'SNAP_DEMO_ERR', message: 'โหมด Demo แปลงข้อมูลส่วนนี้ไม่สำเร็จ', error: 'SNAP_DEMO_ERR' });
  }
}
async function demoServe0(s, e, req, url) {
  if (SKIP_TX.test(e.p)) {   // ส่งข้อมูลเดิม (ไม่ต้องแปลง) แต่ซ่อนจำนวนแถวรวม
    const r = await s.cache.match('/__snapc/' + e.i); if (!r) return null;
    return new Response(await r.arrayBuffer(), { status: e.st || 200, statusText: e.st === 206 ? 'Partial Content' : '', headers: demoHeaders(e) });
  }
  const d = await demoState(s);
  if (e.m === 'GET' && /\/rest\/v1\/stock_current$/.test(e.p)) return demoStock(s, d, e, req, url);
  if (!/json/i.test(ctype(e))) { diag('blocked', { p: e.p, type: ctype(e).slice(0, 40) }); return json(503, { code: 'SNAP_DEMO', message: DEMO_MSG, error: DEMO_MSG }); }
  if (e.st === 204 || e.st === 304) return new Response(null, { status: 204, headers: demoHeaders(e) });
  let body = d.out.get(e.i);
  if (body === undefined) {
    const r = await s.cache.match('/__snapc/' + e.i); if (!r) return null;
    const txt = await r.text();
    try { body = JSON.stringify(SWHDemo.transform(d.m, JSON.parse(txt))); } catch (x) { body = null; }
    d.out.set(e.i, body);
  }
  if (body === null) return json(503, { code: 'SNAP_DEMO', message: DEMO_MSG, error: DEMO_MSG });
  return new Response(body, { status: e.st || 200, statusText: e.st === 206 ? 'Partial Content' : '', headers: demoHeaders(e) });
}
const demoApi = (e) => isApi(e.p) && e.p !== '/gateway-bootstrap.js';

async function handle(req, url) {
  const s = await state().catch(() => null);
  if (!s) {
    if (req.mode === 'navigate') return Response.redirect('/', 302);
    return json(503, { code: 'SNAP_NONE', message: 'ยังไม่มีสำเนาในเครื่อง — เปิดหน้าแรกเพื่อโหลด' });
  }
  const path = url.pathname, full = path + url.search;
  if (req.method === 'GET' || req.method === 'HEAD') {
    const x = extras(path, req.headers);
    let e = s.exact.get('GET ' + full + '|' + x);
    if (!e) {
      const qk = qkeys(url.searchParams), list = s.byPath.get(path) || [];
      e = [...list].reverse().find(m => m.qk === qk && m.x === x);
    }
    if (!e && req.mode === 'navigate') e = s.exact.get('GET /dashboard|') || (s.byPath.get('/dashboard') || [])[0];
    if (e && demoApi(e) && await isDemo()) { const r = await demoServe(s, e, req, url); if (r) return r; }
    else if (e) { const r = await serve(s, e, req); if (r) return r; }
    if (req.mode === 'navigate') return Response.redirect('/', 302);
    if (!isApi(path)) return fetch(req).catch(() => json(404, { message: 'not found' }));
    return json(503, { code: 'SNAP_MISS', message: 'ไม่มีข้อมูลส่วนนี้ในสำเนา (Main1 ไม่ได้เปิดหน้านี้ตอนเก็บข้อมูล)', error: 'SNAP_MISS' });
  }
  if (path === '/supabase/auth/v1/token') return json(200, session(s.meta.user));
  if (path === '/supabase/auth/v1/logout') return new Response(null, { status: 204, headers: { 'X-Snap': '1' } });
  if (req.method === 'POST') {
    const body = await req.clone().text().catch(() => '');
    let e = s.post.get('POST ' + full + '#' + await sha256hex(body));
    if (!e && path.startsWith('/supabase/rest/v1/rpc/')) e = s.postPath.get(path);
    if (e && demoApi(e) && await isDemo()) { const r = await demoServe(s, e, req, url); if (r) return r; }
    else if (e) { const r = await serve(s, e, req); if (r) return r; }
  }
  return json(503, { code: 'SNAP_READONLY', message: RO, error: RO });
}

self.addEventListener('message', ev => {
  const d = ev.data || {}, port = ev.ports && ev.ports[0];
  if (d.type === 'info') ev.waitUntil(Promise.all([state(), isDemo()]).then(([s, demo]) => port && port.postMessage(s ? { sid: s.sid, meta: demo ? Object.assign({}, s.meta, { gh: null }) : s.meta, ver: VER, entries: s.exact.size + s.post.size, mode: demo ? 'demo' : 'real' } : null)).catch(() => port && port.postMessage(null)));
  if (d.type === 'reset') { S = null; D = null; MODE = null; if (port) port.postMessage(true); }
  if (d.type === 'setMode') ev.waitUntil(kvPut('mode', { mode: d.mode === 'demo' ? 'demo' : 'real' }).then(() => { MODE = null; D = null; if (port) port.postMessage(true); }));   // V11.66
  if (d.type === 'warm') ev.waitUntil(state().then(s => s ? demoState(s) : null).then(x => port && port.postMessage(x ? { ok: true, build: DIAG.build } : { ok: false })).catch(e => port && port.postMessage({ ok: false, msg: String(e && e.message || e) })));   // V11.67: เตรียมข้อมูลสมมติล่วงหน้า
  if (d.type === 'diag') { if (port) port.postMessage({ ver: VER, mode: MODE, build: DIAG.build, events: DIAG.events.slice(-40) }); }
});
