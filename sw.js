/* SmartWarehouse V11.50 — iPhone view (สำเนาเข้ารหัสบน GitHub Pages)
 * ตอบทุกคำขอของหน้า Dashboard จากสำเนาที่ถอดรหัสไว้ในเครื่อง (ดูอย่างเดียว)
 *   GET  → ข้อมูลตามที่ Main1 เก็บไว้ (ตรงทุกตัว หรือ ใกล้เคียงที่สุด: path + ชื่อพารามิเตอร์ชุดเดียวกัน)
 *   Login → ผ่านอัตโนมัติด้วยบัญชีที่ใช้เก็บข้อมูล (ไม่มีรหัสผ่าน/โทเคนจริงอยู่ในเครื่อง)
 *   บันทึก/แก้ไข/สั่งรัน → ตอบ 503 "ดูอย่างเดียว"
 */
'use strict';
const VER = '11.50.1';
const PASS = new Set(['/', '/index.html', '/sw.js', '/snapui.js', '/snap.json', '/manifest.webmanifest', '/icon-180.png', '/icon-512.png', '/favicon.ico']);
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
  const r = await s.cache.match('/__snapc/' + e.i);
  if (!r) return null;
  const h = new Headers(e.h || {}); h.set('X-Snap', '1');
  const st = e.st || 200;
  if (st === 204 || st === 304) return new Response(null, { status: 204, headers: h });
  let body = await r.arrayBuffer();
  if (/text\/html/i.test(h.get('content-type') || '') && (req.mode === 'navigate' || req.destination === 'document')) {
    let html = new TextDecoder().decode(body);
    html = html.replace(/<meta[^>]+name=["']viewport["'][^>]*>/i, '');
    html = html.replace(/<head[^>]*>/i, m => m + '<meta name="viewport" content="width=1440"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png">');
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
    if (e) { const r = await serve(s, e, req); if (r) return r; }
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
    if (e) { const r = await serve(s, e, req); if (r) return r; }
  }
  return json(503, { code: 'SNAP_READONLY', message: RO, error: RO });
}

self.addEventListener('message', ev => {
  const d = ev.data || {}, port = ev.ports && ev.ports[0];
  if (d.type === 'info') ev.waitUntil(state().then(s => port && port.postMessage(s ? { sid: s.sid, meta: s.meta, ver: VER, entries: s.exact.size + s.post.size } : null)).catch(() => port && port.postMessage(null)));
  if (d.type === 'reset') { S = null; if (port) port.postMessage(true); }
});
