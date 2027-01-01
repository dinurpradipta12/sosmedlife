/** Visiting a friend's plot. The server keeps one small copy of the layout per player: which things stand where, never money, name or anything else from the save. */
const bulat = (v, m) => (Number.isFinite(v) ? Math.round(Math.max(-m, Math.min(m, v)) * 100) / 100 : 0), ID = /^[a-z_]{2,14}$/, bil = v => Number.isInteger(v) && v >= 0 && v < 1e9
export const BESAR = 9000
/** Only known shapes get through: lists of [id, number, x, z, ...]. Null when it is not a layout at all. */
export function petak(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.at) || !Array.isArray(d.kebun)) return null
  const at = d.at.slice(0, 70).filter(t => Array.isArray(t) && typeof t[0] === 'string' && ID.test(t[0]) && bil(t[1])).map(t => [t[0], t[1], bulat(t[2], 11), bulat(t[3], 7.5), [0, 90, 180, 270].includes(t[4]) ? t[4] : 0])
  const kebun = d.kebun.slice(0, 30).filter(t => Array.isArray(t) && typeof t[0] === 'string' && ID.test(t[0]) && bil(t[1])).map(t => [t[0], t[1], bulat(t[2], 11), bulat(t[3], 7.5), [0, 1, 2, 3].includes(t[4]) ? t[4] : 0, t[5] ? 1 : 0])
  return { at, kebun }
}
