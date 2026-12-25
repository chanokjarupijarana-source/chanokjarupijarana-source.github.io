/* SmartWarehouse V11.66 — iPhone view · โหมดข้อมูลสมมติ (Demo)
 * แปลงข้อมูลจากสำเนาจริงในเครื่อง → ข้อมูลสมมติ ก่อนส่งให้หน้า Dashboard (ไม่แก้สำเนาจริง)
 *   - รหัส / ชื่อ Model → DM0001 / Demo Model 0001 (ทุกหน้า ทุกตาราง สม่ำเสมอกัน)
 *   - ตัวเลขจำนวน (Qty, พาเลท, Forecast, ยอดใช้, Serial ฯลฯ) × ตัวคูณสุ่ม (ไม่บอกค่า) · จำนวนพาเลทใน Stock สุ่มตัดออกตามตัวคูณเดียวกัน
 *   - คงไว้: ผัง / ชื่อ Location / Capacity ของ Location / สเปก Model (ต่อพาเลท, ซ้อน, สูง) / วันที่
 *   - ไฟล์ที่ไม่ใช่ JSON (Excel/CSV) จากเซิร์ฟเวอร์ → ไม่ให้ในโหมดนี้
 * ใช้ได้ทั้งใน Service Worker และ Node (ทดสอบ)
 */
