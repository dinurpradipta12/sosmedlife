/** The card behind every mission: what, where, when, who, and one button that takes you there. */
import { play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as P from '../core/petunjuk'
import * as B from '../core/atasan'
import * as T from '../core/tugas'
import { useStore } from '../store'
import { Icon } from './bits'
import { bukaApp, mulaiAdegan, menuju, openComputer, temui, tungguSampai } from './interactions'
const TARGET: Record<string, { tip: string; di: string; tombol?: [string, () => void] }> = {
  kerja: { tip: 'Selesaikan pekerjaan klien sampai dibayar. Kalau tidak ada pekerjaan, ambil di Loker Lepas lewat Jelajah di laptop.', di: 'Laptop', tombol: ['Buka laptop', () => openComputer()] },
  cuan: { tip: 'Semua uang masuk dihitung: pekerjaan klien, kerja sampingan, misi kamera, dan hasil jualan.', di: 'Mana saja', tombol: ['Buka laptop', () => openComputer()] },
  unggah: { tip: 'Unggah foto atau video dari akunmu sendiri di Lifagram atau Nyetok.', di: 'HP', tombol: ['Buka Lifagram', () => bukaApp('lifagram+')] },
  rintangan: { tip: 'Rintangan datang sendiri, kira-kira sekali sehari, misalnya WiFi lemot atau revisi mendadak. Tidak perlu dicari. Jalani harimu, lalu pilih jawabanmu saat muncul.', di: 'Datang sendiri' },
  dinur: { tip: 'Undangan agenda dari Dinur masuk ke Pesan, hampir tiap hari kerja. Setelah itu datangi dia sebelum jam 17.00.', di: 'Kopi Tepi Gang' },
  nama: { tip: 'Reputasi naik dari pekerjaan yang hasilnya bagus dan tepat waktu, dan dari target mingguan.', di: 'Laptop', tombol: ['Buka laptop', () => openComputer()] } }
const APP: Record<string, string> = { 'reads+': 'Buka Reads', 'lifagram+': 'Buka Lifagram', 'kamera:foto': 'Buka kamera', 'kamera:video': 'Buka kamera', kamera: 'Buka Misi konten', ruang: 'Buka Ruang Sosmed' }
export function KartuPetunjuk() {
  const g = useStore(s => s.g), id = useStore(s => s.petunjuk), set = useStore(s => s.set); if (!g || !id) return null
  const t = T.list(g).find(x => x.id === id), close = () => { play('close'); set({ petunjuk: null }) }; if (!t) return null; const go = (f: () => void) => { play('tap'); set({ petunjuk: null, menu: null }); f() }
  const [jenis, a, b] = id.split(':'), step = jenis === 'misi' ? C.quests.find(q => q.id === a)?.steps.find(s => s.id === b) : undefined, p = step && P.petunjuk(g, step), tg = jenis === 'target' ? TARGET[b] : undefined, job = b === 'dinur' && B.waiting(g), orang = p?.orang && C.npcs.find(n => n.id === p.orang)?.name, tunggu = p ? p.mulai - g.minutes : 0, diSini = !!p && (!p.di.length || p.di.includes(g.place))
  const di = tg?.di ?? (p?.laptop ? 'Laptop, di kamar atau kafe' : p?.app ? 'HP' : p?.di.length ? p.di.map(P.nama).join(' atau ') : p?.orang ? '' : 'Di mana saja'), kapan = !p || p.app || p.laptop ? '' : p.halang ? 'Belum waktunya' : p.adegan ? P.waktu(g, p.mulai) + (p.adegan.to < 24 ? `${p.kini ? ', sampai jam' : ' sampai'} ${E.clock(p.adegan.to * 60)}` : '') : p.orang ? P.waktu(g, p.mulai) : ''
  const Baris = ({ n, k, v }: { n: string; k: string; v: string }) => <li><Icon n={n} size={22} /><span><small>{k}</small><b>{v}</b></span></li>
  const tombol = tg ? (job ? ['Temui Dinur', () => temui('dinur')] as const : tg.tombol) : !p ? undefined : p.app ? [APP[p.app], () => bukaApp(p.app!)] as const : p.laptop ? ['Buka laptop', () => openComputer()] as const : p.halang ? undefined
    : p.orang ? (p.kini ? [`Temui ${orang}`, () => temui(p.orang!)] as const : undefined) : p.adegan ? (P.siap(g, p) ? ['Mulai sekarang', () => mulaiAdegan(id)] as const : !diSini && tunggu <= 120 ? [`Pergi ke ${P.nama(p.di[0])}`, () => menuju(p.di[0], () => mulaiAdegan(id))] as const : undefined) : p.spot ? [diSini ? 'Tunjukkan' : `Pergi ke ${P.nama(p.di[0])}`, () => menuju(p.di[0], undefined, p.spot)] as const : undefined
  return <div className="jl-scrim" onPointerDown={e => { if (e.target === e.currentTarget) close() }}><section className="jl-kartu ptj" role="dialog" aria-modal="true" aria-label={`Petunjuk: ${t.text}`}><header><h2>{t.text}</h2><button className="round" onClick={close} aria-label="Tutup"><Icon n="close" /></button></header>
    <small className="ptj-dari">{jenis === 'misi' ? `Misi ${t.from}` : t.from}{t.prize && `, hadiah ${t.prize}`}</small>
    <ul>{di && <Baris n="pin" k="Tempat" v={di} />}{kapan && <Baris n="calendar" k="Waktu" v={kapan} />}{orang && <Baris n="user" k="Temui" v={orang} />}{t.of > 1 && tg && <Baris n="flag" k="Sudah" v={t.id.endsWith(':cuan') ? `${E.rupiah(t.at)} dari ${E.rupiah(t.of)}` : `${t.at} dari ${t.of}`} />}</ul>
    {(tg?.tip ?? step?.tip) && <p>{tg?.tip ?? step?.tip}</p>}
    {p?.adegan && !p.halang && <p className="ptj-cara">{p.kini ? diSini ? 'Kamu sudah di tempat yang tepat.' : 'Ceritanya mulai begitu kamu sampai.' : 'Belum waktunya. Kerjakan hal lain dulu, atau percepat waktunya.'}</p>}{p?.orang && !p.kini && !p.halang && <p className="ptj-cara">{orang} sedang tidak ada. Kembali lagi pada waktu di atas.</p>}
    <footer><button className="btn" onClick={close}>Nanti</button>{p && !p.halang && !p.kini && tunggu > 0 && tunggu < 30 * 60 && g.place !== 'bersama' && <button className={`btn ${tombol ? '' : 'main'}`} onClick={() => go(() => tungguSampai(p.mulai, t.text))}><Icon n="fast" size={18} />Percepat waktu</button>}{tombol && <button className="btn main" onClick={() => go(tombol[1])}>{tombol[0]}</button>}</footer></section></div>
}
