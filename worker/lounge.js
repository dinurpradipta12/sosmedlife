/** One shared place, the living room or a corner of town: who is there, where they walk, what they say. Nothing is written down. A reported player's last few lines go to the owner's page. */
import { DurableObject } from 'cloudflare:workers'
import { digits, refuse, tidy } from './filter.js'
import { codeOf, hub } from './whens.js'
import { HALVES } from './tempat.js'
export const SEATS = 12
const num = (v, m) => (Number.isFinite(v) ? Math.round(Math.max(-m, Math.min(m, v)) * 100) / 100 : 0), MOVES = new Set(['idle', 'walk', 'run', 'seatedIdle', 'phone', 'selonjor', 'rebah', 'sender']), EMOTES = new Set(['wave', 'cheer', 'happy', 'thumbsUp', 'listen'])
export function dress(l) { if (!l || typeof l !== 'object' || Array.isArray(l)) return null; const o = {}; for (const [k, v] of Object.entries(l).slice(0, 48)) { if (!/^[a-zA-Z]{1,14}$/.test(k)) continue; if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) o[k] = v; else if (typeof v === 'string' && /^[#\w-]{0,20}$/.test(v)) o[k] = v; else if (Array.isArray(v)) o[k] = v.filter(x => typeof x === 'string' && /^[\w-]{1,20}$/.test(x)).slice(0, 6) } return JSON.stringify(o).length < 1500 ? o : null }
export class Lounge extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')) }
  all() { return this.ctx.getWebSockets().filter(w => w.readyState === 1) }
  async fetch(r) {
    const live = this.all(), now = Date.now(); for (const w of live) { const a = w.deserializeAttachment(), seen = Math.max(a?.seen ?? 0, this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() ?? 0); if (now - seen > 90e3) try { w.close(4000, 'diam') } catch { /* already gone */ } }
    const place = r.headers.get('x-place'); if (this.all().length >= (place === 'bersama' ? SEATS : 8)) return new Response('penuh', { status: 409 }); const [a, b] = Object.values(new WebSocketPair()); b.serializeAttachment({ who: r.headers.get('x-who'), code: r.headers.get('x-code'), place, n0: +r.headers.get('x-n'), seen: now }); this.ctx.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a })
  }
  tell(m, not) { const s = JSON.stringify(m); for (const w of this.all()) if (w !== not && w.deserializeAttachment()?.p) try { w.send(s) } catch { /* leaving */ } }
  async webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment(); if (typeof raw !== 'string' || raw.length > 2400 || !a) return; let d; try { d = JSON.parse(raw) } catch { return } if (!d || typeof d !== 'object') return; const now = Date.now(), say = m => ws.send(JSON.stringify(m)), HALF = HALVES[a.place] ?? HALVES.bersama
    // a well-behaved game sends about five messages a second at most
    a.n = now - (a.from ?? 0) > 5000 ? 1 : (a.n ?? 0) + 1; if (a.n === 1) a.from = now; if (a.n > 60) { if (ws.readyState === 1) ws.close(4008, 'terlalu cepat'); return } a.seen = now
    if (d.t === 'hi' && !a.p) {
      const look = dress(d.look); if (!look) return ws.close(4002, 'data'); let name = tidy(d.name, 18).replace(/[^\p{L}\p{N} ._-]/gu, ''); if (!name || refuse(name)) name = 'Penghuni'
      a.p = { id: crypto.randomUUID().slice(0, 8), code: a.code, name, x: num(d.x, HALF[0]), z: num(d.z, HALF[1]), r: num(d.r, 7), a: 'idle' }; const live = this.all(), others = live.filter(w => w !== ws).map(w => w.deserializeAttachment()).filter(o => o?.p).map(o => ({ ...o.p, look: o.look })); a.look = look; ws.serializeAttachment(a); say({ t: 'all', me: a.p.id, n: a.n0, list: others }); this.tell({ t: 'in', p: { ...a.p, look } }, ws); return
    }
    if (!a.p) return
    if (d.t === 'm') {
      // one person per seat: whoever sat down first keeps it
      if (d.a === 'seatedIdle' && a.p.a !== 'seatedIdle' && this.all().some(w => { const o = w !== ws && w.deserializeAttachment()?.p; return o && o.a === 'seatedIdle' && Math.hypot(o.x - d.x, o.z - d.z) < 0.4 })) { say({ t: 'kursi' }); ws.serializeAttachment(a); return }
      a.p = { ...a.p, x: num(d.x, HALF[0]), z: num(d.z, HALF[1]), r: num(d.r, 7), a: MOVES.has(d.a) ? d.a : 'idle' }; const { id, x, z, r, a: k } = a.p; this.tell({ t: 'm', id, x, z, r, a: k }, ws) }
    else if (d.t === 'e' && EMOTES.has(d.e)) { if (now - (a.e ?? 0) > 900) { a.e = now; this.tell({ t: 'e', id: a.p.id, e: d.e }, ws) } }
    else if (d.t === 'c') {
      const s = tidy(d.s, 80), last = a.said ?? [], recent = last.filter(l => now - l.at < 8000); if (!s) return; let why = recent.length >= 4 || now - (last.at(-1)?.at ?? 0) < 700 ? 'cepat' : last.at(-1)?.s === s && now - last.at(-1).at < 20000 ? 'ulang' : refuse(s)
      // a phone number split over several messages is still a phone number
      if (!why && digits(s) && digits(s) + last.filter(l => now - l.at < 60000).reduce((n, l) => n + digits(l.s), 0) >= 9) why = 'pribadi'
      if (why) { say({ t: 'no', why }); ws.serializeAttachment(a); return } a.said = [...last, { s, at: now }].slice(-5); say({ t: 'c', id: a.p.id, s }); this.tell({ t: 'c', id: a.p.id, s }, ws)
    } else if (d.t === 'r' && typeof d.id === 'string') {
      const w = this.all().find(x => x.deserializeAttachment()?.p?.id === d.id), o = w?.deserializeAttachment(); if (o && w !== ws && now - (a.rep ?? 0) > 5000) { a.rep = now; const out = await this.env.STATS.get(this.env.STATS.idFromName('all')).complain({ who: o.who, by: a.who, name: o.p.name, lines: (o.said ?? []).map(l => l.s) }).catch(() => false); if (out) w.close(4003, 'blokir') } say({ t: 'ok', id: d.id })
    }
    ws.serializeAttachment(a)
  }
  /** The owner closed the gate, or is no longer friends with this one. Without a code everyone but the owner goes. */
  usir(tuan, code) { for (const w of this.all()) { const c = w.deserializeAttachment()?.code; if (c !== tuan && (!code || c === code)) try { w.close(4004, 'tutup') } catch { /* already gone */ } } }
  bye(ws) { const a = ws.deserializeAttachment(); if (a?.p) this.tell({ t: 'out', id: a.p.id }, ws) }
  webSocketClose(ws, code) { this.bye(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code) } catch { /* done */ } }
  webSocketError(ws) { this.bye(ws) }
}
/** Finds the first room with a free seat, so the first room fills up before a second one opens. */
export async function enter(r, env, u, hash) {
  if (r.headers.get('upgrade') !== 'websocket') return new Response(null, { status: 426 }); if (r.headers.get('origin') !== u.origin) return new Response(null, { status: 403 }); const id = u.searchParams.get('d') ?? ''; if (!/^[a-f0-9]{24}$/.test(id)) return new Response(null, { status: 400 })
  const who = await hash('ruang:' + id); /* a storage outage must not close every room; reported players are checked again as soon as it is back */ if (await env.STATS.get(env.STATS.idFromName('all')).barred(who).catch(() => false)) return new Response(null, { status: 403 })
  const t = u.searchParams.get('t') ?? 'bersama'; if (!(t in HALVES)) return new Response(null, { status: 400 })
  // somebody's own plot: one room per owner, and the owner's list of friends decides who gets in
  if (t === 'lahan') { const tuan = u.searchParams.get('c') ?? '', me = await codeOf(who); if (!/^[A-Z2-9]{8}$/.test(tuan) || (tuan !== me && !(await hub(env).boleh(me, tuan)))) return new Response(null, { status: 403 }); const h = new Headers(r.headers); h.set('x-who', who); h.set('x-code', me); h.set('x-place', t); h.set('x-n', '0'); return env.LOUNGE.get(env.LOUNGE.idFromName('lahan-' + tuan)).fetch(new Request(r.url, { headers: h })) }
  const first = +(u.searchParams.get('n') ?? 0), code = await codeOf(who)
  for (const n of [...(Number.isInteger(first) && first > 0 && first <= 20 ? [first] : []), ...Array.from({ length: 20 }, (_, i) => i + 1)]) { const h = new Headers(r.headers); h.set('x-who', who); h.set('x-code', code); h.set('x-place', t); h.set('x-n', String(n)); const x = await env.LOUNGE.get(env.LOUNGE.idFromName((t === 'bersama' ? 'ruang' : t) + '-' + n)).fetch(new Request(r.url, { headers: h })); if (x.status !== 409) return x } return new Response(null, { status: 409 })
}
