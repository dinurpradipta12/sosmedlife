// Menyusun naskah di cerita/*.txt menjadi src/content/cerita.json. Jalankan: npm run cerita
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..'), rows = { utama: [], tenang: [], sehat: [], keluarga: [], warga: [] }, npcs = JSON.parse(fs.readFileSync(root + '/src/content/npcs.json')).map(n => n.id)
const NEED = { mood: 'mood', social: 'social', energi: 'energy', hunger: 'hunger' }, die = (f, n, m) => { throw new Error(`${f}:${n} ${m}`) }
const cond = s => { const l = s.split(',').map(x => x.trim()).filter(Boolean).map(x => x.startsWith('rel:') ? { type: 'rel', npc: x.split(':')[1], gte: +x.split(':')[2] } : x.startsWith('!') ? { type: 'notFlag', flag: x.slice(1) } : { type: 'flag', flag: x }); return l.length === 1 ? l[0] : { type: 'all', of: l } }
function fx(s, where) {
  const out = {}, list = []
  for (const t of s.trim().split(/\s+/).filter(Boolean)) {
    const m = t.match(/^([a-z_]+)([+-]\d+)$/), p = t.split(':')
    if (t[0] === '@') list.push({ type: 'flag', flag: t.slice(1) }); else if (p[0] === 'ingat') out.ingat = p[1].replaceAll('_', ' '); else if (p[0] === 'perlu') out.require = cond(p[1])
    else if (p[0] === 'kena') list.push({ type: 'sehat', do: 'kena', id: p[1] }); else if (t === 'pingsan') list.push({ type: 'sehat', do: 'pingsan' }); else if (p[0] === 'hapus') list.push({ type: 'hapus', flag: p[1] }); else if (p[0] === 'game') list.push({ type: 'game', id: p[1], ok: p[2], no: p[3] }); else if (p[0] === 'uang') list.push({ type: 'money', add: +p[1], label: p[2].replaceAll('_', ' ') }); else if (p[0] === 'skill') list.push({ type: 'skill', skill: p[1], add: +p[2] })
    else if (!m) die(...where, 'efek tidak dikenal: ' + t)
    else { const [, k, v] = m, add = +v; if (NEED[k]) list.push({ type: 'need', need: NEED[k], add }); else if (k === 'xp') list.push({ type: 'xp', add }); else if (k === 'rep') list.push({ type: 'reputation', add }); else if (k === 'waktu') list.push({ type: 'time', add }); else if (k === 'sehat') list.push({ type: 'sehat', do: 'nilai', add }); else if (npcs.includes(k)) list.push({ type: 'rel', npc: k, add }); else die(...where, 'warga tidak dikenal: ' + k) }
  }
  if (out.ingat) list.push({ type: 'ingat', who: out.ingat }); return { ...(list.length ? { effects: list } : {}), ...(out.require ? { require: out.require } : {}) }
}
/** Adegan dengan {p} ditulis sekali dan disusun untuk tiap calon pasangan. */
const PASANGAN = [['kirana', 'Kirana'], ['satria', 'Satria']]
function naskah(f) {
  const t = fs.readFileSync(path.join(root, f), 'utf8'); if (!t.includes('{p}')) return t.split('\n')
  return t.split(/^(?==== )/m).flatMap(b => (/\{p\}/.test(b) ? PASANGAN.map(([p, P]) => b.split('\n').filter(l => !PASANGAN.some(([q]) => q !== p && l.startsWith(`{${q}}`))).map(l => l.replace(`{${p}}`, '')).join('\n').replaceAll('{p}', p).replaceAll('{P}', P)) : [b])).join('').split('\n')
}
const cut = s => { const i = s.indexOf('<<'); return i < 0 ? [s.trim(), ''] : [s.slice(0, i).trim(), s.slice(i + 2, s.lastIndexOf('>>'))] }
for (const key of Object.keys(rows)) {
  const f = `cerita/${key}.txt`; let s = null, last = null, alt = [], at = null, n = 0
  const node = (id, v) => { s.nodes[id] = v; if (!s.start) s.start = id; if (last && !last.options && !last.end && !last.next) last.next = id; last = v }
  for (const raw of naskah(f)) {
    n++; const l = raw.trim(); if (!l || l.startsWith('//')) continue
    if (l.startsWith('===')) { const [id, title, ...o] = l.slice(3).split('|').map(x => x.trim()), v = Object.fromEntries(o.map(x => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)])), [a, b] = (v.jam ?? '0-24').split('-').map(Number); s = { id, title, from: a, to: b, weight: 1, arc: 'cerita', ...(v.bab ? { bab: +v.bab } : {}), ...(v.di ? { di: v.di.split(',') } : {}), ...(v.jika ? { cond: cond(v.jika) } : {}), ...(v.jeda ? { jeda: +v.jeda } : {}), ...(v.saat ? { saat: v.saat } : {}), ...(v.kartu ? { kartu: v.kartu } : {}), ...(v.nada ? { nada: v.nada } : {}), ...(v.npc ? { npc: v.npc } : {}), start: '', nodes: {} }; rows[key].push(s); last = null; alt = []; at = null; continue }
    if (!s) die(f, n, 'belum ada ===')
    if (l === '.') { if (last && !last.options && !last.next) last.end = true; last = null; continue }
    if (l.startsWith(':')) { at = l.slice(1).trim(); if (last?.options) last = null; continue }
    if (l.startsWith('->')) { if (last) last.next = l.slice(2).trim(); last = null; continue }
    if (l.startsWith('?')) { const [t, e] = cut(l.slice(1)), i = t.lastIndexOf('->'); if (i < 0 || !last) die(f, n, 'pilihan butuh -> label'); (last.options ??= []).push({ t: t.slice(0, i).trim(), next: t.slice(i + 2).trim(), ...fx(e, [f, n]) }); if (/ingat:/.test(e)) last.options.at(-1).ingat = true; continue }
    const m = l.match(/^\[(.+?)\]\s*(.*)$/); if (!m) die(f, n, 'baris tidak dikenal: ' + l)
    let [who, ...x] = m[1].split(' '); if (['Kak', 'Bu', 'Pak'].includes(who)) who += ' ' + x.shift(); const [text, e] = cut(m[2]), q = x.find(y => y[0] === '?'), mood = x.find(y => y[0] !== '?'), v = { by: who, text, ...(mood ? { mood: mood === 'cheer' ? 'happy' : mood, ...(mood === 'cheer' ? { anim: 'cheer' } : {}) } : {}), ...fx(e, [f, n]) }
    if (q) { alt.push({ cond: cond(q.slice(1)), ganti: v }); continue }
    if (alt.length) { v.alih = alt; alt = [] } node(at ?? 'n' + n, v); at = null
  }
  for (const s of rows[key]) for (const [id, v] of Object.entries(s.nodes)) for (const t of [v.next, ...(v.options ?? []).map(o => o.next)]) if (t && !s.nodes[t]) throw new Error(`${f} ${s.id}/${id} menuju ${t} yang tidak ada`)
}
// lompatan "-> tutup" boleh menunjuk label di bawahnya, jadi baru diperiksa di atas setelah semuanya terbaca
fs.writeFileSync(root + '/src/content/cerita.json', JSON.stringify({ list: [...rows.utama, ...rows.tenang, ...rows.sehat, ...rows.keluarga.filter(s => !s.npc)], warga: [...rows.warga, ...rows.keluarga.filter(s => s.npc)] }))
console.log(`${rows.utama.length} adegan utama, ${rows.tenang.length} momen tenang, ${rows.sehat.length} adegan kesehatan, ${rows.keluarga.length} cerita keluarga, ${rows.warga.length} cerita warga, ${Object.values(rows).flat().reduce((a, s) => a + Object.keys(s.nodes).length, 0)} kalimat`)
