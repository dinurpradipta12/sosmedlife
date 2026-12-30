/** Server side of Sosmed Life!: Google sign-in and cloud saves. Everything else is served as static files.
 *  There are no secrets here. Google's answer is checked against Google's public keys, and a session is a random token of which only a hash is stored. */
import { DurableObject } from 'cloudflare:workers'

const DAY = 86400, SESSION = 180 * DAY, MAX = 900_000, enc = new TextEncoder()
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)))
const hash = async s => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)))
const json = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } })
const cookies = r => Object.fromEntries((r.headers.get('cookie') ?? '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)] }))
const cookie = (name, value, age, same) => `${name}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=${same}`
const home = (why, extra = []) => { const h = new Headers({ location: '/?masuk=' + why, 'cache-control': 'no-store' }); for (const c of extra) h.append('set-cookie', c); return new Response(null, { status: 303, headers: h }) }

/** One player: profile, signed-in devices, and three save slots. */
export class Player extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS profile (id INTEGER PRIMARY KEY, name TEXT, email TEXT); CREATE TABLE IF NOT EXISTS session (hash TEXT PRIMARY KEY, until INTEGER); CREATE TABLE IF NOT EXISTS save (slot INTEGER PRIMARY KEY, at INTEGER, body TEXT)')
  }
  rows(q, ...a) { return this.ctx.storage.sql.exec(q, ...a).toArray() }
  signIn(name, email, h) { const now = Date.now(); this.rows('INSERT OR REPLACE INTO profile VALUES (1, ?, ?)', name, email); this.rows('DELETE FROM session WHERE until < ?', now); this.rows('INSERT INTO session VALUES (?, ?)', h, now + SESSION * 1000) }
  who(h) { return this.rows('SELECT until FROM session WHERE hash = ? AND until > ?', h, Date.now()).length ? this.rows('SELECT name, email FROM profile WHERE id = 1')[0] ?? null : null }
  signOut(h) { this.rows('DELETE FROM session WHERE hash = ?', h) }
  saves() { return this.rows('SELECT slot, at, body FROM save').map(r => ({ slot: r.slot, savedAt: r.at, state: r.body ? JSON.parse(r.body) : null })) }
  /** Writes only on top of the version the device last saw, so two devices can never silently erase each other. An empty body marks a deleted slot. */
  put(slot, at, base, body) { const had = this.rows('SELECT at, body FROM save WHERE slot = ?', slot)[0]; if (had && had.at !== base) return { ok: false, savedAt: had.at, state: had.body ? JSON.parse(had.body) : null }; this.rows('INSERT OR REPLACE INTO save VALUES (?, ?, ?)', slot, at, body); return { ok: true, savedAt: at } }
  async erase() { await this.ctx.storage.deleteAll() }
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
async function session(r, env) { const m = /^(\d{1,64})\.([\w-]{43})$/.exec(cookies(r).sl_session ?? ''); if (!m) return null; const p = player(env, m[1]), h = await hash(m[2]), me = await p.who(h); return me ? { p, h, me } : null }

export default {
  async fetch(r, env) {
    const u = new URL(r.url), path = u.pathname, on = !!env.GOOGLE_CLIENT_ID; if (!path.startsWith('/api/')) return env.ASSETS.fetch(r)
    try {
      if (path === '/api/me' && r.method === 'GET') { if (!on) return json({ enabled: false }); const s = await session(r, env); return json({ enabled: true, me: s?.me ?? null }) }
      if (!on) return json({ error: 'off' }, 404)
      if (path === '/api/auth/google' && r.method === 'GET') {
        const state = random(), nonce = random(), q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: u.origin + '/api/auth/callback', response_type: 'id_token', response_mode: 'form_post', scope: 'openid email profile', state, nonce, prompt: 'select_account' })
        return new Response(null, { status: 302, headers: { location: (env.GOOGLE_AUTH ?? 'https://accounts.google.com/o/oauth2/v2/auth') + '?' + q, 'cache-control': 'no-store', 'set-cookie': cookie('sl_login', state + '.' + nonce, 600, 'None') } })
      }
      if (path === '/api/auth/callback' && r.method === 'POST') {
        const f = await r.formData(), [state, nonce] = (cookies(r).sl_login ?? '').split('.'), done = cookie('sl_login', '', 0, 'None'); if (f.get('error')) return home('batal', [done]); if (!state || f.get('state') !== state) return home('gagal', [done])
        const who = await verify(String(f.get('id_token') ?? ''), nonce, env); if (!who) return home('gagal', [done])
        const token = random(); await player(env, who.sub).signIn(String(who.given_name ?? who.name ?? 'Pemain').slice(0, 60), String(who.email ?? '').slice(0, 200), await hash(token)); return home('ok', [done, cookie('sl_session', `${who.sub}.${token}`, SESSION, 'Lax')])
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
        const out = await s.p.put(+slot, d.savedAt, d.base, d.state ? JSON.stringify(d.state) : null); return json(out, out.ok ? 200 : 409)
      }
      if (path === '/api/logout' && r.method === 'POST') { await s.p.signOut(s.h); return json({ ok: true }, 200, { 'set-cookie': cookie('sl_session', '', 0, 'Lax') }) }
      if (path === '/api/account' && r.method === 'DELETE') { await s.p.erase(); return json({ ok: true }, 200, { 'set-cookie': cookie('sl_session', '', 0, 'Lax') }) }
      return json({ error: 'tidak ada' }, 404)
    } catch (e) { console.error(e); return json({ error: 'server' }, 500) }
  }
}
