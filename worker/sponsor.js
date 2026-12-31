/** Sponsors: what is shown where, until when, and how often it was seen. Only the owner's Google account may change anything. Nothing about players is stored. */
import { DurableObject } from 'cloudflare:workers'
import S from '../src/content/sponsor.json'
import { bentrok, CADANGAN, shapeAcara, tampak } from './acara.js'
import { tidy } from './filter.js'
const WITA = 8 * 3600e3, today = () => new Date(Date.now() + WITA).toISOString().slice(0, 10), DATE = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, SLOT = new Map(S.slots.map(s => [s.id, s])), IMG = /^[\w-]{22}$/, ID = /^[a-z0-9]{10}$/, MAX_IMG = 600_000
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
/** Goes by what the file really is, never by what it says it is. */
export function kindOf(b) { const s = (i, t) => [...t].every((c, k) => b[i + k] === c.charCodeAt(0)); if (b.length < 40) return null; if (b[0] === 0x89 && s(1, 'PNG\r\n')) return 'image/png'; if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'; if (s(0, 'RIFF') && s(8, 'WEBP')) return 'image/webp'; return null }
/** Only plain https addresses on a real domain. */
export function linkOf(v) { const t = tidy(v, 300); if (!t) return ''; try { const u = new URL(/^[a-z]+:/i.test(t) ? t : 'https://' + t); return u.protocol === 'https:' && !u.username && !u.password && !u.port && /^(?!\d+(\.\d+){3}$)[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]{1,}$/i.test(u.hostname) ? u.href.slice(0, 300) : null } catch { return null } }
/** The ad as it may be stored, or a sentence saying what is wrong. */
export function shape(d) {
  if (!d || typeof d !== 'object') return 'Data tidak terbaca'; const slot = SLOT.get(d.slot); if (!slot) return 'Pilih tempatnya dulu'; const brand = tidy(d.brand, 40); if (!brand) return 'Nama brand belum diisi'; const link = linkOf(d.link); if (link === null) return 'Alamat link harus diawali https:// dan memakai nama situs yang benar'
  if (!DATE.test(d.from) || !DATE.test(d.to)) return 'Tanggal mulai dan selesai belum lengkap'; if (d.to < d.from) return 'Tanggal selesai lebih awal dari tanggal mulai'; const img = d.img ? String(d.img) : ''; if (img && !IMG.test(img)) return 'Gambar tidak dikenal'; if (!img && slot.kind !== 'klien') return 'Gambar belum diunggah'
  const text = tidy(d.text, slot.kind === 'feed' ? 220 : 140); if ((slot.kind === 'feed' || slot.kind === 'klien') && !text) return slot.kind === 'feed' ? 'Caption belum diisi' : 'Permintaan dari brand belum diisi'
  return { slot: slot.id, brand, handle: tidy(d.handle, 30).replace(/^@/, '').replace(/[^\w.]/g, ''), text, link, img, bg: /^#[0-9a-f]{6}$/i.test(d.bg) ? d.bg : '#fffdf5', fit: d.fit === 'penuh' ? 'penuh' : 'pas', rename: slot.kind === 'kafe' && d.rename === true, mission: slot.kind === 'klien' ? S.missions.find(m => m.id === d.mission)?.id ?? 'poster' : '', from: d.from, to: d.to, on: d.on !== false }
}
export class Sponsor extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS iklan (id TEXT PRIMARY KEY, body TEXT, at INTEGER); CREATE TABLE IF NOT EXISTS gambar (id TEXT PRIMARY KEY, type TEXT, data BLOB, at INTEGER); CREATE TABLE IF NOT EXISTS hitung (day TEXT, id TEXT, kind TEXT, n INTEGER, PRIMARY KEY (day, id, kind)); CREATE TABLE IF NOT EXISTS riwayat (n INTEGER PRIMARY KEY, at INTEGER, what TEXT); CREATE TABLE IF NOT EXISTS setelan (k TEXT PRIMARY KEY, v TEXT); CREATE TABLE IF NOT EXISTS acara (id TEXT PRIMARY KEY, body TEXT, at INTEGER)') }
  rows(q, ...a) { return this.ctx.storage.sql.exec(q, ...a).toArray() }
  off() { return this.rows("SELECT v FROM setelan WHERE k = 'mati'")[0]?.v === '1' }
  all() { return this.rows('SELECT id, body FROM iklan ORDER BY at DESC').map(r => ({ id: r.id, ...JSON.parse(r.body) })) }
  live() { const t = today(); return this.off() ? [] : this.all().filter(a => a.on && a.from <= t && a.to >= t).map(({ from: _f, on: _o, ...a }) => a) }
  note(what) { this.rows('INSERT INTO riwayat (at, what) VALUES (?, ?)', Date.now(), what); this.rows('DELETE FROM riwayat WHERE n <= (SELECT MAX(n) FROM riwayat) - 200') }
  admin() { const n = {}; for (const r of this.rows('SELECT id, day, kind, n FROM hitung ORDER BY day')) ((n[r.id] ??= {})[r.day] ??= {})[r.kind] = r.n; return { today: today(), off: this.off(), list: this.all(), acara: this.acaras(), now: Date.now(), hits: n, log: this.rows('SELECT at, what FROM riwayat ORDER BY n DESC LIMIT 40') } }
  save(id, d) {
    const a = shape(d); if (typeof a === 'string') return { error: a }; const slot = SLOT.get(a.slot); if (a.img && !this.rows('SELECT 1 FROM gambar WHERE id = ?', a.img).length) return { error: 'Gambarnya belum sampai ke server. Unggah lagi.' }
    const had = id ? this.rows('SELECT body FROM iklan WHERE id = ?', id)[0] : null; if (id && !had) return { error: 'Sponsor ini sudah dihapus' }
    if (a.on) { const same = this.all().filter(o => o.id !== id && o.on && o.slot === a.slot && o.from <= a.to && o.to >= a.from), room = slot.many ?? 1; if (same.length >= room) return { error: room === 1 ? `Tanggalnya bertabrakan dengan ${same[0].brand} (${same[0].from} sampai ${same[0].to})` : `Tempat ini sudah penuh, maksimal ${room} sekaligus` } }
    const key = id ?? [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join(''); this.rows('INSERT INTO iklan VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET body = excluded.body', key, JSON.stringify(a), Date.now()); this.note(`${id ? 'Mengubah' : 'Menambah'} ${a.brand} di ${slot.name}${a.on ? '' : ' (dimatikan)'}`); this.sweep(); return { id: key }
  }
  // ---------------------------------------------------------------- events
  acaras() { return this.rows('SELECT id, body FROM acara ORDER BY at DESC').map(r => ({ id: r.id, ...JSON.parse(r.body) })) }
  acaraLive() { return tampak(this.acaras()) }
  /** Goes up with every change the owner makes, so games know when to fetch the sponsors again. */
  versi() { return this.rows('SELECT MAX(n) n FROM riwayat')[0]?.n ?? 0 }
  kabar() { return { list: this.acaraLive(), v: this.versi() } }
  saveAcara(id, d) {
    const a = shapeAcara(d); if (typeof a === 'string') return { error: a }; if (id && !this.rows('SELECT 1 FROM acara WHERE id = ?', id).length) return { error: 'Acara ini sudah dihapus' }; const rest = this.acaras().filter(o => o.id !== id)
    if (!id && rest.length >= 60) return { error: 'Sudah ada 60 acara. Hapus yang lama dulu.' }; const clash = a.on && bentrok(a, rest); if (clash) return { error: `Tempat dan waktunya bertabrakan dengan ${clash.nama}` }
    const key = id ?? [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join(''); this.rows('INSERT INTO acara VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET body = excluded.body', key, JSON.stringify(a), Date.now()); this.note(`${id ? 'Mengubah' : 'Mengundang semua pemain ke'} acara ${a.nama}${a.on ? '' : ' (dimatikan)'}`); return { id: key }
  }
  dropAcara(id) { const r = this.rows('SELECT body FROM acara WHERE id = ?', id)[0]; if (!r) return; this.rows('DELETE FROM acara WHERE id = ?', id); this.note(`Menghapus acara ${JSON.parse(r.body).nama}`) }
  drop(id) { const r = this.rows('SELECT body FROM iklan WHERE id = ?', id)[0]; if (!r) return; const a = JSON.parse(r.body); this.rows('DELETE FROM iklan WHERE id = ?', id); this.rows('DELETE FROM hitung WHERE id = ?', id); this.note(`Menghapus ${a.brand} dari ${SLOT.get(a.slot)?.name ?? a.slot}`); this.sweep() }
  power(on) { this.rows("INSERT INTO setelan VALUES ('mati', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", on ? '0' : '1'); this.note(on ? 'Menyalakan semua sponsor' : 'Mematikan semua sponsor') }
  /** Pictures nobody uses any more go after an hour. */
  sweep() { const used = new Set(this.all().map(a => a.img)); for (const g of this.rows('SELECT id FROM gambar WHERE at < ?', Date.now() - 36e5)) if (!used.has(g.id)) this.rows('DELETE FROM gambar WHERE id = ?', g.id) }
  addImage(id, type, data) { if (this.rows('SELECT COUNT(*) n FROM gambar')[0].n >= 300) this.sweep(); this.rows('INSERT INTO gambar VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET at = excluded.at', id, type, data, Date.now()) }
  image(id) { const r = this.rows('SELECT type, data FROM gambar WHERE id = ?', id)[0]; return r ? { type: r.type, data: r.data } : null }
  hit(l) { const t = today(), ok = new Set(this.live().map(a => a.id)); for (const [id, k, n] of l) if (ok.has(id)) this.rows('INSERT INTO hitung VALUES (?, ?, ?, ?) ON CONFLICT (day, id, kind) DO UPDATE SET n = n + excluded.n', t, id, k, n) }
}
const json = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } })
/** The last good answer is kept for a week, so players never notice when storage is briefly out of reach. */
async function aman(u, name, get, spare) {
  const key = new Request(u.origin + '/api/sponsor/simpanan/' + name); try { const d = await get(); await caches.default.put(key, json(d, 200, { 'cache-control': 'public, max-age=604800' })); return d } catch (e) { const had = await caches.default.match(key); if (had) { const d = await had.json(); if (d.list?.length || !spare) return name === 'acara' ? { list: d.list } : d } if (spare) return spare; throw e }
}
export async function sponsor(r, env, u, path, me, hash) {
  const box = env.SPONSOR.get(env.SPONSOR.idFromName('semua'))
  if (path === '/api/sponsor' && r.method === 'GET') { const key = new Request(u.origin + path), had = await caches.default.match(key); if (had) return had; const out = json(await aman(u, 'iklan', async () => ({ list: await box.live() })), 200, { 'cache-control': 'public, max-age=20' }); await caches.default.put(key, out.clone()); return out }
  // the clock is always fresh, so every player sees the first rocket at the same moment
  if (path === '/api/sponsor/acara' && r.method === 'GET') { const key = new Request(u.origin + path), had = await caches.default.match(key); let k = had ? await had.json() : null; if (!k) { k = await aman(u, 'acara', () => box.kabar(), { list: tampak(CADANGAN) }); await caches.default.put(key, json(k, 200, { 'cache-control': 'public, max-age=20' })) } return json({ now: Date.now(), ...k }) }
  const img = /^\/api\/sponsor\/img\/([\w-]{22})$/.exec(path)?.[1]
  if (img && r.method === 'GET') { const key = new Request(u.origin + path), had = await caches.default.match(key); if (had) return had; const g = await box.image(img); if (!g) return json({}, 404); const out = new Response(g.data, { headers: { 'content-type': g.type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'content-disposition': 'inline' } }); await caches.default.put(key, out.clone()); return out }
  const own = r.headers.get('origin') === u.origin
  if (path === '/api/sponsor/hit' && r.method === 'POST') { if (!own) return json({}, 403); const t = await r.text(); if (t.length > 2000) return json({}, 413); let l; try { l = JSON.parse(t).l } catch { l = null } if (!Array.isArray(l)) return json({}, 400); await box.hit(l.slice(0, 20).filter(x => Array.isArray(x) && ID.test(x[0]) && ['lihat', 'buka', 'kunjung'].includes(x[1])).map(([id, k, n]) => [id, k, Math.max(1, Math.min(10, Math.floor(Number(n)) || 1))])); return new Response(null, { status: 204 }) }
  // everything below belongs to the owner
  if (!me) return json({ error: 'masuk dulu' }, 401); if (!env.OWNER_HASH || (await hash('pemilik:' + me.email.trim().toLowerCase())) !== env.OWNER_HASH) return json({ error: 'bukan pemilik', email: me.email }, 403)
  if (path === '/api/sponsor/admin' && r.method === 'GET') return json({ ...(await box.admin()), email: me.email })
  if (!own || r.headers.get('x-sosmed') !== '1') return json({ error: 'ditolak' }, 403); const fresh = () => Promise.all(['', '/acara'].map(q => caches.default.delete(new Request(u.origin + '/api/sponsor' + q))))
  if (path === '/api/sponsor/gambar' && r.method === 'POST') { if (+(r.headers.get('content-length') ?? 0) > MAX_IMG) return json({ error: 'Gambarnya terlalu besar' }, 413); const b = new Uint8Array(await r.arrayBuffer()); if (b.length > MAX_IMG) return json({ error: 'Gambarnya terlalu besar' }, 413); const type = kindOf(b); if (!type) return json({ error: 'Hanya PNG, JPG, atau WebP' }, 415); const id = b64((await crypto.subtle.digest('SHA-256', b)).slice(0, 16)); await box.addImage(id, type, b); return json({ id }) }
  if (path === '/api/sponsor/saklar' && r.method === 'POST') { const d = await r.json().catch(() => ({})); await box.power(d.on === true); await fresh(); return json({ ok: true }) }
  const ac = /^\/api\/sponsor\/acara(?:\/([a-z0-9]{10}))?$/.exec(path)
  if (ac) { const done = () => caches.default.delete(new Request(u.origin + '/api/sponsor/acara')); if (ac[1] && r.method === 'DELETE') { await box.dropAcara(ac[1]); await done(); return json({ ok: true }) } if (r.method === 'POST' || r.method === 'PUT') { const t = await r.text(); if (t.length > 4000) return json({ error: 'terlalu panjang' }, 413); let d; try { d = JSON.parse(t) } catch { return json({ error: 'rusak' }, 400) } const out = await box.saveAcara(ac[1] ?? null, d); await done(); return json(out, out.error ? 422 : 200) } }
  const id = /^\/api\/sponsor\/iklan(?:\/([a-z0-9]{10}))?$/.exec(path)
  if (id && (r.method === 'POST' || r.method === 'PUT')) { const t = await r.text(); if (t.length > 4000) return json({ error: 'terlalu panjang' }, 413); let d; try { d = JSON.parse(t) } catch { return json({ error: 'rusak' }, 400) } const out = await box.save(id[1] ?? null, d); await fresh(); return json(out, out.error ? 422 : 200) }
  if (id?.[1] && r.method === 'DELETE') { await box.drop(id[1]); await fresh(); return json({ ok: true }) }
  return json({ error: 'tidak ada' }, 404)
}
