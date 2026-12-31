/** Is this save something the game itself could have produced? Generous on purpose: an honest player must never be turned away. */
import chapters from '../src/content/chapters.json'
import levels from '../src/content/levels.json'
const CAP = Object.fromEntries((Array.isArray(chapters) ? chapters : chapters.chapters).map(c => [c.id, c.levelCap])), need = lv => Math.round(levels.base * levels.growth ** (lv - 1) + levels.linear * (lv - 1)), TOTAL = [0, 0]; for (let l = 1; l < levels.max; l++) TOTAL[l + 1] = TOTAL[l] + need(l)
const num = v => typeof v === 'number' && Number.isFinite(v)
export function plausible(s) {
  if (!s || !num(s.level) || !num(s.xp) || !num(s.money) || !num(s.minutes) || !num(s.chapter) || s.minutes < 0 || s.minutes > 1e8) return false
  const cap = CAP[s.chapter], day = Math.floor(s.minutes / 1440) + 1; if (!cap || !Number.isInteger(s.level) || s.level < 1 || s.level > cap || s.xp < 0 || s.xp > need(s.level) + 5000) return false
  // no day of play earns more than this, and no purse fills faster than this
  return TOTAL[s.level] + s.xp <= 2500 + day * (1200 + 40 * s.level) && s.money <= 5e6 + day * 25e6
}
