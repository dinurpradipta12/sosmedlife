import { cafe } from '../core/nama'
import { isKafe } from '../core/kafe'
import { menahan } from '../core/wadai'
import { useEffect, useRef, useState } from 'react'
import { play, SONGS } from '../audio'
import { C } from '../core/content'
import { CloudBox } from './Account'
import { allowStat, statAllowed } from '../stat'
import * as E from '../core/engine'
import { PENYAKIT, punya, type Sakit } from '../core/sehat'
import type { Look } from '../core/schema'
import { Preview } from '../render/Preview'
import { useStore } from '../store'
import { Icon, Sheet } from './bits'
import { canStay } from '../wake'
import { Ruang } from './Ruang'
import { ItemArt, Shop } from './Computer'
import { closePanel, serve } from './interactions'
import { COLORS, NAMES, Swatches } from './Creator'
/** Buying in person at Mal Nayanika: same goods and prices as the laptop shop. */
export function MallShop() { const tab = useStore(s => s.tab); if (tab === 'ruang') return <Sheet title="Ruang Sosmed" wide onClose={closePanel} icon="learn"><Ruang /></Sheet>; return <Sheet title={tab === 'baju' ? 'Toko baju' : tab === 'kamar' ? 'Rumah Rasi' : 'Toko gadget'} wide onClose={closePanel} icon="shop"><Shop from={tab || 'alat'} /></Sheet> }
export function Food({ where }: { where: E.Eatery }) {
  const g = useStore(s => s.g)!, T = { food: 'Dapur mini', warung: g.place === 'gang' ? 'Toko kebutuhan Raka' : 'Gerobak teh', cafe: isKafe(g.place) ? cafe(g.place) : 'Kios kopi', pujasera: 'Pujasera', pantai: 'Warung Acil Ida', apotek: 'Apotek RS Naya Medika' }[where as 'cafe'], toko = where === 'cafe' && isKafe(g.place) ? (g.place as E.Eatery) : where
  return <Sheet title={T} onClose={closePanel} icon="hunger"><ul className="menu-list">{C.economy[toko].map(f => { const none = !!f.item && !(g.bag[f.item] > 0), poor = g.money < f.cost, hold = menahan(g); return <li key={f.id}><button disabled={none || poor || hold} onClick={() => serve(toko, f.id)}><b>{f.name}</b><span>{hold ? 'Sedang puasa, tunggu jam 18.00' : none ? 'Petik dulu di pohon mangga' : f.obat ? `Untuk ${PENYAKIT[f.obat as Sakit].nama.toLowerCase()}${punya(g, f.obat as Sakit) ? ', cocok buatmu sekarang' : ''}` : [f.sehat && `Sehat +${f.sehat}`, f.hunger && `Kenyang +${f.hunger}`, f.energy && `Energi +${f.energy}`, f.mood && `Suasana +${f.mood}`].filter(Boolean).join(', ')}</span><em>{f.cost ? E.rupiah(f.cost) : 'Gratis'}</em></button></li> })}</ul></Sheet>
}
export function Wardrobe() {
  const { g, mut } = useStore(), [L, setL] = useState<Look>(g!.look), parts = [['top', 'Atasan', 'topColor'], ['bottom', 'Bawahan', 'bottomColor'], ['shoes', 'Alas kaki', 'shoesColor'], ['hat', 'Penutup kepala', 'hatColor'], ['bag', 'Tas', 'bagColor'], ['neck', 'Di leher', 'neckColor'], ['acc', 'Aksesori', 'accColor']] as const
  return <Sheet title="Lemari" wide onClose={closePanel} icon="shop"><div className="fit"><Preview look={L} /><div className="stack">{parts.filter(([k]) => !(k === 'bottom' && /pinafore|dress/.test(L.top)) && g!.wardrobe[k].length > (/top|bottom|shoes/.test(k) ? 0 : 1)).map(([k, n, c]) => <div key={k} className="pick"><h4>{n}</h4><div className="chips">{g!.wardrobe[k].map(v => <button key={v} className={`chip ${(L[k] ?? 'none') === v ? 'on' : ''}`} aria-pressed={(L[k] ?? 'none') === v} onClick={() => { play('tap'); setL({ ...L, [k]: v, ...(/hat|neck/.test(k) && v !== 'none' ? { hijab: undefined } : {}) }) }}>{NAMES[v] ?? v}</button>)}</div>{(L[k] ?? 'none') !== 'none' && !(k === 'bottom' && /pinafore|dress/.test(L.top)) && <Swatches value={L[c] ?? '#4b3a35'} colors={COLORS.cloth} onPick={v => setL({ ...L, [c]: v })} label={`Warna ${n.toLowerCase()}`} />}</div>)}<p className="soft">Pakaian lain bisa dibeli lewat laptop, tab Belanja.</p><button className="btn main" onClick={() => { mut(x => E.wear(x, L)); play('good'); closePanel() }}>Pakai ini</button></div></div></Sheet>
}
export function Ending() {
  const g = useStore(s => s.g)!, open = useStore(s => s.open), st = g.tasks.filter(t => t.status === 'closed'), c = C.chapters[g.chapter - 1]
  return <Sheet title="Ini baru permulaan" onClose={closePanel} icon="trophy"><p className="lead">"Cuma posting," kata mereka.</p><p>Dalam {E.day(g.minutes)} hari kamu menyelesaikan {st.length} pekerjaan, mengumpulkan {g.portfolio.length} karya, dan membuat 104 orang menemukan kafe di ujung gang.</p><p>Hidup di kota jalan terus. Sekarang Bab {c.id}, {c.title}. Tiap minggu ada tiga target baru, dan masalah baru datang tanpa mengetuk pintu.</p><button className="btn main" onClick={() => open('phone', 'misi')}>Lihat target minggu ini</button></Sheet>
}
const CREDIT = 'Efek antarmuka: Kenney (CC0). Langkah, pintu, kertas, kucing, dan benda: FilmCow Royalty Free SFX. Hujan: alex36917. Badai: Digifish music. Suara kota: gezortenplotz. Burung: kvgarlic. Angin: felix.blume. Sungai: gluckose. Kafe: stephan. Jangkrik: Lisa Redfern. Anjing: Spanac dan apolloaiello. Hamster: Daniel Simon. Ayam jago: InspectorJ. Meong: FairhavenCollection. Semua lagu, suara tokoh, dan kicau parkit dibuat khusus untuk game ini.'
function Suara() {
  const { settings: s, setSettings } = useStore(), at = useRef<HTMLDivElement>(null), tab = useStore(x => x.tab); useEffect(() => { if (tab === 'suara') at.current?.scrollIntoView({ block: 'start' }) }, []) // eslint-disable-line
  const R = (k: 'music' | 'sfx' | 'amb', n: string, d: number) => <label className="set"><span>{n}</span><input type="range" min={0} max={1} step={0.05} value={s[k] ?? d} onChange={e => setSettings({ [k]: +e.target.value })} onPointerUp={() => k === 'sfx' && play('good')} /></label>
  return <div className="suara" ref={at}><h3>Suara</h3>{R('music', 'Musik', 0.35)}{R('sfx', 'Efek dan obrolan', 0.6)}{R('amb', 'Suasana sekitar', 0.5)}<h4>Lagu latar</h4><div className="lagu">{SONGS.map(([id, n, d]) => { const on = (s.song ?? 'suasana') === id; return <button key={id} className={on ? 'on' : ''} aria-pressed={on} onClick={() => { setSettings({ song: id, music: s.music || 0.35 }) }}><b>{n}</b><small>{d}</small></button> })}</div>
    <label className="set"><span>Tetap berbunyi saat HP mode senyap</span><input type="checkbox" checked={s.silent !== false} onChange={e => setSettings({ silent: e.target.checked })} /></label><details><summary>Kredit suara</summary><p className="soft">{CREDIT}</p></details></div>
}
export function Pause() {
  const { settings: s, setSettings, open, set, save, slot } = useStore(), [ok, setOk] = useState('')
  return <Sheet title="Jeda" onClose={() => open(null)} icon="pause"><div className="stack"><button className="btn main" onClick={() => open(null)}>Lanjut bermain</button><button className="btn" onClick={() => void save().then(() => { setOk('Tersimpan di slot ' + slot); play('good') })}>Simpan sekarang</button><p role="status" className="soft">{ok || 'Game juga menyimpan sendiri setiap ada kemajuan.'}</p>
    <CloudBox /><h3>Pengaturan</h3><div className="set"><span>Grafis</span><div className="chips">{([['auto', 'Otomatis'], ['low', 'Hemat'], ['high', 'Tajam']] as const).map(([k, n]) => <button key={k} className={`chip ${s.quality === k ? 'on' : ''}`} aria-pressed={s.quality === k} onClick={() => setSettings({ quality: k })}>{n}</button>)}</div></div><Suara /><label className="set"><span>Ukuran teks</span><input type="range" min={0.9} max={1.3} step={0.1} value={s.textScale} onChange={e => setSettings({ textScale: +e.target.value })} /></label><label className="set"><span>Kurangi gerakan</span><input type="checkbox" checked={s.reduceMotion} onChange={e => setSettings({ reduceMotion: e.target.checked })} /></label><label className="set"><span>Kontras tinggi</span><input type="checkbox" checked={s.contrast} onChange={e => setSettings({ contrast: e.target.checked })} /></label>
    {canStay() ? <label className="set"><span>Layar tetap menyala</span><input type="checkbox" checked={s.awake !== false} onChange={e => setSettings({ awake: e.target.checked })} /></label> : <p className="soft">Peramban ini belum bisa menahan layar tetap menyala.</p>}<StatChoice /><details><summary>Cara bermain</summary><ul className="how"><li>Di HP dan iPad: jalan dengan analog di kiri bawah, dorong penuh untuk lari. Tombol oranye muncul saat kamu dekat dengan orang atau benda. Mengetuk orang atau benda juga bisa.</li><li>Di komputer: klik lantai untuk berjalan, klik benda atau orang untuk berinteraksi.</li><li>Geser layar untuk memutar kamera, cubit atau gulir untuk memperbesar.</li><li>Di komputer: W A S D atau panah untuk berjalan, Shift untuk lari, Q dan E untuk memutar kamera.</li></ul></details>
    <button className="btn" onClick={() => void save().then(() => set({ screen: 'menu', panel: null, g: null }))}>Simpan dan ke menu utama</button></div></Sheet>
}
function StatChoice() { const [on, setOn] = useState(statAllowed()); return <label className="set"><span>Kirim statistik anonim</span><input type="checkbox" checked={on} onChange={e => { setOn(e.target.checked); allowStat(e.target.checked) }} /></label> }
