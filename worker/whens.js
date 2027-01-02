/** Whensapp: friends, private chat and who is online. A player is known by a short code that says nothing about their device, name or account.
 *  Only friends can write to each other. Places are places inside the game, never where someone really is. */
import { DurableObject } from 'cloudflare:workers'
import { digits, refuse, tidy } from './filter.js'
import { dress } from './lounge.js'
import { BESAR, petak } from './lahan.js'
import { giliran, LEVEL } from './circle.js'
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CODE = /^[A-HJ-NP-Z2-9]{8}$/, PLACES = new Set(['room', 'bersama', 'gang', 'cafe', 'taman', 'kota', 'mall', 'petshop', 'rs', 'pantai', 'bukit', 'kafe_kota', 'kafe_taman', 'kafe_pantai', 'lahan', 'pasar', 'skatepark']), KINDS = new Set(['wfc', 'kolab', 'jalan'])
const FRIENDS = 100, ASKS = 30, KEEP = 30 * 864e5, LINES = 200
/** The public code of a player, always the same for the same key. */
export async function codeOf(who) { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kode:' + who))); return [...b.slice(0, 8)].map(x => AB[x & 31]).join('') }
export class Whens extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS orang (code TEXT PRIMARY KEY, who TEXT, name TEXT, look TEXT, level INTEGER, tampil INTEGER, seen INTEGER);
      CREATE TABLE IF NOT EXISTS ikatan (a TEXT, b TEXT, jenis TEXT, at INTEGER, PRIMARY KEY (a, b)); CREATE INDEX IF NOT EXISTS ikatan_b ON ikatan (b, jenis);
      CREATE TABLE IF NOT EXISTS pesan (id INTEGER PRIMARY KEY AUTOINCREMENT, pasang TEXT, dari TEXT, isi TEXT, ajak TEXT, jawab TEXT, at INTEGER, baca INTEGER); CREATE INDEX IF NOT EXISTS pesan_p ON pesan (pasang, id); CREATE INDEX IF NOT EXISTS pesan_b ON pesan (pasang, baca, dari); CREATE TABLE IF NOT EXISTS milik (who TEXT PRIMARY KEY, akun TEXT);
      CREATE TABLE IF NOT EXISTS anggota (code TEXT PRIMARY KEY, baca INTEGER, at INTEGER); CREATE TABLE IF NOT EXISTS grup (id INTEGER PRIMARY KEY AUTOINCREMENT, dari TEXT, npc TEXT, isi TEXT, at INTEGER);
      CREATE TABLE IF NOT EXISTS lahan (code TEXT PRIMARY KEY, isi TEXT, buka INTEGER, at INTEGER); CREATE TABLE IF NOT EXISTS tamu (id INTEGER PRIMARY KEY AUTOINCREMENT, tuan TEXT, dari TEXT, jenis TEXT, isi TEXT, at INTEGER, baca INTEGER); CREATE INDEX IF NOT EXISTS tamu_t ON tamu (tuan, id)`)
  }
  rows(q, ...a) { return this.ctx.storage.sql.exec(q, ...a).toArray() }
  /** One key belongs to one account. False when somebody else's account already uses it. */
  claim(who, akun) { const had = this.rows('SELECT akun FROM milik WHERE who = ?', who)[0]; if (had) return had.akun === akun; this.rows('INSERT INTO milik VALUES (?, ?)', who, akun); return true }
  async fetch(r) { const [a, b] = Object.values(new WebSocketPair()), code = r.headers.get('x-code'); b.serializeAttachment({ code, who: r.headers.get('x-who'), at: Date.now() }); this.ctx.acceptWebSocket(b, [code]); return new Response(null, { status: 101, webSocket: a }) }
  live(w) { const a = w.readyState === 1 && w.deserializeAttachment(); if (!a?.in) return null; const t = Math.max(a.at, this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() ?? 0); return Date.now() - t < 100e3 ? a : null }
  on(code) { for (const w of this.ctx.getWebSockets(code)) { const a = this.live(w); if (a) return a } return null }
  to(code, m) { const s = JSON.stringify(m); for (const w of this.ctx.getWebSockets(code)) if (w.readyState === 1 && w.deserializeAttachment()?.in) try { w.send(s) } catch { /* leaving */ } }
  bond(a, b) { return this.rows('SELECT jenis, at FROM ikatan WHERE a = ? AND b = ?', a, b)[0] }
  tie(a, b, j) { this.rows('INSERT OR REPLACE INTO ikatan VALUES (?, ?, ?, ?)', a, b, j, Date.now()) }
  cut(a, b) { this.rows('DELETE FROM ikatan WHERE a = ? AND b = ?', a, b) }
  card(code) { const p = this.rows('SELECT code, name, look, level FROM orang WHERE code = ?', code)[0]; return p ? { ...p, look: JSON.parse(p.look) } : null }
  friend(me, code) { const c = this.card(code); if (!c) return null; const o = this.on(code), k = pair(me, code), l = this.rows('SELECT isi, ajak, dari, at FROM pesan WHERE pasang = ? ORDER BY id DESC LIMIT 1', k)[0]; return { ...c, lahan: !!this.rows('SELECT buka FROM lahan WHERE code = ?', code)[0]?.buka, on: !!o, place: o?.place ?? '', room: o?.room ?? 0, baru: this.rows('SELECT COUNT(*) n FROM pesan WHERE pasang = ? AND dari = ? AND baca = 0', k, code)[0].n, last: l ? { s: l.isi, ajak: l.ajak, me: l.dari === me, at: l.at } : null } }
  friends(me) { return this.rows("SELECT b FROM ikatan WHERE a = ? AND jenis = 'teman'", me).map(r => r.b) }
  /** Tells every friend who is here how this player is doing now. */
  spread(me) { for (const f of this.friends(me)) if (this.on(f)) this.to(f, { t: 'f', f: this.friend(f, me) }) }
  full(me) { return { t: 'all', me, friends: this.friends(me).map(f => this.friend(me, f)).filter(Boolean), asks: this.rows("SELECT a FROM ikatan WHERE b = ? AND jenis = 'minta'", me).map(r => this.card(r.a)).filter(Boolean), sent: this.rows("SELECT b FROM ikatan WHERE a = ? AND jenis = 'minta'", me).map(r => r.b), blocked: this.rows("SELECT b FROM ikatan WHERE a = ? AND jenis = 'blokir'", me).map(r => this.card(r.b)).filter(Boolean).map(({ code, name }) => ({ code, name })), show: !!this.rows('SELECT tampil FROM orang WHERE code = ?', me)[0]?.tampil, grup: this.gsum(me), kabar: this.rows('SELECT * FROM tamu WHERE tuan = ? ORDER BY id DESC LIMIT 40', me).filter(m => !m.baca).reverse().map(m => this.cat(m)) } }
  line(m, me) { return { id: m.id, me: m.dari === me, s: m.isi, ajak: m.ajak, jawab: m.jawab, at: m.at, baca: !!m.baca } }
  // ---------------------------------------------------------------- visiting a friend's plot
  cat(m) { const c = this.card(m.dari); return { id: m.id, code: m.dari, name: c?.name ?? 'Tamu', jenis: m.jenis, s: m.isi, at: m.at } }
  /** May this player step onto that plot? Called by the room itself as well, so a changed game cannot slip in. */
  boleh(me, tuan) { return this.bond(me, tuan)?.jenis === 'teman' && !!this.rows('SELECT buka FROM lahan WHERE code = ?', tuan)[0]?.buka }
  /** The guest book as this player may see it: nothing from people they blocked. */
  buku(me, tuan) { return this.rows("SELECT * FROM tamu WHERE tuan = ? ORDER BY id DESC LIMIT 60", tuan).filter(m => m.jenis === 'buku' && this.bond(me, m.dari)?.jenis !== 'blokir').slice(0, 20).map(m => ({ ...this.cat(m), me: m.dari === me })) }
  async usir(tuan, code) { try { await this.env.LOUNGE.get(this.env.LOUNGE.idFromName('lahan-' + tuan)).usir(tuan, code) } catch { /* nobody there */ } }
  catat(tuan, dari, jenis, isi) { this.rows('INSERT INTO tamu (tuan, dari, jenis, isi, at, baca) VALUES (?, ?, ?, ?, ?, 0)', tuan, dari, jenis, isi, Date.now()); const m = this.rows('SELECT * FROM tamu WHERE tuan = ? ORDER BY id DESC LIMIT 1', tuan)[0]; this.rows('DELETE FROM tamu WHERE tuan = ? AND id <= (SELECT id FROM tamu WHERE tuan = ? ORDER BY id DESC LIMIT 1 OFFSET 60)', tuan, tuan); this.to(tuan, { t: 'kabar', list: [this.cat(m)] }) }
  /** Everything about a player goes: profile, friends, chats. */
  wipe(who, code) { for (const f of this.friends(code)) this.to(f, { t: 'f-', code }); this.rows('DELETE FROM pesan WHERE pasang LIKE ? OR pasang LIKE ?', code + ':%', '%:' + code); this.rows('DELETE FROM ikatan WHERE a = ? OR b = ?', code, code); this.rows('DELETE FROM orang WHERE code = ?', code); this.rows('DELETE FROM milik WHERE who = ?', who); this.rows('DELETE FROM lahan WHERE code = ?', code); this.rows('DELETE FROM tamu WHERE tuan = ? OR dari = ?', code, code); this.rows('DELETE FROM grup WHERE dari = ?', code); this.rows('DELETE FROM anggota WHERE code = ?', code); for (const w of this.ctx.getWebSockets(code)) try { w.close(4010, 'dihapus') } catch { /* gone */ } }
  put(me, to, isi, ajak = null) { const k = pair(me, to), now = Date.now(); this.rows('INSERT INTO pesan (pasang, dari, isi, ajak, jawab, at, baca) VALUES (?, ?, ?, ?, NULL, ?, 0)', k, me, isi, ajak, now); const m = this.rows('SELECT * FROM pesan WHERE pasang = ? ORDER BY id DESC LIMIT 1', k)[0]; if (m.id % 25 === 0) this.rows('DELETE FROM pesan WHERE pasang = ? AND id <= (SELECT id FROM pesan WHERE pasang = ? ORDER BY id DESC LIMIT 1 OFFSET ?)', k, k, LINES); this.to(me, { t: 'c', code: to, m: this.line(m, me) }); this.to(to, { t: 'c', code: me, m: this.line(m, to) }) }
  // ---------------------------------------------------------------- Circle Sosmed, the one group everybody of a certain level may join
  gin(code) { return this.rows('SELECT baca FROM anggota WHERE code = ?', code)[0] }
  gorang(code) { const c = this.card(code); return c && { code: c.code, name: c.name, look: c.look, level: c.level } }
  gline(m, me) { return { id: m.id, me: m.dari === me, code: m.dari, npc: m.npc, s: m.isi, at: m.at } }
  /** Members, counted at most every ten minutes. */
  jumlah(fresh) { const now = Date.now(); if (fresh || !this.anggota || now - this.anggota.at > 600e3) this.anggota = { at: now, n: this.rows("SELECT COUNT(*) n FROM anggota WHERE code <> '-sapu'")[0].n }; return this.anggota.n }
  gsum(me) { const a = this.gin(me), l = this.rows('SELECT * FROM grup ORDER BY id DESC LIMIT 1')[0]; return { in: !!a, n: this.jumlah(), baru: a ? Math.min(99, this.rows('SELECT COUNT(*) n FROM (SELECT 1 FROM grup WHERE id > ? AND dari IS NOT ? LIMIT 99)', a.baca, me)[0].n) : 0, last: l ? { s: l.isi, npc: l.npc, name: l.dari ? this.card(l.dari)?.name ?? '' : '', at: l.at } : null } }
  /** The chat as this player may see it: nothing from people they blocked. */
  glog(me) { const no = new Set(this.rows("SELECT b FROM ikatan WHERE a = ? AND jenis = 'blokir'", me).map(r => r.b)), l = this.rows('SELECT * FROM grup ORDER BY id DESC LIMIT 60').reverse().filter(m => !no.has(m.dari)); this.gread(me); return { t: 'g', ...this.gsum(me), on: this.gon().length, list: l.map(m => this.gline(m, me)), orang: [...new Set(l.map(m => m.dari).filter(Boolean))].map(c => this.gorang(c)).filter(Boolean) } }
  gread(me) { this.rows('UPDATE anggota SET baca = (SELECT COALESCE(MAX(id), 0) FROM grup) WHERE code = ?', me) }
  /** Members who are playing right now. */
  gon() { const seen = new Set(); for (const w of this.ctx.getWebSockets()) { const a = this.live(w); if (a) seen.add(a.code) } return [...seen].filter(c => this.gin(c)) }
  gput(dari, npc, isi) { this.rows('INSERT INTO grup (dari, npc, isi, at) VALUES (?, ?, ?, ?)', dari, npc, isi, Date.now()); const m = this.rows('SELECT * FROM grup ORDER BY id DESC LIMIT 1')[0], p = dari && this.gorang(dari); this.rows('DELETE FROM grup WHERE id <= ?', m.id - 300); for (const c of this.gon()) if (!dari || this.bond(c, dari)?.jenis !== 'blokir') this.to(c, { t: 'gc', m: this.gline(m, c), p }) }
  /** Residents speak only when the group is quiet, and only while somebody is there to read it. */
  async gsepi() { const now = Date.now(), n = giliran(now, this.rows('SELECT * FROM grup ORDER BY id DESC LIMIT 80').reverse().map(m => ({ npc: m.npc, code: m.dari, s: m.isi, at: m.at }))); if (n) this.gput(null, n.npc, n.s); if (this.gon().length && !(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(now + 185e3) }
  async alarm() { if (this.gon().length) await this.gsepi() }
  async group(d, a, say, no) {
    const me = a.code, now = Date.now()
    if (d.t === 'g+') { if ((this.card(me)?.level ?? 1) < LEVEL) return no('level'); if (!this.gin(me)) { this.rows('INSERT INTO anggota VALUES (?, 0, ?)', me, now); this.jumlah(true) } await this.gsepi(); return say(this.glog(me)) }
    if (!this.gin(me)) return no('grup')
    if (d.t === 'g-') { this.rows('DELETE FROM anggota WHERE code = ?', me); this.jumlah(true); return say({ t: 'g', ...this.gsum(me), on: 0, list: null, orang: [] }) }
    if (d.t === 'g') { await this.gsepi(); return say(this.glog(me)) }
    if (d.t === 'gbaca') return this.gread(me)
    if (d.t === 'glapor' && Number.isInteger(d.id)) {
      const m = this.rows('SELECT dari FROM grup WHERE id = ? AND dari IS NOT NULL', d.id)[0]; if (!m || m.dari === me || now - (a.rep ?? 0) < 5000) return; a.rep = now; const p = this.rows('SELECT who, name FROM orang WHERE code = ?', m.dari)[0]; this.cut(m.dari, me); this.tie(me, m.dari, 'blokir')
      if (p) { const lines = this.rows('SELECT isi FROM grup WHERE dari = ? ORDER BY id DESC LIMIT 6', m.dari).map(x => x.isi).reverse(); if (await this.env.STATS.get(this.env.STATS.idFromName('all')).complain({ who: p.who, by: a.who, name: p.name, lines })) { this.rows('DELETE FROM grup WHERE dari = ?', m.dari); this.rows('DELETE FROM anggota WHERE code = ?', m.dari); for (const w of this.ctx.getWebSockets(m.dari)) try { w.close(4003, 'blokir') } catch { /* gone */ } } }
      this.to(me, this.full(me)); return say(this.glog(me))
    }
    if (d.t === 'gc') {
      const s = tidy(d.s, 240); if (!s) return; const recent = this.rows('SELECT dari, isi, at FROM grup ORDER BY id DESC LIMIT 40').filter(m => m.dari === me && m.at > now - 60e3).slice(0, 8); let why = refuse(s)
      if (!why && ((recent[0] && now - recent[0].at < 2000) || recent.length >= 8)) why = 'cepat'; if (!why && recent[0]?.isi === s) why = 'ulang'; if (!why && digits(s) && digits(s) + recent.reduce((n, l) => n + digits(l.isi), 0) >= 9) why = 'pribadi'
      if (why) return no(why); this.gput(me, null, s); this.gread(me); if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(now + 190e3)
    }
  }
  async webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment(); if (typeof raw !== 'string' || raw.length > (raw.startsWith('{"t":"lahan"') ? BESAR : 2400) || !a) return; let d; try { d = JSON.parse(raw) } catch { return } if (!d || typeof d !== 'object') return
    const now = Date.now(), me = a.code, say = m => ws.send(JSON.stringify(m)), no = why => say({ t: 'no', why }); a.n = now - (a.from ?? 0) > 10000 ? 1 : (a.n ?? 0) + 1; if (a.n === 1) a.from = now; if (a.n > 50) { ws.close(4008, 'terlalu cepat'); return } a.at = now
    const keep = () => ws.serializeAttachment(a), to = CODE.test(d.code) && d.code !== me ? d.code : null, place = PLACES.has(d.place) ? d.place : '', room = Number.isInteger(d.room) && d.room > 0 && d.room < 100 ? d.room : 0
    if (d.t === 'hi' || d.t === 'aku') {
      const look = dress(d.look); if (!look) return ws.close(4002, 'data'); let name = tidy(d.name, 18).replace(/[^\p{L}\p{N} ._-]/gu, ''); if (!name || refuse(name)) name = 'Penghuni'; const level = Math.max(1, Math.min(100, Number.isInteger(d.level) ? d.level : 1)), had = this.rows('SELECT who, tampil FROM orang WHERE code = ?', me)[0]; if (had && had.who !== a.who) return ws.close(4002, 'data')
      this.rows('INSERT OR REPLACE INTO orang VALUES (?, ?, ?, ?, ?, ?, ?)', me, a.who, name, JSON.stringify(look), level, had ? had.tampil : 1, now); if (d.t === 'aku') { keep(); this.spread(me); return }
      if (now - (this.sapu ?? 0) > 6 * 3600e3 && now - (this.rows("SELECT at FROM anggota WHERE code = '-sapu'")[0]?.at ?? 0) > 864e5) { this.sapu = now; this.rows("INSERT OR REPLACE INTO anggota VALUES ('-sapu', 0, ?)", now); this.rows('DELETE FROM pesan WHERE at < ?', now - KEEP); this.rows('DELETE FROM grup WHERE at < ?', now - KEEP); this.rows('DELETE FROM tamu WHERE at < ?', now - 3 * KEEP) } Object.assign(a, { in: 1, place, room }); keep(); say(this.full(me)); this.spread(me); return
    }
    if (!a.in) return
    if (d.t === 'di') { if (a.place === place && a.room === room) return keep(); a.place = place; a.room = room; if (place !== 'lahan') a.lihat = null; keep(); this.spread(me); return }
    if (d.t === 'tampil') { this.rows('UPDATE orang SET tampil = ? WHERE code = ?', d.on ? 1 : 0, me); keep(); return }
    if (d.t === 'cari') {
      if (now - (a.scan ?? 0) < 1500) { keep(); return no('pelan') } a.scan = now; keep(); const seen = new Set([me]), list = []
      for (const w of this.ctx.getWebSockets()) { const o = this.live(w); if (!o || seen.has(o.code)) continue; seen.add(o.code); const p = this.rows('SELECT tampil FROM orang WHERE code = ?', o.code)[0]; if (!p || (!p.tampil && this.bond(me, o.code)?.jenis !== 'teman') || this.bond(me, o.code)?.jenis === 'blokir' || this.bond(o.code, me)?.jenis === 'blokir') continue; list.push({ code: o.code, place: o.place, room: o.room, near: o.place === a.place && !['room', 'lahan'].includes(o.place) }); if (list.length >= 300) break }
      list.sort((x, y) => y.near - x.near); say({ t: 'cari', list: list.slice(0, 40).map(x => ({ ...this.card(x.code), ...x })), total: seen.size - 1 }); return
    }
    if (d.t === 'lahan') {
      const isi = d.isi ? petak(d.isi) : null, had = this.rows('SELECT isi, buka FROM lahan WHERE code = ?', me)[0], buka = d.buka ? 1 : 0; keep(); if (!isi && !had) return; const s = isi ? JSON.stringify(isi) : had.isi; if (had && had.isi === s && had.buka === buka) return
      this.rows('INSERT OR REPLACE INTO lahan VALUES (?, ?, ?, ?)', me, s, buka, now); const sini = this.friends(me).filter(f => this.on(f)?.lihat === me); if (buka) for (const f of sini) this.to(f, { t: 'lahan', code: me, isi: JSON.parse(s) }); else { for (const f of sini) this.to(f, { t: 'tutup', code: me }); await this.usir(me) } if ((had?.buka ?? 0) !== buka) this.spread(me); return
    }
    if (d.t === 'buku') { keep(); return say({ t: 'buku', code: me, list: this.buku(me, me) }) }
    if (d.t === 'kabar') { this.rows('UPDATE tamu SET baca = 1 WHERE tuan = ? AND baca = 0', me); keep(); return }
    if (d.t === 'buku-' && Number.isInteger(d.id)) { this.rows('DELETE FROM tamu WHERE id = ? AND (tuan = ? OR dari = ?)', d.id, me, me); keep(); return say({ t: 'buku', code: me, list: this.buku(me, me) }) }
    if (d.t === 'hapus') { this.wipe(a.who, me); return }
    if (/^g[+-]?$|^g(c|baca|lapor)$/.test(d.t)) { keep(); await this.group(d, a, say, no); keep(); return }
    if (!to) { keep(); return d.t === 'tambah' ? no('kode') : undefined }
    const b = this.bond(me, to)?.jenis, c = this.bond(to, me)
    if (d.t === 'tambah') {
      const card = this.card(to); if (!card || c?.jenis === 'blokir') { keep(); return no('kode') } if (b === 'teman') { keep(); return no('sudah') }
      if (this.friends(me).length >= FRIENDS || this.friends(to).length >= FRIENDS) { keep(); return no('penuh') }
      if (c?.jenis === 'minta') this.accept(me, to)
      else { a.asks = (a.asks ?? []).filter(t => t > now - 3600e3); if (a.asks.length >= 15 || this.rows("SELECT COUNT(*) n FROM ikatan WHERE b = ? AND jenis = 'minta'", to)[0].n >= ASKS) { keep(); return no('pelan') } if (b === 'tolak' && now - this.bond(me, to).at < 864e5) { keep(); return say({ t: 'sent', code: to }) } a.asks.push(now); this.tie(me, to, 'minta'); say({ t: 'sent', code: to }); this.to(to, { t: 'ask', p: this.card(me) }) }
    } else if (d.t === 'terima') { if (c?.jenis === 'minta') { if (this.friends(me).length >= FRIENDS) { keep(); return no('penuh') } this.accept(me, to) } }
    else if (d.t === 'tolak') { if (c?.jenis === 'minta') this.tie(to, me, 'tolak'); say({ t: 'ask-', code: to }) }
    else if (d.t === 'putus') { if (b === 'teman') { this.cut(me, to); this.cut(to, me); this.rows('DELETE FROM pesan WHERE pasang = ?', pair(me, to)); this.to(me, { t: 'f-', code: to }); this.to(to, { t: 'f-', code: me }); await this.usir(me, to); await this.usir(to, me) } }
    else if (d.t === 'blokir' || d.t === 'lapor') {
      if (d.t === 'lapor' && now - (a.rep ?? 0) > 5000) { a.rep = now; const p = this.rows('SELECT who, name FROM orang WHERE code = ?', to)[0]; if (p) { const lines = this.rows('SELECT isi FROM pesan WHERE pasang = ? AND dari = ? AND ajak IS NULL ORDER BY id DESC LIMIT 6', pair(me, to), to).map(m => m.isi).reverse(); keep(); if (await this.env.STATS.get(this.env.STATS.idFromName('all')).complain({ who: p.who, by: a.who, name: p.name, lines })) for (const w of this.ctx.getWebSockets(to)) try { w.close(4003, 'blokir') } catch { /* gone */ } } }
      this.cut(to, me); if (this.card(to)) this.tie(me, to, 'blokir'); this.rows('DELETE FROM pesan WHERE pasang = ?', pair(me, to)); this.rows("DELETE FROM tamu WHERE tuan = ? AND dari = ?", me, to); this.to(to, { t: 'f-', code: me }); this.to(me, this.full(me)); await this.usir(me, to); await this.usir(to, me)
    } else if (d.t === 'buka') { if (b === 'blokir') { this.cut(me, to); this.to(me, this.full(me)) } }
    else if (b !== 'teman') { keep(); return no('teman') }
    else if (d.t === 'lihat') { const l = this.rows('SELECT isi, buka FROM lahan WHERE code = ?', to)[0]; if (!l?.buka) { keep(); return no(l ? 'tutup' : 'kosong') } a.lihat = to; if (now - (a.datang ?? 0) > 60000) { a.datang = now; this.to(to, { t: 'datang', code: me }) } say({ t: 'lihat', code: to, isi: JSON.parse(l.isi), buku: this.buku(me, to) }) }
    else if (d.t === 'siram') { if (this.boleh(me, to) && !this.rows('SELECT dari, jenis, baca, at FROM tamu WHERE tuan = ? ORDER BY id DESC LIMIT 60', to).some(m => m.dari === me && m.jenis === 'siram' && (!m.baca || now - m.at < 600e3))) this.catat(to, me, 'siram', '') }
    else if (d.t === 'tulis') {
      const s = tidy(d.s, 120); if (!s) return; if (!this.boleh(me, to)) { keep(); return no('tutup') } let why = refuse(s) ?? (digits(s) >= 7 ? 'pribadi' : null); const aku = this.rows('SELECT dari, jenis, isi, at FROM tamu WHERE tuan = ? ORDER BY id DESC LIMIT 60', to).filter(m => m.dari === me && m.jenis === 'buku')
      if (!why && aku[0]?.isi === s) why = 'ulang'; if (!why && aku[0] && now - aku[0].at < 60e3) why = 'buku'; if (why) { keep(); return no(why) } this.catat(to, me, 'buku', s); say({ t: 'buku', code: to, list: this.buku(me, to) })
    }
    else if (d.t === 'log') { this.rows('UPDATE pesan SET baca = 1 WHERE pasang = ? AND dari = ? AND baca = 0', pair(me, to), to); say({ t: 'log', code: to, list: this.rows('SELECT * FROM pesan WHERE pasang = ? ORDER BY id DESC LIMIT 60', pair(me, to)).reverse().map(m => this.line(m, me)) }); this.to(to, { t: 'baca', code: me }) }
    else if (d.t === 'baca') { this.rows('UPDATE pesan SET baca = 1 WHERE pasang = ? AND dari = ? AND baca = 0', pair(me, to), to); this.to(to, { t: 'baca', code: me }) }
    else if (d.t === 'c') {
      const s = tidy(d.s, 200); if (!s) return; let why = now - (a.said ?? 0) < 500 ? 'cepat' : refuse(s); const recent = this.rows('SELECT dari, isi, at FROM pesan WHERE pasang = ? ORDER BY id DESC LIMIT 30', pair(me, to)).filter(m => m.dari === me && m.at > now - 60e3).slice(0, 12)
      if (!why && recent.length >= 12) why = 'cepat'; if (!why && recent[0]?.isi === s && now - recent[0].at < 10000) why = 'ulang'; if (!why && digits(s) && digits(s) + recent.reduce((n, l) => n + digits(l.isi), 0) >= 9) why = 'pribadi'
      if (why) { keep(); return no(why) } a.said = now; this.put(me, to, s)
    } else if (d.t === 'ajak' && KINDS.has(d.k)) { if (now - (a.inv ?? 0) < 15000) { keep(); return no('ajak') } a.inv = now; this.rows("UPDATE pesan SET jawab = 'lewat' WHERE pasang = ? AND ajak IS NOT NULL AND jawab IS NULL", pair(me, to)); this.put(me, to, '', d.k) }
    else if (d.t === 'jawab' && Number.isInteger(d.id)) { const m = this.rows('SELECT * FROM pesan WHERE id = ? AND pasang = ?', d.id, pair(me, to))[0]; if (m && m.ajak && !m.jawab && m.dari === to && now - m.at < 3600e3) { const j = d.ok ? 'ya' : 'nanti'; this.rows('UPDATE pesan SET jawab = ? WHERE id = ?', j, m.id); for (const [x, y] of [[me, to], [to, me]]) this.to(x, { t: 'jawab', code: y, id: m.id, jawab: j, ajak: m.ajak }) } else no('basi') }
    keep()
  }
  accept(me, to) { this.tie(me, to, 'teman'); this.tie(to, me, 'teman'); this.to(me, { t: 'ask-', code: to }); this.to(me, { t: 'f', f: this.friend(me, to), fresh: 1 }); this.to(to, { t: 'f', f: this.friend(to, me), fresh: 1 }) }
  gone(ws) { const a = ws.deserializeAttachment(); if (!a?.in) return; a.in = 0; ws.serializeAttachment(a); this.rows('UPDATE orang SET seen = ? WHERE code = ?', Date.now(), a.code); if (!this.on(a.code)) this.spread(a.code) }
  webSocketClose(ws, code) { this.gone(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code) } catch { /* done */ } }
  webSocketError(ws) { this.gone(ws) }
}
const pair = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`)
export const hub = env => env.WHENS.get(env.WHENS.idFromName('all'))
export async function whens(r, env, u, hash) {
  if (r.headers.get('upgrade') !== 'websocket') return new Response(null, { status: 426 }); if (r.headers.get('origin') !== u.origin) return new Response(null, { status: 403 }); const id = u.searchParams.get('d') ?? ''; if (!/^[a-f0-9]{24}$/.test(id)) return new Response(null, { status: 400 })
  const who = await hash('ruang:' + id); if (await env.STATS.get(env.STATS.idFromName('all')).barred(who).catch(() => false)) return new Response(null, { status: 403 }); const h = new Headers(r.headers); h.set('x-who', who); h.set('x-code', await codeOf(who)); return hub(env).fetch(new Request(r.url, { headers: h }))
}
