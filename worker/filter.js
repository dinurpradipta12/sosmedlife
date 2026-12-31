/** Keeps the shared room friendly: no insults, no slurs, no links, no phone numbers. It will never catch everything, so players can also mute and report. */
const BAD = 'anjeng asu bangsat bajingan keparat kontol kntl memek mmk ngentot ngewe entot jembut pepek itil peler titit tolol goblok goblog gblk idiot bego bacot jancok jancuk kampret tai lonte pelacur perek jablay sundal bencong banci maho kafir cokin sange colmek coli bokep porno seks sex vcs openbo judol gacor maxwin togel fuck fck shit bitch cunt dick cock pussy nigger nigga faggot whore slut porn rape retard'.split(' ')
const SUFFIX = '(?:nya|mu|ku|lu|lo|loe|lah|deh|banget|in|an|er|ing|s)?', LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' }
const squeeze = s => s.replace(/(.)\1+/g, '$1'), RX = new RegExp('^(?:' + [...new Set(BAD.map(squeeze))].join('|') + ')' + SUFFIX + '$')
const plain = s => s.normalize('NFKD').replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, '').toLowerCase()
export function rude(text) {
  const t = plain(text), words = t.split(/[\s,.;:?"'()\-_/\\*~]+/).filter(Boolean), hit = w => { const a = squeeze(w.replace(/[^a-z]/g, '')), b = squeeze([...w].map(c => LEET[c] ?? c).join('').replace(/[^a-z]/g, '')); return RX.test(a) || RX.test(b) }
  if (words.some(hit)) return true
  // letters spelled out one by one, or cut up with dots
  let run = ''; for (const w of [...words, '--']) { if (w.length === 1) run += w; else { if (run.length > 2 && hit(run)) return true; run = '' } } return t.split(/\s+/).some(w => /[.\-_*]/.test(w) && hit(w.replace(/[^a-z0-9@$!]/g, '')))
}
export const digits = text => plain(text).replace(/\D/g, '').length
export function personal(text) { const t = plain(text); return /https?:|www\.|\b[a-z0-9-]{2,}\.(?:com|id|net|org|me|co|io|gg|ly|xyz|site|link|app|shop|online|tv|cc)\b|[\w.]+@\w+|(?:^|\s)@[\w.]{3,}|\bt\.me\b|\bwa\.me\b/.test(t) || digits(t.replace(/\b\d{1,2}[.:]\d{2}\b/g, '')) >= 7 }
export const tidy = (v, n) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '')
/** Null when the message may be shown, otherwise the reason. */
export const refuse = text => (rude(text) ? 'kasar' : personal(text) ? 'pribadi' : null)
