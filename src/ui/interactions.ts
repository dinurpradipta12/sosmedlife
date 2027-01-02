import { clearDesk } from './Desktop'
import { isKafe } from '../core/kafe'
import { useWfc } from '../wfc'
import { duduk, mulaiWfc, selesaiWfc } from './Wfc'
import { pet as petVoice, play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as Tm from '../core/temu'
import * as A from '../core/pet'
import * as M from '../core/mimpi'
import * as U from '../core/rumah'
import * as H from '../core/pindah'
import * as K from '../core/sampingan'
import * as L from '../core/mal'
import * as Dpr from '../core/dapur'
import * as Q from '../core/wadai'
import * as Z from '../core/sehat'
import { mulai as antar } from '../kurir'
import { useSponsor } from '../sponsor'
import type { Go } from '../core/tugas'
import type { Spot } from '../core/schema'
import { stage } from '../render/stage'
import { useStore } from '../store'
type Item = { label: string; note?: string; disabled?: boolean; run: () => void }
const S = () => useStore.getState()
export function openTalk(npc: string) { const g = S().g!, t = E.pickDialogue(g, npc); const scope = t.tree.special === 'scope' ? C.projects.find(p => p.client === npc && p.scopeChange)?.id : undefined; play('open'); S().set({ talk: { id: t.id, tree: t.tree, node: t.tree.start, npc, scope }, menu: null }) }
export function talkNpc(id: string) { play('tap'); stage?.talkTo(id, () => openTalk(id)) }
function sleep(nap: boolean) {
  const st = stage!; st.useSpot(st.spot('bed'), () => st.lie(() => { const g = S().g!, h = E.hour(g.minutes); S().set({ menu: null, tidur: { from: g.minutes, to: g.minutes + (nap ? 60 : Math.round(((h < 5 ? 7 : 31) - h) * 60)), nap, dream: nap ? null : M.tonight(g), why: M.worry(g) ?? '', day: E.day(g.minutes) } }) }))
}
export function openComputer(tab = '') { if (useWfc.getState().sesi) { if (tab) S().open('computer', tab); return } const st = stage!; st.useSpot(st.spot('desk'), () => { S().mut(g => { E.setFlag(g, 'opened_laptop'); E.update(g) }); play('ketik'); if (!tab) clearDesk(); duduk(); S().open('computer', tab) }) }
export function closePanel() { if (useWfc.getState().sesi && S().panel === 'computer') { selesaiWfc(); return } play('close'); S().open(null); stage?.type(false) }
/** Start an odd job where it happens. */
export function kerja(k: K.Kerja) { S().open(null); stage?.phone(false); if (k === 'antar') antar(); else S().set({ challenge: { kind: 'main', id: 'shift_' + k }, menu: null }) }
const shift = (k: K.Kerja) => (s: Spot, g: E.GameState): Item | null => { const why = K.alasan(g, k); return { label: K.KERJA[k].title, note: why ?? `Dibayar sampai ${E.rupiah(K.KERJA[k].max)}, sisa ${K.jatah(g)} kerjaan hari ini`, disabled: !!why, run: () => stage!.useSpot(s, () => kerja(k)) } }
/** Wayfinding: every shop on the board, and how to get there. */
const PAPAN: [string, string][] = [['fashion', 'Lantai 1'], ['gadget', 'Lantai 1'], ['buku', 'Lantai 1'], ['rumah', 'Lantai 1'], ['capit', 'Lantai 1'], ['bioskop', 'Lantai 2'], ['food', 'Lantai 2'], ['arkade', 'Lantai 2']]
const harga = (g: E.GameState, k: keyof typeof L.JAJAN) => (Q.menahan(g) ? 'Sedang puasa, tunggu jam 18.00' : E.rupiah(L.JAJAN[k].cost))
const jajan = (k: keyof typeof L.JAJAN, label: string) => (s: Spot, g: E.GameState): Item => ({ label, note: harga(g, k), disabled: g.money < L.JAJAN[k].cost || Q.menahan(g), run: () => stage!.useSpot(s, () => { S().mut(x => { L.jajan(x, k) }); play('coin'); if (k === 'kelapa') setTimeout(() => play('sruput'), 500); stage!.emote('eat', 2.4, 'happy') }) })
const terpakai = (s: Spot) => !!s.lie && !!stage?.crowd.list().some(o => o.seated && Math.hypot(o.x - s.lie!.x, o.z - s.lie!.z) < 0.55)
const menu = (title: string, items: Item[]) => S().set({ menu: { x: innerWidth / 2, y: innerHeight * 0.42, title, items } })
/** A quiet half hour in one of the rooms of your own house. */
const ruang = (s: Spot, act: string, fade: string) => stage!.useSpot(s, () => { S().set({ fade }); setTimeout(() => { S().mut(g => { U.pakai(g, act) }); S().set({ fade: null }); play('good'); stage!.emote('cheer', 1.5, 'happy') }, 1200) })
const ACT: Record<string, (s: Spot, g: E.GameState) => Item | null> = {
  work: () => ({ label: 'Buka laptop', note: 'Email, tugas, rencana konten', run: () => openComputer() }),
  sleep: (_, g) => { const h = E.hour(g.minutes), ok = h >= 19 || h < 5 || g.needs.energy < 45; return { label: 'Tidur sampai pagi', note: ok ? 'Bangun jam 7' : 'Belum mengantuk', disabled: !ok, run: () => sleep(false) } },
  nap: () => ({ label: 'Rebahan 1 jam', note: 'Energi +14', run: () => sleep(true) }),
  scroll: s => ({ label: 'Rebahan main HP', note: 'Buka media sosial', run: () => stage!.useSpot(s, () => { stage!.lounge(); setTimeout(() => S().open('phone', ''), 700) }) }),
  cook: s => ({ label: 'Masak atau makan', run: () => stage!.useSpot(s, () => { play('laci'); S().open('dapur') }) }),
  belanja: (s, g) => ({ label: 'Lihat dagangannya', note: Dpr.buka(g) ? 'Buka sampai jam 18.00' : 'Buka jam 05.00 sampai 18.00', disabled: !Dpr.buka(g), run: () => stage!.useSpot(s, () => S().open('belanja', s.id)) }),
  dress: s => ({ label: 'Ganti baju', run: () => stage!.useSpot(s, () => { play('lemari'); S().open('wardrobe') }) }),
  read: s => ({ label: 'Baca buku', note: '45 menit, menambah keahlian', run: () => stage!.useSpot(s, () => { play('halaman'); setTimeout(() => play('halaman'), 1300); stage!.emote('listen', 2.4, 'happy', () => S().mut(E.read)) }) }),
  decorate: s => ({ label: 'Atur kamar', run: () => stage!.useSpot(s, () => S().open('decor')) }),
  gear: s => ({ label: 'Payung dan perlengkapan main', note: 'Payung, skateboard, sepatu roda, helm', run: () => stage!.useSpot(s, () => S().open('gear', 'toko')) }),
  tantangan: s => ({ label: 'Lihat tantangan hari ini', run: () => stage!.useSpot(s, () => S().open('tantangan')) }),
  warung: s => ({ label: 'Lihat isi toko', run: () => stage!.useSpot(s, () => S().open('warung')) }),
  shift_toko: shift('toko'), shift_kafe: shift('kafe'), shift_antar: shift('antar'),
  map: s => ({ label: 'Lihat peta kota', note: 'Pindah ke kawasan lain', run: () => stage!.useSpot(s, () => S().open('peta')) }),
  jog: s => ({ label: 'Jogging 30 menit', note: 'Suasana hati naik, sedikit lelah', run: () => stage!.useSpot(s, () => { S().set({ fade: 'Tiga putaran kemudian' }); setTimeout(() => { S().mut(E.jog); S().set({ fade: null }); stage!.emote('cheer', 1.6, 'happy') }, 900) }) }),
  inspire: s => ({ label: 'Cari ide di sini', note: '25 menit, menambah strategi', run: () => stage!.useSpot(s, () => stage!.emote('listen', 2.4, 'think', () => S().mut(E.inspire))) }),
  photo: s => ({ label: 'Foto di sini', note: 'Langsung ke Lifagram', run: () => stage!.useSpot(s, () => stage!.emote('holdCamera', 1.4, 'happy', () => S().open('phone', 'lifagram+'))) }),
  board: s => ({ label: 'Baca papan info', note: 'Lowongan terbaru', run: () => stage!.useSpot(s, () => S().open('phone', 'reads+')) }),
  readstall: s => ({ label: 'Baca di tempat', note: '45 menit, menambah keahlian', run: () => stage!.useSpot(s, () => stage!.emote('listen', 2.4, 'happy', () => S().mut(E.read))) }),
  ruang: s => ({ label: 'Masuk kelas', note: 'Belajar di sini menempel lebih lama', run: () => stage!.useSpot(s, () => S().open('toko', 'ruang')) }),
  office: () => ({ label: 'Studio Arah', note: 'Belum menerima tamu. Bab 4 belum tersedia.', disabled: true, run: () => {} }),
  shopbaju: s => ({ label: 'Lihat baju', run: () => stage!.useSpot(s, () => S().open('toko', 'baju')) }),
  shopalat: s => ({ label: 'Lihat gadget', run: () => stage!.useSpot(s, () => S().open('toko', 'alat')) }),
  shopkamar: s => ({ label: 'Lihat perabot', note: 'Barangnya masuk ke gudang kamarmu', run: () => stage!.useSpot(s, () => S().open('toko', 'kamar')) }),
  lift: s => ({ label: s.label, run: () => { S().set({ menu: null }); stage!.useLift(s) } }),
  direktori: s => ({ label: 'Lihat petunjuk', run: () => stage!.useSpot(s, () => menu('Mau ke mana?', PAPAN.map(([id, note]) => { const q = stage!.spot(id); return { label: q.label, note, run: () => { S().set({ menu: null }); play('tap'); stage!.walkTo(...q.at) } } }))) }),
  bioskop: s => ({ label: 'Pilih film', note: `Tiket ${E.rupiah(L.TIKET)}, hampir dua jam`, run: () => stage!.useSpot(s, () => menu('Tayang hari ini', L.FILM.map(f => ({ label: f.name, note: f.note, disabled: S().g!.money < L.TIKET, run: () => { play('coin'); S().set({ menu: null, fade: `Menonton ${f.name}` }); setTimeout(() => { S().mut(g => { L.nonton(g, f.id) }); S().set({ fade: null }); stage!.emote('happy', 1.8, 'happy') }, 1500) } })))) }),
  arkade: s => ({ label: 'Main arkade', note: 'Semua mini game yang sudah terbuka', run: () => stage!.useSpot(s, () => S().open('phone', 'arkade')) }),
  capit: s => ({ label: 'Main mesin capit', note: `${E.rupiah(L.CAPIT)} sekali main`, run: () => stage!.useSpot(s, () => S().set({ challenge: { kind: 'main', id: 'capit' }, menu: null })) }),
  koin: (s, g) => ({ label: 'Lempar koin', note: g.money < 500 ? 'Uangmu tidak cukup' : 'Rp500 untuk satu harapan', disabled: g.money < 500, run: () => stage!.useSpot(s, () => stage!.emote('wave', 1.3, 'happy', () => { play('coin'); S().mut(x => { L.koin(x) }) })) }),
  panggung: (s, g) => ({ label: 'Tampil di panggung', note: L.sudah(g, 'panggung') ? 'Besok lagi, giliran orang lain' : g.needs.energy < 12 ? 'Energimu kurang' : '30 menit, dapat pengikut baru', disabled: L.sudah(g, 'panggung') || g.needs.energy < 12, run: () => stage!.useSpot(s, () => stage!.perform(() => { play('good'); S().mut(x => { L.tampil(x) }) })) }),
  eskrim: (s, g) => ({ label: 'Beli es krim', note: harga(g, 'eskrim'), disabled: g.money < L.JAJAN.eskrim.cost || Q.menahan(g), run: () => stage!.useSpot(s, () => { S().mut(x => { L.jajan(x, 'eskrim') }); play('coin'); stage!.emote('eat', 2.6, 'happy') }) }),
  minuman: (s, g) => ({ label: 'Beli minuman dingin', note: harga(g, 'minuman'), disabled: g.money < L.JAJAN.minuman.cost || Q.menahan(g), run: () => stage!.useSpot(s, () => { S().mut(x => { L.jajan(x, 'minuman') }); play('coin'); setTimeout(() => play('sruput'), 500); stage!.emote('happy', 1.4, 'happy') }) }),
  kelapa: jajan('kelapa', 'Beli es kelapa muda'), jagung: jajan('jagung', 'Beli jagung bakar'),
  warungpantai: s => ({ label: 'Pesan makanan', run: () => stage!.useSpot(s, () => S().open('pantai')) }),
  selonjor: s => ({ label: 'Duduk di tikar', note: 'Menghadap laut', disabled: terpakai(s), run: () => stage!.useSpot(s, () => stage!.rest('selonjor', s.lie)) }),
  sender: s => ({ label: 'Bersantai', note: 'Bersandar sambil lihat laut', disabled: terpakai(s), run: () => stage!.useSpot({ ...s, seat: undefined }, () => stage!.rest('sender', s.lie)) }),
  rebah: s => ({ label: 'Rebahan', note: s.seat ? 'Di kursi pantai' : 'Lihat langit', disabled: terpakai(s), run: () => stage!.useSpot({ ...s, seat: undefined }, () => stage!.rest('rebah', s.lie)) }),
  voli: (s, g) => ({ label: 'Main voli sebentar', note: g.needs.energy < 12 ? 'Energimu kurang' : '30 menit, sosial dan suasana hati naik', disabled: g.needs.energy < 12, run: () => stage!.useSpot(s, () => stage!.emote('cheer', 2.2, 'happy', () => S().mut(x => { E.hangout(x); x.needs.energy = Math.max(0, x.needs.energy - 6) }))) }),
  wadai: (s, g) => ({ label: 'Lihat wadainya', note: Q.buka(g) ? 'Buka sampai jam 21.00' : 'Buka jam 15.00 sampai 21.00', disabled: !Q.buka(g), run: () => stage!.useSpot(s, () => S().open('wadai', s.id)) }),
  foodcourt: s => ({ label: 'Pesan makanan', run: () => stage!.useSpot(s, () => S().open('pujasera')) }),
  cafe: s => ({ label: 'Pesan di kasir', run: () => stage!.useSpot(s, () => S().open('cafe')) }),
  pick: (s, g) => ({ label: 'Petik mangga', note: E.mangoReady(g) ? 'Satu buah per hari' : 'Besok lagi, ya', disabled: !E.mangoReady(g), run: () => stage!.useSpot(s, () => { S().mut(E.pickMango); play('good'); stage!.emote('happy', 1.9, 'happy') }) }),
  pet: s => ({ label: 'Elus Oyen', run: () => stage!.useSpot(s, () => { stage!.world?.cat?.play('happy', 2); petVoice('kucing', 'senang'); petVoice('kucing'); stage!.emote('listen', 2, 'happy', () => S().mut(E.pet)) }) }),
  petdoor: (s, g) => ({ label: 'Masuk ke Pet Shop', note: A.canVisit(g) ? undefined : `Buka untukmu mulai level ${A.LEVEL}`, disabled: !A.canVisit(g), run: () => stage!.useSpot(s, () => stage!.leave(s)) }),
  daftar: s => ({ label: 'Daftar berobat', note: 'Buka 24 jam', run: () => stage!.useSpot(s, () => S().open('rs')) }),
  loket: (s, g) => ({ label: 'Urus asuransi', note: Z.bolehAsuransi(g) ? 'Daftar atau klaim' : `Daftar mulai level ${Z.LEVEL}`, run: () => stage!.useSpot(s, () => S().open('loket')) }),
  apotek: s => ({ label: 'Beli obat', run: () => stage!.useSpot(s, () => S().open('apotek')) }),
  adopsi: s => ({ label: 'Lihat hewan', run: () => stage!.useSpot(s, () => S().open('petshop')) }),
  pakan: s => ({ label: 'Beli makanan hewan', run: () => stage!.useSpot(s, () => S().open('pakan')) }),
  balap: s => ({ label: 'Balap sepeda', note: '30 menit, juara dapat hadiah', run: () => stage!.useSpot(s, () => S().set({ challenge: { kind: 'main', id: 'aksi_balap' }, menu: null })) }),
  mancing: s => ({ label: 'Mancing', note: '45 menit, ikannya bisa dijual', run: () => stage!.useSpot(s, () => S().set({ challenge: { kind: 'main', id: 'aksi_mancing' }, menu: null })) }),
  wfc: s => ({ label: 'WFC di sini', note: 'Buka laptop, kerja dari meja ini', run: () => mulaiWfc(s) }),
  hangout: s => ({ label: 'Nongkrong 1 jam', note: 'Sosial dan suasana hati naik', run: () => stage!.useSpot(s, () => { S().set({ fade: 'Satu jam kemudian' }); setTimeout(() => { S().mut(E.hangout); S().set({ fade: null }) }, 800) }) }),
  iklan: s => ({ label: 'Lihat dari dekat', run: () => stage!.useSpot(s, () => { play('open'); useSponsor.setState({ open: s.id.slice(6) }) }) }),
  bersama: s => ({ label: 'Ke ruang bersama', note: 'Ketemu penghuni kos lain', run: () => stage!.useSpot(s, () => stage!.leave({ ...s, exit: { to: 'bersama', spot: 'kamarku' } })) }),
  duduk: s => ({ label: 'Duduk', run: () => stage!.useSpot(s, () => {}) }),
  santai: s => ({ label: s.id === 'balkon' ? 'Nikmati angin sore' : 'Duduk santai', note: '20 menit, suasana hati naik', run: () => stage!.useSpot(s, () => stage!.emote('listen', 2.6, 'happy', () => S().mut(g => H.relax(g, s.id)))) }),
  loteng: s => ({ label: 'Baca di loteng', note: '20 menit, suasana hati naik', run: () => stage!.useSpot(s, () => { S().set({ fade: 'Naik ke loteng' }); setTimeout(() => { S().set({ fade: null }); stage!.loft(() => { play('halaman'); S().mut(g => H.relax(g, 'loteng')) }) }, 500) }) }),
  masak: (_s, g) => { const d = g.claimed[`ruang:masak:${E.day(g.minutes)}`]; return { label: 'Masak besar', note: d ? 'Hari ini sudah masak' : 'Rp25.000, 45 menit, kenyang dan senang', disabled: !!d || g.money < 25000, run: () => ruang(_s, 'masak', 'Memasak sesuatu yang harum') } },
  nonton: s => ({ label: 'Nonton di sofa', note: '45 menit, suasana hati naik', run: () => ruang(s, 'nonton', 'Satu episode lagi') }),
  rencana: s => ({ label: 'Susun rencana', note: '30 menit, sedikit XP sekali sehari', run: () => ruang(s, 'rencana', 'Menyusun rencana') }),
  baca: s => ({ label: 'Baca buku', note: '30 menit, sedikit XP sekali sehari', run: () => ruang(s, 'baca', 'Baca beberapa halaman') }),
  anak: (s, g) => ({ label: g.keluarga?.anak?.ada && !('anak_besar' in g.flags) ? 'Timang Senja' : g.keluarga?.anak?.ada ? 'Bereskan mainan' : 'Duduk sebentar', note: '30 menit, suasana hati naik', run: () => ruang(s, 'anak', g.keluarga?.anak?.ada ? 'Nina bobo' : 'Kamar yang sunyi') }),
  undang: (s, g) => { const sisa = Math.ceil(((g.stats.undang ?? -1e9) + 14 * E.DAY - g.minutes) / E.DAY), di = (g.rumah?.tamu ?? 0) > g.minutes; return { label: 'Undang Ibu dan Dika', note: di ? 'Mereka sedang menginap' : sisa > 0 ? `Bisa lagi ${sisa} hari lagi` : 'Menginap dua hari', disabled: di || sisa > 0, run: () => stage!.useSpot(s, () => { play('good'); S().mut(g => { U.pakai(g, 'undang') }) }) } },
  garasi: s => ({ label: 'Cek kendaraan', note: 'Bensin, servis, dan dealer', run: () => stage!.useSpot(s, () => S().open('phone', 'garasi')) }),
  mandi: s => ({ label: 'Mandi', note: '20 menit, badan segar', run: () => stage!.useSpot(s, () => { play('pintu'); S().set({ fade: 'Mandi sebentar' }); setTimeout(() => { S().mut(g => H.relax(g, 'mandi')); S().set({ fade: null }); play('tutup'); stage!.emote('cheer', 1.6, 'happy') }, 1300) }) }),
  exit: (s, g) => { const far = C.areas.find(a => a.id === s.exit!.to && a.id !== 'gang'); if (far) { const ok = E.areaOpen(g, far.id); return { label: `Jalan kaki ke ${far.name}`, note: ok ? '5 menit' : `${far.need} dulu`, disabled: !ok, run: () => stage!.useSpot(s, () => stage!.leave(s)) } } return { label: s.label === 'Pintu keluar' ? 'Keluar ke gang' : s.label.startsWith('Keluar') ? s.label : `Masuk ke ${s.label}`, run: () => stage!.useSpot(s, () => stage!.leave(s)) } }
}
/** Sends the player to where a task happens: the desk, a person, a door on the way there, or the right app. */
export function goDo(go: Go) {
  play('tap'); const g = S().g!, st = stage!; if (useWfc.getState().sesi) { const a = go.to === 'app' ? go.app.split('+')[0] : ''; if (go.to === 'laptop') return; if (['whensapp', 'lifagram', 'reads', 'nyetok'].includes(a)) { S().open('computer', a); return } selesaiWfc() } if (go.to === 'app') { S().open('phone', go.app); return }
  if (go.to === 'temu') { const t = g.temu; if (!t) return; if (Tm.siap(g)) { S().mut(Tm.duduk); S().set({ kartu: 'temu' }) } else if (E.areaOf(g.place) === t.di) S().mut(q => E.toast(q, `${t.client} baru datang jam ${E.clock(t.at - Tm.AWAL)} sampai ${E.clock(t.at)}`)); else st.berangkat(t.di, undefined, 'pilih'); return }
  const home = go.to === 'laptop', [k, a, b] = (home ? 'spot:room:desk' : go.mark).split(':'), place = k === 'npc' ? E.npcAt(g, a).place : a, x = innerWidth / 2, y = innerHeight / 2
  if (!place) { S().mut(q => E.toast(q, 'Orangnya sedang istirahat. Coba lagi nanti.')); return }
  if (home && isKafe(g.place)) { const q = st.env.spots.find(s => s.actions.includes('wfc') && !st.seatBy(s.seat!)); if (q) { mulaiWfc(q); return } } if (place === g.place) { if (k === 'npc') talkNpc(a); else if (home) openComputer(); else interact(st.spot(b), x, y); return }
  // one door at a time inside the neighbourhood, the town map for anything further
  const door = st.env.spots.find(s => s.exit?.to === place && (!C.areas.some(a => a.id === place) || E.areaOpen(g, place))) ?? (E.areaOf(place) === E.areaOf(g.place) || place === 'room' ? st.env.spots.find(s => s.exit?.to === 'gang') : undefined); if (door) st.useSpot(door, () => st.leave(door)); else S().open('peta')
}
/** Tapping your pet. */
export function petMenu(id: string, x: number, y: number) {
  const g = S().g!, p = A.list(g).find(q => q.id === id); if (!p) return; play('tap'); petVoice(p.kind, 'panggil', 0.7); const n = A.stock(g)
  S().set({ menu: { x, y, title: p.name, items: [{ label: 'Elus', run: () => stage!.toPet(id, () => { let fresh = false; S().mut(q => { fresh = A.stroke(q, id) }); if (fresh) play('good'); petVoice(p.kind, 'senang'); stage!.petCheer(id); stage!.emote('interact', 1.3, 'happy') }) }, { label: 'Beri makan', note: p.food > 92 ? 'Masih kenyang' : n ? `Sisa ${n} porsi` : 'Makanan habis, beli di Pet Shop', disabled: !n || p.food > 92, run: () => stage!.toPet(id, () => { S().mut(q => { A.feed(q, id) }); petVoice(p.kind, 'makan'); stage!.petCheer(id, 'eat') }) }, { label: 'Main lempar camilan', note: '20 menit', run: () => S().set({ challenge: { kind: 'main', id: 'aksi_tangkap' }, menu: null }) }, { label: 'Lihat kabarnya', run: () => S().open('phone', 'hewan') }] } })
}
export function interact(s0: Spot, x: number, y: number) {
  const s = s0.id === 'kosdoor' ? { ...s0, label: E.kosHouse(S().g!).name } : s0
  play('tap'); const g = S().g!, items = s.actions.map(a => ACT[a]?.(s, g)).filter((i): i is Item => !!i)
  if (items.length === 1 && !items[0].disabled) { items[0].run(); return }
  S().set({ menu: { x, y, title: s.label, items } })
}
export function serve(where: E.Eatery, id: string) {
  const g = S().g!, f = C.economy[where].find(x => x.id === id)!; if (Q.menahan(g) || g.money < f.cost || (f.item && !(g.bag[f.item] > 0))) return
  if (f.cost) play('coin'); setTimeout(() => play(/teh|kopi|air|jus|susu|es |minum|latte|cokelat/i.test(f.name) ? 'sruput' : 'gelas'), f.cost ? 450 : 0); S().open(null)
  // the meal counts right away: walking off or opening the phone halfway must not leave anyone hungry
  S().mut(x => { E.eat(x, where, id) }); if (where === 'food') stage!.eatAt(() => {}); else stage!.emote('happy', 1.4, 'happy')
}