(function (root) {
  'use strict';
  const norm = k => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
  const CODE_KEYS = new Set(['modelcode', 'model', 'modelno', 'modelid', 'itemcode', 'sku', 'partno', 'material', 'materialcode', 'productcode']);
  const NAME_KEYS = new Set(['modelname', 'itemname', 'description', 'desc', 'modeldesc', 'modeldescription', 'productname', 'materialname']);
  const VOL = /(qty|quantit|pallet|plt|unit|pcs|piece|forecast|plan|actual|demand|backlog|total|sum|count|amount|volume|stock|used|occupied|inbound|outbound|ship|receiv|product|serial|backorder|^in$|^out$)/i;
  const EXCL = /(id$|^id|_id|year|month|week|day|date|time|hour|minute|second|level|bay|floor|row|col|index|idx|order|seq|version|pct|percent|rate|ratio|height|width|depth|_m$|layer|stack|per_|perpallet|perlayer|capacity|size|port|zone|code|lat|lng|^x$|^y$|^z$|epoch)/i;
  const BAD = /^(|-|—|n\/?a|null|none|all|total|ทั้งหมด|รวม)$/i;

  function fnv(s) { let h = 0x811c9dc5; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  function rng(seed) { let a = fnv(seed) || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function isCodeKey(k) { return CODE_KEYS.has(norm(k)); }
  function isNameKey(k) { return NAME_KEYS.has(norm(k)); }

  // ---- รวบรวมรหัส/ชื่อ Model จากทุกคำตอบ JSON
  function collect(node, acc, depth) {
    if (depth > 40 || node === null || typeof node !== 'object') return;
    if (Array.isArray(node)) { for (const x of node) collect(x, acc, depth + 1); return; }
    let code = null;
    for (const [k, v] of Object.entries(node)) if (typeof v === 'string' && isCodeKey(k) && !BAD.test(v.trim()) && v.trim().length >= 3) { code = v.trim(); acc.codes.add(code); }
    for (const [k, v] of Object.entries(node)) {
      if (typeof v === 'string' && isNameKey(k) && (code || /model|item|product|material/i.test(k)) && !BAD.test(v.trim()) && v.trim().length >= 3) { const n = v.trim(); if (!acc.names.has(n)) acc.names.set(n, code); }
      else if (v && typeof v === 'object') collect(v, acc, depth + 1);
    }
  }

  // V11.67: เก็บทีละคำตอบ (ไม่ต้องถือข้อมูลทั้งหมดไว้ในหน่วยความจำพร้อมกัน)
  function collector() {
    const acc = { codes: new Set(), names: new Map() };
    return { add: b => collect(b, acc, 0), done: seed => finish(acc, seed) };
  }
  function buildMap(jsonBodies, seed) { const c = collector(); for (const b of jsonBodies) c.add(b); return c.done(seed); }
  function finish(acc, seed) {
    const codes = [...acc.codes].sort(), codeMap = new Map(), idx = new Map();
    codes.forEach((c, i) => { const n = String(i + 1).padStart(4, '0'); codeMap.set(c, 'DM' + n); idx.set(c, n); });
    const nameMap = new Map(); let extra = codes.length;
    for (const [n, c] of acc.names) { if (codeMap.has(n)) continue; const i = c && idx.has(c) ? idx.get(c) : String(++extra).padStart(4, '0'); nameMap.set(n, 'Demo Model ' + i); }
    const r = rng('f|' + seed), f = 0.62 + r() * 0.26;   // ตัวคูณ 0.62–0.88 (สุ่มต่อสำเนา × เครื่อง · ไม่แสดงค่า)
    return ready({ codeMap, nameMap, f, seed: String(seed) });
  }
  function ready(m) {
    // ข้อความยาวที่มีรหัส/ชื่อปนอยู่ (เช่น ข้อความเตือน) → แทนที่ทั้งคำ (เฉพาะข้อความที่มีช่องว่าง · ข้อความสั้นค้นทีละคำ เร็วกว่า)
    const parts = [...[...m.codeMap.keys()].filter(c => c.length >= 4), ...[...m.nameMap.keys()].filter(n => n.length >= 6)].sort((a, b) => b.length - a.length);
    m.re = parts.length ? new RegExp('(^|[^A-Za-z0-9])(' + parts.map(esc).join('|') + ')(?![A-Za-z0-9])', 'g') : null;
    m.codes = m.codeMap.size; m.names = m.nameMap.size;
    return m;
  }
  // เก็บ/โหลดตารางแปลงชื่อ (Service Worker ไม่ต้องสแกนสำเนาใหม่ทุกครั้งที่ iOS ปลุกขึ้นมา)
  function save(m) { return { codes: [...m.codeMap], names: [...m.nameMap], f: m.f, seed: m.seed }; }
  function load(o) { return ready({ codeMap: new Map(o.codes), nameMap: new Map(o.names), f: o.f, seed: o.seed }); }

  function mapStr(m, s) {
    if (m.codeMap.has(s)) return m.codeMap.get(s);
    const t = s.trim();
    if (t !== s && m.codeMap.has(t)) return m.codeMap.get(t);
    if (m.nameMap.has(t)) return m.nameMap.get(t);
    if (s.length < 4) return s;
    if (m.re && s.length >= 8 && /\s/.test(s)) { m.re.lastIndex = 0; return s.replace(m.re, (x, pre, w) => pre + (m.codeMap.get(w) || m.nameMap.get(w) || w)); }
    if (!/[A-Za-z]/.test(s) || !/\d/.test(s)) return s;
    return s.replace(/[A-Za-z0-9][A-Za-z0-9_.\-]*/g, w => m.codeMap.get(w) || w);   // รหัสหลายตัวติดกัน เช่น A/B
  }
  function scale(m, n, key) {
    if (!key || !VOL.test(key) || EXCL.test(key)) return n;
    const y = n * m.f;
    return Number.isInteger(n) ? Math.round(y) : Math.round(y * 100) / 100;
  }
  function tx(m, v, key, depth) {
    if (typeof v === 'string') {
      if (key && /^-?\d+(\.\d+)?$/.test(v) && VOL.test(key) && !EXCL.test(key)) { const n = Number(v), y = scale(m, n, key); return String(y); }
      return mapStr(m, v);
    }
    if (typeof v === 'number') return scale(m, v, key);
    if (depth > 60 || v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(x => tx(m, x, key, depth + 1));
    const o = {};
    for (const [k, x] of Object.entries(v)) o[mapStr(m, k)] = tx(m, x, k, depth + 1);
    return o;
  }
  function transform(m, obj) { return tx(m, obj, '', 0); }

  // ---- Stock รายพาเลท: สุ่มตัดออกตามตัวคูณ (ทุกเครื่อง/ทุกหน้าได้ชุดเดียวกัน) แล้วแปลงชื่อ/จำนวน
  function stockRows(m, rows) {
    const out = [], cut = Math.floor(m.f * 10000);
    for (const r of rows) {
      const id = r && (r.lpn || r.LPN || r.id || JSON.stringify(r));
      if (fnv(m.seed + '|' + id) % 10000 >= cut) continue;
      out.push(transform(m, r));
    }
    return out;
  }

  const HINT = /"(model[_ ]?(code|name|no|id|desc)?|modelcode|modelname|item_?(code|name)|sku|part_?no|material(_?code|_?name)?|product_?(code|name)|description|desc)"\s*:/i;
  const api = { buildMap, collector, save, load, transform, stockRows, collect, fnv, VOL, EXCL, HINT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SWHDemo = api;
})(typeof self !== 'undefined' ? self : this);
