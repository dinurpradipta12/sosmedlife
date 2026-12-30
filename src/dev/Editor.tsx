import { useEffect, useState } from 'react'
import { applyFile, C, crossCheck, RAW } from '../core/content'
import { files, type FileName } from '../core/schema'
/** Development-only content editor (#editor). Edit JSON, validate against the game schemas, then save to disk. */
export default function Editor() {
  const names = Object.keys(files) as FileName[], [f, setF] = useState<FileName>('tasks'), [t, setT] = useState(''), [e, setE] = useState<string[]>([]), [ok, setOk] = useState('')
  useEffect(() => { setT(JSON.stringify(RAW[f], null, 2)); setE([]); setOk('') }, [f])
  const check = (): unknown | null => { let d: unknown; try { d = JSON.parse(t) } catch (x) { setE([(x as Error).message]); return null } const old = C[f], errs = applyFile(f, d); const all = errs.length ? errs : crossCheck(); if (all.length) (C as Record<string, unknown>)[f] = old; setE(all); setOk(all.length ? '' : 'Valid dan sudah dipakai di sesi ini'); return all.length ? null : d }
  const save = async () => { const d = check(); if (!d) return; const r = await fetch('/__content/' + f, { method: 'POST', body: JSON.stringify(d) }); if (r.ok) { RAW[f] = d; setOk(`Tersimpan ke src/content/${f}.json`) } else setE([await r.text()]) }
  return <div className="editor"><aside><h1>Editor konten</h1>{names.map(n => <button key={n} aria-current={n === f} onClick={() => setF(n)}>{n}.json</button>)}<a href="#">Kembali ke game</a></aside><main><textarea spellCheck={false} aria-label={`Isi ${f}.json`} value={t} onChange={x => { setT(x.target.value); setOk('') }} /><footer><button className="btn" onClick={check}>Periksa</button><button className="btn main" onClick={() => void save()}>Simpan ke berkas</button><span role="status">{ok}</span></footer>{e.length > 0 && <ul className="errs">{e.slice(0, 12).map((x, i) => <li key={i}>{x}</li>)}</ul>}</main></div>
}
