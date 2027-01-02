/** What furniture can do besides standing there: things to watch, play, sit on, put other things on, and walk through. */
export type Guna = 'tv' | 'konsol' | 'duduk' | 'lagu' | 'gitar' | 'cermin' | 'ikan' | 'kulkas' | 'makan'
export const GUNA: Record<string, { guna: Guna; /** Where you sit, in the thing's own space. */ duduk?: [number, number] }> = {
  meja_makan: { guna: 'makan' },
  tv_tabung: { guna: 'tv' }, tv_pintar: { guna: 'tv' }, tv_dinding: { guna: 'tv' }, konsol: { guna: 'konsol' }, speaker: { guna: 'lagu' }, gitar: { guna: 'gitar' }, cermin: { guna: 'cermin' }, akuarium: { guna: 'ikan' }, fridge: { guna: 'kulkas' }, fridge_mini: { guna: 'kulkas' },
  sofa: { guna: 'duduk', duduk: [0, 0.1] }, sofa_tunggal: { guna: 'duduk', duduk: [0, 0.1] }, beanbag: { guna: 'duduk', duduk: [0, 0.19] }, pouf: { guna: 'duduk', duduk: [0, 0.08] }, stool: { guna: 'duduk', duduk: [0, 0] } }
/** Small enough to stand on a table, and the tables that carry them. */
export const ATAS = new Set(['tv_tabung', 'tv_pintar', 'konsol', 'speaker', 'lamp_table', 'akuarium']), MEJA = new Set(['meja_tv', 'kabinet_tv', 'nakas', 'laci', 'meja_makan', 'coffee_table', 'stool'])
/** Tables whose footprint is more than the top: half width, half depth and height of the top itself. */
export const MUKA: Record<string, [number, number, number]> = { meja_makan: [0.6, 0.33, 0.56] }
/** The chairs that come with the dining table, as steps from its middle. */
export const KURSI_MAKAN = 0.47
/** Dividers with a doorway: the solid parts left and right of it, as [centre, half width]. */
export const CELAH: Record<string, [number, number][]> = { sekat_lengkung: [[-0.62, 0.13], [0.62, 0.13]] }
/** The glass of each television, in its own space: width, height, centre height, and how far forward. */
export const LAYAR: Record<string, [w: number, h: number, y: number, z: number]> = { tv_tabung: [0.4, 0.3, 0.255, 0.187], tv_pintar: [0.96, 0.54, 0.365, 0.034], tv_dinding: [1.1, 0.62, 0, 0.062] }
export const guna = (id: string) => GUNA[id]?.guna
