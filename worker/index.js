/** Server side of Sosmed Life!: Google sign-in and cloud saves. Everything else is served as static files.
 *  There are no secrets here. Google's answer is checked against Google's public keys, and a session is a random token of which only a hash is stored. */
import { DurableObject } from 'cloudflare:workers'
import { plausible } from './periksa.js'
import { enter, Lounge } from './lounge.js'
export { Lounge }
import { sponsor, Sponsor } from './sponsor.js'
export { Sponsor }
import { codeOf, hub, whens, Whens } from './whens.js'
export { Whens }

const DAY = 86400, SESSION = 180 * DAY, MAX = 900_000, enc = new TextEncoder()
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)))
const hash = async s => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)))
const json = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } })
const cookies = r => Object.fromEntries((r.headers.get('cookie') ?? '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)] }))
const cookie = (name, value, age, same) => `${name}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=${same}`
const home = (why, extra = [], to = '/') => { const h = new Headers({ location: to + '?masuk=' + why, 'cache-control': 'no-store' }); for (const c of extra) h.append('set-cookie', c); return new Response(null, { status: 303, headers: h }) }

/** One player: profile, signed-in devices, and three save slots. */
export class Player extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS profile (id INTEGER PRIMARY KEY, name TEXT, email TEXT); CREATE TABLE IF NOT EXISTS session (hash TEXT PRIMARY KEY, until INTEGER); CREATE TABLE IF NOT EXISTS save (slot INTEGER PRIMARY KEY, at INTEGER, body TEXT); CREATE TABLE IF NOT EXISTS lain (k TEXT PRIMARY KEY, v TEXT)')
  }
  rows(q, ...a) { return this.ctx.storage.sql.exec(q, ...a).toArray() }
  signIn(name, email, h) { const now = Date.now(); this.rows('INSERT OR REPLACE INTO profile VALUES (1, ?, ?)', name, email); this.rows('DELETE FROM session WHERE until < ?', now); this.rows('INSERT INTO session VALUES (?, ?)', h, now + SESSION * 1000) }
  who(h) { return this.rows('SELECT until FROM session WHERE hash = ? AND until > ?', h, Date.now()).length ? this.rows('SELECT name, email FROM profile WHERE id = 1')[0] ?? null : null }
  signOut(h) { this.rows('DELETE FROM session WHERE hash = ?', h) }
  saves() { return this.rows('SELECT slot, at, body FROM save').map(r => ({ slot: r.slot, savedAt: r.at, state: r.body ? JSON.parse(r.body) : null })) }
  /** Writes only on top of the version the device last saw, so two devices can never silently erase each other. An empty body marks a deleted slot. */
  put(slot, at, base, body) { const now = Date.now(); this.hits = (this.hits ?? []).filter(t => t > now - 60e3); if (this.hits.length >= 60) return { slow: true }; this.hits.push(now); const had = this.rows('SELECT at, body FROM save WHERE slot = ?', slot)[0]; if (had && had.at !== base) return { ok: false, savedAt: had.at, state: had.body ? JSON.parse(had.body) : null }; this.rows('INSERT OR REPLACE INTO save VALUES (?, ?, ?)', slot, at, body); return { ok: true, savedAt: at } }
  /** The key this player uses in Whensapp, so friends follow to every signed-in device. */
  key(v) { if (v) this.rows("INSERT OR REPLACE INTO lain VALUES ('kunci', ?)", v); return this.rows("SELECT v FROM lain WHERE k = 'kunci'")[0]?.v ?? null }
  async erase() { await this.ctx.storage.deleteAll() }
}

const WITA = 8 * 3600e3, today = (t = Date.now()) => Math.floor((t + WITA) / 864e5)
/** Anonymous play statistics for the owner's dashboard. A player here is a random number made up on their own device: no name, email or address is ever stored. */
export class Stats extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.fresh = []; ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS player (id TEXT PRIMARY KEY, first INTEGER, last INTEGER, at INTEGER, secs INTEGER, sessions INTEGER, land TEXT, region TEXT, dev TEXT, app INTEGER, level INTEGER, gday INTEGER, kos TEXT, base TEXT);
      CREATE TABLE IF NOT EXISTS active (day INTEGER, id TEXT, secs INTEGER, sessions INTEGER, PRIMARY KEY (day, id)); CREATE TABLE IF NOT EXISTS hour (day INTEGER, hour INTEGER, id TEXT, PRIMARY KEY (day, hour, id)); CREATE TABLE IF NOT EXISTS step (id TEXT, name TEXT, day INTEGER, PRIMARY KEY (id, name));
      CREATE TABLE IF NOT EXISTS used (day INTEGER, name TEXT, id TEXT, n INTEGER, PRIMARY KEY (day, name, id)); CREATE TABLE IF NOT EXISTS fault (msg TEXT PRIMARY KEY, n INTEGER, at INTEGER, dev TEXT, build TEXT); CREATE TABLE IF NOT EXISTS session (hash TEXT PRIMARY KEY, until INTEGER);
      CREATE TABLE IF NOT EXISTS lapor (id INTEGER PRIMARY KEY, at INTEGER, who TEXT, by TEXT, name TEXT, body TEXT); CREATE TABLE IF NOT EXISTS blokir (who TEXT PRIMARY KEY, until INTEGER)`)
  }
  rows(q, ...a) { return this.ctx.storage.sql.exec(q, ...a).toArray() }
  hit(d, geo) {
    const now = Date.now(), day = today(now), had = this.rows('SELECT at FROM player WHERE id = ?', d.id)[0]
    if (!had) { this.fresh = this.fresh.filter(t => t > now - 60e3); if (this.fresh.length >= 200) return; this.fresh.push(now); this.rows('INSERT INTO player VALUES (?, ?, ?, ?, 0, 0, ?, ?, ?, 0, 1, 1, NULL, NULL)', d.id, day, day, now, geo.land, geo.region, d.dev) }
    // playing time can never run faster than the clock
    const secs = had ? Math.min(d.secs, Math.max(0, Math.round((now - had.at) / 1000) + 5), 180) : Math.min(d.secs, 90), s = d.start ? 1 : 0
    this.rows('UPDATE player SET last = ?, at = ?, secs = secs + ?, sessions = sessions + ?, dev = ?, app = MAX(app, ?), level = MAX(level, ?), gday = MAX(gday, ?), kos = COALESCE(?, kos), base = COALESCE(?, base) WHERE id = ?', day, now, secs, s, d.dev, d.app, d.level, d.gday, d.kos, d.base, d.id)
    this.rows('INSERT INTO active VALUES (?, ?, ?, ?) ON CONFLICT (day, id) DO UPDATE SET secs = secs + excluded.secs, sessions = sessions + excluded.sessions', day, d.id, secs, s); this.rows('INSERT OR IGNORE INTO hour VALUES (?, ?, ?)', day, Math.floor(((now + WITA) % 864e5) / 36e5), d.id)
    for (const n of d.steps) this.rows('INSERT OR IGNORE INTO step VALUES (?, ?, ?)', d.id, n, day); for (const [n, k] of d.uses) this.rows('INSERT INTO used VALUES (?, ?, ?, ?) ON CONFLICT (day, name, id) DO UPDATE SET n = n + excluded.n', day, n, d.id, k)
    for (const m of d.faults) if (this.rows('SELECT COUNT(*) c FROM fault')[0].c < 200 || this.rows('SELECT 1 FROM fault WHERE msg = ?', m).length) this.rows('INSERT INTO fault VALUES (?, 1, ?, ?, ?) ON CONFLICT (msg) DO UPDATE SET n = n + 1, at = excluded.at, dev = excluded.dev, build = excluded.build', m, now, d.dev, d.build)
  }
  /** A complaint from the shared room. Three different people within a day close the door for a day. Old complaints are cleared after 30 days. */
  complain({ who, by, name, lines }) { const now = Date.now(); this.rows('DELETE FROM lapor WHERE at < ?', now - 30 * 864e5); if (this.rows('SELECT 1 FROM lapor WHERE who = ? AND by = ? AND at > ?', who, by, now - 864e5).length) return this.barred(who); this.rows('INSERT INTO lapor (at, who, by, name, body) VALUES (?, ?, ?, ?, ?)', now, who, by, name, JSON.stringify(lines)); if (this.rows('SELECT COUNT(DISTINCT by) n FROM lapor WHERE who = ? AND at > ?', who, now - 864e5)[0].n >= 3) this.block(who, 1); return this.barred(who) }
  barred(who) { return this.rows('SELECT 1 FROM blokir WHERE who = ? AND until > ?', who, Date.now()).length > 0 }
  block(who, days) { if (days) this.rows('INSERT INTO blokir VALUES (?, ?) ON CONFLICT (who) DO UPDATE SET until = MAX(until, excluded.until)', who, Date.now() + days * 864e5); else this.rows('DELETE FROM blokir WHERE who = ?', who) }
  complaints() { const m = new Map(); for (const r of this.rows('SELECT l.at, l.who, l.name, l.body, l.by, b.until FROM lapor l LEFT JOIN blokir b ON b.who = l.who ORDER BY l.at DESC LIMIT 200')) { const o = m.get(r.who) ?? m.set(r.who, { who: r.who, name: r.name, at: r.at, n: 0, until: r.until > Date.now() ? r.until : 0, lines: [] }).get(r.who); o.n++; for (const s of JSON.parse(r.body)) if (!o.lines.includes(s) && o.lines.length < 8) o.lines.push(s) } return [...m.values()].slice(0, 30) }
  clear(who) { this.rows('DELETE FROM lapor WHERE who = ?', who) }
  forget(id) { for (const t of ['player', 'active', 'hour', 'step', 'used']) this.rows(`DELETE FROM ${t} WHERE id = ?`, id) }
  open(h) { this.rows('DELETE FROM session WHERE until < ?', Date.now()); this.rows('INSERT INTO session VALUES (?, ?)', h, Date.now() + SESSION * 1000) }
  close(h) { this.rows('DELETE FROM session WHERE hash = ?', h) }
  allowed(h) { return this.rows('SELECT 1 FROM session WHERE hash = ? AND until > ?', h, Date.now()).length > 0 }
  /** The dashboard reads whole tables, so one answer serves everybody who asks within five minutes. */
  report(span) { const now = Date.now(), k = String(span); this.kept ??= {}; if (this.kept[k] && now - this.kept[k].now < 295e3) return this.kept[k]; return (this.kept[k] = this.hitung(span)) }
  hitung(span) {
    const now = Date.now(), t = today(now), start = this.rows('SELECT MIN(first) d FROM player')[0].d ?? t, from = span ? t - span + 1 : start, one = (q, ...a) => Object.values(this.rows(q, ...a)[0])[0] ?? 0, group = (c, extra = '') => this.rows(`SELECT ${c} k, COUNT(*) n FROM player WHERE last >= ? ${extra} GROUP BY k ORDER BY n DESC LIMIT 12`, from)
    const daily = this.rows('SELECT a.day, COUNT(*) players, SUM(CASE WHEN p.first = a.day THEN 1 ELSE 0 END) fresh, SUM(a.secs) secs, SUM(a.sessions) sessions FROM active a JOIN player p ON p.id = a.id WHERE a.day >= ? GROUP BY a.day ORDER BY a.day', from)
    const keep = n => { const able = one('SELECT COUNT(*) FROM player WHERE first BETWEEN ? AND ?', from, t - n); return { n, able, back: able ? one('SELECT COUNT(*) FROM player p WHERE first BETWEEN ? AND ? AND EXISTS (SELECT 1 FROM active a WHERE a.id = p.id AND a.day = p.first + ?)', from, t - n, n) : 0 } }
    return { now, today: t, from, start, total: one('SELECT COUNT(*) FROM player'), online: one('SELECT COUNT(*) FROM player WHERE at > ?', now - 270e3), players: one('SELECT COUNT(DISTINCT id) FROM active WHERE day >= ?', from), before: span && start < from ? one('SELECT COUNT(DISTINCT id) FROM active WHERE day BETWEEN ? AND ?', from - span, from - 1) : null,
      app: one('SELECT COUNT(*) FROM player WHERE last >= ? AND app = 1', from), daily, hours: this.rows('SELECT (day + 3) % 7 wd, hour, COUNT(*) n FROM hour WHERE day >= ? GROUP BY wd, hour', from), cohort: one('SELECT COUNT(*) FROM player WHERE first >= ?', from),
      steps: this.rows('SELECT s.name, COUNT(*) n FROM step s JOIN player p ON p.id = s.id WHERE p.first >= ? GROUP BY s.name', from), keep: [1, 3, 7].map(keep), used: this.rows('SELECT name, COUNT(DISTINCT id) players, SUM(n) n FROM used WHERE day >= ? GROUP BY name ORDER BY players DESC, n DESC LIMIT 60', from),
      land: group('land'), region: group('region', "AND region <> ''"), dev: group('dev'), kos: group('kos', 'AND kos IS NOT NULL'), base: group('base', 'AND base IS NOT NULL'), level: this.rows('SELECT level k, COUNT(*) n FROM player WHERE last >= ? GROUP BY level ORDER BY level', from), faults: this.rows('SELECT msg, n, at, dev, build FROM fault WHERE at > ? ORDER BY at DESC LIMIT 12', now - 14 * 864e5) }
  }
}
const word = (v, n = 32) => (typeof v === 'string' && v.length <= n && /^[a-z0-9_:]+$/.test(v) ? v : null), whole = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0)
/** Keeps only the fields the game is known to send, in the shapes it sends them. */
function clean(d) {
  if (!d || typeof d !== 'object' || !/^[a-f0-9]{24}$/.test(d.id)) return null; const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : [])
  return { id: d.id, secs: whole(d.secs, 180), start: d.start === true, dev: ['iPhone', 'iPad', 'Android', 'Komputer'].includes(d.dev) ? d.dev : 'Lainnya', app: d.app === true ? 1 : 0, level: Math.max(1, whole(d.level, 100)), gday: Math.max(1, whole(d.gday, 9999)), kos: word(d.kos), base: ['masc', 'femme'].includes(d.base) ? d.base : null, build: word(d.build, 20) ?? '',
    steps: list(d.steps, 20).map(x => word(x)).filter(Boolean), uses: Object.entries(d.uses && typeof d.uses === 'object' ? d.uses : {}).slice(0, 40).filter(([k]) => word(k)).map(([k, n]) => [k, Math.max(1, whole(n, 200))]), faults: list(d.faults, 3).filter(x => typeof x === 'string').map(x => x.slice(0, 160)) }
}
async function statistics(r, env, u, path) {
  const box = env.STATS.get(env.STATS.idFromName('all')), own = r.headers.get('origin') === u.origin
  if (path === '/api/t') { if (!own || !['POST', 'DELETE'].includes(r.method)) return json({}, 403); const text = await r.text(); if (text.length > 6000) return json({}, 413); let d; try { d = clean(JSON.parse(text)) } catch { d = null } if (!d) return json({}, 400); if (r.method === 'DELETE') await box.forget(d.id); else await box.hit(d, { land: String(r.cf?.country ?? '').slice(0, 2), region: String(r.cf?.region ?? '').slice(0, 40) }); return new Response(null, { status: 204 }) }
  const key = /^[\w-]{43}$/.exec(cookies(r).sl_stats ?? '')?.[0], h = key ? await hash(key) : null
  if (path === '/api/stats/login' && r.method === 'POST') { if (!own) return json({}, 403); const code = String((await r.json().catch(() => ({}))).code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!env.STATS_HASH || await hash(code) !== env.STATS_HASH) return json({ error: 'salah' }, 401); const t = random(); await box.open(await hash(t)); return json({ ok: true }, 200, { 'set-cookie': cookie('sl_stats', t, SESSION, 'Strict') }) }
  if (!h || !(await box.allowed(h))) return json({ error: 'masuk dulu' }, 401)
  if (path === '/api/stats/logout' && r.method === 'POST') { await box.close(h); return json({ ok: true }, 200, { 'set-cookie': cookie('sl_stats', '', 0, 'Strict') }) }
  if (path === '/api/stats/lapor' && r.method === 'GET') return json({ list: await box.complaints() })
  if (path === '/api/stats/lapor' && r.method === 'POST') { if (!own) return json({}, 403); const d = await r.json().catch(() => ({})); if (!/^[\w-]{43}$/.test(d.who)) return json({}, 400); if (d.do === 'hapus') await box.clear(d.who); else await box.block(d.who, { sehari: 1, selamanya: 3650, buka: 0 }[d.do] ?? 1); return json({ list: await box.complaints() }) }
  if (path === '/api/stats' && r.method === 'GET') { const n = +(u.searchParams.get('hari') ?? 30); return json(await box.report([7, 30, 90].includes(n) ? n : 0)) }
  return json({ error: 'tidak ada' }, 404)
}

let keys = null, keysUntil = 0
async function googleKeys(env, fresh) { if (!keys || fresh || Date.now() > keysUntil) { const r = await fetch(env.GOOGLE_KEYS ?? 'https://www.googleapis.com/oauth2/v3/certs'); if (!r.ok) throw new Error('keys'); keys = (await r.json()).keys; keysUntil = Date.now() + 3600e3 } return keys }
/** Returns who signed in, or null when anything about the token is off. */
async function verify(token, nonce, env) {
  try {
    const [h, p, s] = token.split('.'), head = JSON.parse(new TextDecoder().decode(un64(h))), body = JSON.parse(new TextDecoder().decode(un64(p))); if (head.alg !== 'RS256') return null
    const jwk = (await googleKeys(env)).find(k => k.kid === head.kid) ?? (await googleKeys(env, true)).find(k => k.kid === head.kid); if (!jwk) return null
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, un64(s), enc.encode(`${h}.${p}`)))) return null
    const now = Date.now() / 1000; return ['https://accounts.google.com', 'accounts.google.com'].includes(body.iss) && body.aud === env.GOOGLE_CLIENT_ID && body.exp > now - 60 && body.iat < now + 300 && nonce && body.nonce === nonce && /^\d{1,64}$/.test(body.sub) ? body : null
  } catch { return null }
}
const player = (env, sub) => env.PLAYER.get(env.PLAYER.idFromName('g:' + sub))
async function session(r, env) { const m = /^(\d{1,64})\.([\w-]{43})$/.exec(cookies(r).sl_session ?? ''); if (!m) return null; const p = player(env, m[1]), h = await hash(m[2]), me = await p.who(h); return me ? { p, h, me, sub: m[1] } : null }

export default {
  async fetch(r, env) {
    const u = new URL(r.url), path = u.pathname, on = !!env.GOOGLE_CLIENT_ID; if (!path.startsWith('/api/')) return env.ASSETS.fetch(r)
    try {
      if (path === '/api/t' || path.startsWith('/api/stats')) return await statistics(r, env, u, path)
      if (path === '/api/bersama') return await enter(r, env, u, hash)
      if (path === '/api/whensapp') return await whens(r, env, u, hash)
      if (path === '/api/me' && r.method === 'GET') { if (!on) return json({ enabled: false }); const s = await session(r, env); return json({ enabled: true, me: s?.me ?? null }) }
      if (path === '/api/sponsor' || path.startsWith('/api/sponsor/')) return await sponsor(r, env, u, path, on ? (await session(r, env))?.me ?? null : null, hash)
      if (!on) return json({ error: 'off' }, 404)
      if (path === '/api/auth/google' && r.method === 'GET') {
        const state = random(), nonce = random(), q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: u.origin + '/api/auth/callback', response_type: 'id_token', response_mode: 'form_post', scope: 'openid email profile', state, nonce, prompt: 'select_account' })
        return new Response(null, { status: 302, headers: { location: (env.GOOGLE_AUTH ?? 'https://accounts.google.com/o/oauth2/v2/auth') + '?' + q, 'cache-control': 'no-store', 'set-cookie': cookie('sl_login', state + '.' + nonce + (u.searchParams.get('ke') === 'sponsor' ? '.s' : ''), 600, 'None') } })
      }
      if (path === '/api/auth/callback' && r.method === 'POST') {
        const f = await r.formData(), [state, nonce, ke] = (cookies(r).sl_login ?? '').split('.'), to = ke === 's' ? '/sponsor/' : '/', done = cookie('sl_login', '', 0, 'None'); if (f.get('error')) return home('batal', [done], to); if (!state || f.get('state') !== state) return home('gagal', [done], to)
        const who = await verify(String(f.get('id_token') ?? ''), nonce, env); if (!who) return home('gagal', [done], to)
        const token = random(); await player(env, who.sub).signIn(String(who.given_name ?? who.name ?? 'Pemain').slice(0, 60), who.email_verified === true ? String(who.email ?? '').slice(0, 200) : '', await hash(token)); return home('ok', [done, cookie('sl_session', `${who.sub}.${token}`, SESSION, 'Lax')], to)
      }
      if (path === '/api/auth/callback') return home('gagal')
      const s = await session(r, env); if (!s) return json({ error: 'masuk dulu' }, 401)
      // changes are only accepted from the game itself
      if (r.method !== 'GET' && (r.headers.get('origin') !== u.origin || r.headers.get('x-sosmed') !== '1')) return json({ error: 'ditolak' }, 403)
      if (path === '/api/saves' && r.method === 'GET') return json({ saves: await s.p.saves() })
      const slot = /^\/api\/saves\/([123])$/.exec(path)?.[1]
      if (slot && r.method === 'PUT') {
        const text = await r.text(); if (text.length > MAX) return json({ error: 'terlalu besar' }, 413); let d; try { d = JSON.parse(text) } catch { return json({ error: 'rusak' }, 400) }
        if (!Number.isSafeInteger(d.savedAt) || d.savedAt <= 0 || !Number.isSafeInteger(d.base) || !(d.state === null || (typeof d.state === 'object' && !Array.isArray(d.state) && Number.isInteger(d.state.version)))) return json({ error: 'rusak' }, 400)
        if (d.state && !plausible(d.state)) return json({ error: 'janggal' }, 422)
        const out = await s.p.put(+slot, d.savedAt, d.base, d.state ? JSON.stringify(d.state) : null); if (out.slow) return json({ error: 'pelan' }, 429); return json(out, out.ok ? 200 : 409)
      }
      if (path === '/api/kunci' && r.method === 'PUT') {
        let k = await s.p.key(); if (!k) { const d = await r.json().catch(() => ({})), own = await hash('akun:' + s.sub); k = /^[a-f0-9]{24}$/.test(d.d) && (await hub(env).claim(await hash('ruang:' + d.d), own)) ? d.d : [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); await hub(env).claim(await hash('ruang:' + k), own); await s.p.key(k) } return json({ d: k })
      }
      if (path === '/api/logout' && r.method === 'POST') { await s.p.signOut(s.h); return json({ ok: true }, 200, { 'set-cookie': cookie('sl_session', '', 0, 'Lax') }) }
      if (path === '/api/account' && r.method === 'DELETE') { const k = await s.p.key(); if (k) { const w = await hash('ruang:' + k); await hub(env).wipe(w, await codeOf(w)) } await s.p.erase(); return json({ ok: true }, 200, { 'set-cookie': cookie('sl_session', '', 0, 'Lax') }) }
      return json({ error: 'tidak ada' }, 404)
    } catch (e) { console.error(e); return json({ error: 'server' }, 500) }
  }
}
