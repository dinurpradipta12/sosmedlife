/** Three cafes to work from: their fronts in town, the big windows, and what stands inside. */
import { at, awning, ball, box, cone, cyl, dome, gable, ring, slab } from './kit'
const GLOW = '#ffe2a0', INK = '#4a4350', WOOD = '#c98a4f', WOOD2 = '#a86f42', PALE = '#e8c99a', LEAF = ['#7db348', '#9bcc60', '#6fa65f', '#8fc06c'], BRICK = '#c67c62', BRICK2 = '#b56c55', WHITE = '#fffaf0', SEA = '#7fbfc6'
const pot = (x: number, y: number, z: number, s: number, c = '#d98a62', n = 7) => { cyl(x, y, z, 0.12 * s, 0.2 * s, c, 0.16 * s, 14); for (let k = 0; k < n; k++) ball(x + Math.sin(k * 2.4) * 0.13 * s, y + (0.28 + (k % 3) * 0.07) * s, z + Math.cos(k * 2.4) * 0.13 * s, 0.12 * s, LEAF[k % 4]) }
const bulbs = (x0: number, x1: number, y: number, z: number, n: number) => { for (let k = 0; k <= n; k++) { const t = k / n, d = Math.sin(t * Math.PI) * 0.16; ball(x0 + (x1 - x0) * t, y - d, z, 0.05, GLOW); if (k < n) { const u = (k + 0.5) / n; slab(x0 + (x1 - x0) * u, y + 0.04 - Math.sin(u * Math.PI) * 0.16, z, (x1 - x0) / n, 0.014, 0.014, INK) } } }
const pane = (x: number, y: number, z: number, w: number, h: number, c: string, nx: number, ny = 1, glow = GLOW) => { box(x, y, z, w, h, 0.08, c, 0.03); slab(x, y + 0.06, z + 0.03, w - 0.12, h - 0.12, 0.03, glow); for (let i = 1; i < nx; i++) slab(x - w / 2 + (w / nx) * i, y, z + 0.05, 0.045, h, 0.03, c); for (let j = 1; j < ny; j++) slab(x, y + (h / ny) * j, z + 0.05, w, 0.045, 0.03, c) }
/** The wide window: a frame only, the view is painted behind it. */
const jendela = (c: string, n: number, arch = false) => { const W = 6.3, H = 1.42; for (const y of [-0.05, H]) box(0, y, 0.03, W + 0.16, 0.08, 0.1, c, 0.02); for (let i = 0; i <= n; i++) box(-W / 2 + (W / n) * i, -0.03, 0.03, 0.07, H + 0.06, 0.08, c, 0.02); if (!arch) box(0, H * 0.72, 0.03, W, 0.045, 0.06, c, 0.01); box(0, -0.13, 0.1, W + 0.3, 0.06, 0.26, c, 0.02) }
const bar = (c: string, leg: string) => { box(0, 0.5, 0, 5.1, 0.058, 0.52, c, 0.02); for (const x of [-2.4, -0.8, 0.8, 2.4]) box(x, 0, 0, 0.07, 0.5, 0.4, leg, 0.02); for (const x of [-1.45, 0.75]) { cyl(x, 0.558, -0.14, 0.05, 0.02, INK, 0.05, 12); cyl(x, 0.57, -0.14, 0.012, 0.26, INK, 0.012, 8); cone(x, 0.78, -0.14, 0.1, 0.11, leg, 14); ball(x, 0.79, -0.14, 0.035, GLOW) } }
export const KAFE_PROPS: Record<string, () => void> = {
  kafe_kota_front: () => {
    // a narrow brick house with its workroom under the roof
    box(0, 0, 0, 3.9, 0.16, 2.9, '#d8cabd', 0.05); box(0, 0.1, -0.2, 3.6, 2.35, 2.4, BRICK, 0.06); for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) if ((i * 7 + j * 5) % 4 === 0) box(-1.5 + i * 0.6 + (j % 2) * 0.15, 0.3 + j * 0.3, 1.0, 0.28, 0.12, 0.03, BRICK2, 0.02)
    box(0, 2.4, -0.2, 3.8, 0.16, 2.6, INK, 0.03); box(0, 2.55, -0.25, 3.5, 1.6, 2.2, '#e9d8c6', 0.06); pane(0, 2.68, 0.86, 3.1, 1.3, INK, 5, 2); gable(0, 4.12, -0.25, 3.9, 1.0, 2.6, INK); pane(0, 4.24, 1.02, 0.7, 0.5, WHITE, 2); box(1.2, 4.2, -0.8, 0.4, 1.0, 0.4, BRICK2, 0.04)
    box(0, 0.1, 1.0, 0.98, 1.85, 0.1, INK, 0.03); slab(0, 0.2, 1.05, 0.78, 1.62, 0.03, GLOW); slab(0, 0.95, 1.07, 0.78, 0.05, 0.03, INK); ball(0.28, 0.9, 1.1, 0.045, '#f6cf78'); for (const s of [-1, 1]) { pane(s * 1.14, 0.62, 1.0, 1.02, 1.28, INK, 2, 2); box(s * 1.14, 0.42, 1.14, 1.02, 0.2, 0.26, WOOD2, 0.04); for (let k = 0; k < 5; k++) ball(s * 1.14 - 0.4 + k * 0.2, 0.68, 1.15, 0.11, LEAF[k % 4]) }
    awning(0, 2.1, 0.96, 3.5, '#4f7f7a'); bulbs(-1.7, 1.7, 2.62, 1.18, 9); box(0, 2.42, 1.12, 2.5, 0.06, 0.2, INK, 0.02)
    // a steel stair up the side and a terrace rail
    for (let k = 0; k < 6; k++) box(1.92, 0.3 + k * 0.36, 0.7 - k * 0.3, 0.3, 0.05, 0.26, '#6d6276', 0.01); pot(-1.72, 0.16, 1.32, 1.3, '#4f7f7a'); pot(1.72, 0.16, 1.32, 1.3, '#e3b05c')
  },
  kafe_taman_front: () => {
    // a white glasshouse full of leaves
    const G = '#cfe9df'; box(0, 0, 0, 4.0, 0.14, 2.6, '#dcd0c0', 0.05); box(0, 0.12, -0.1, 3.6, 0.55, 2.1, '#c6a27e', 0.05); box(0, 0.64, -0.1, 3.5, 1.4, 2.0, G, 0.04); gable(0, 2.02, -0.1, 3.8, 1.35, 2.2, G)
    for (let i = 0; i <= 6; i++) { const x = -1.8 + i * 0.6; if (Math.abs(x) > 0.5) slab(x, 0.62, 0.94, 0.05, 1.45, 0.05, WHITE) } for (const y of [0.62, 1.34, 2.02]) for (const s of [-1, 1]) slab(s * 1.17, y, 0.94, 1.3, 0.05, 0.06, WHITE); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { slab(s * 1.79, 0.62, -1.0 + k * 0.62, 0.05, 1.45, 0.05, WHITE) }
    gable(0, 2.0, 1.03, 3.86, 1.4, 0.05, WHITE); gable(0, 2.08, 1.06, 3.4, 1.2, 0.04, G); slab(0, 2.05, 1.08, 0.05, 1.25, 0.04, WHITE); for (const s of [-1, 1]) slab(s * 0.8, 2.05, 1.08, 0.05, 0.72, 0.04, WHITE)
    for (let k = 0; k < 15; k++) { const x = -1.6 + (k % 8) * 0.45; if (Math.abs(x) > 0.55) ball(x, 0.86 + (k % 3) * 0.16, 0.9, 0.17, LEAF[k % 4], 1, 1, 0.5) } for (let k = 0; k < 11; k++) ball(-1.75 + k * 0.35, 2.12 + Math.sin(k * 1.3) * 0.08 + (1.6 - Math.abs(-1.75 + k * 0.35)) * 0.03, 1.13, 0.13, LEAF[(k * 3) % 4]); for (const [x, y] of [[-1.5, 2.1], [-0.9, 2.2], [1.2, 2.16], [1.7, 2.08]]) ball(x, y, 1.24, 0.07, '#f7b7c0')
    box(0, 0.12, 0.98, 1.02, 1.88, 0.1, WHITE, 0.04); slab(0, 0.22, 1.03, 0.8, 1.66, 0.03, GLOW); slab(0, 0.95, 1.06, 0.8, 0.05, 0.03, WHITE); ball(0.29, 0.92, 1.09, 0.045, WOOD2); bulbs(-1.7, 1.7, 2.05, 1.3, 8)
    pot(-1.7, 0.14, 1.12, 1.5); pot(-1.2, 0.14, 1.2, 1.0, '#8fc3b4'); pot(1.7, 0.14, 1.12, 1.5); pot(1.25, 0.14, 1.2, 1.0, '#f0c36a')
  },
  kafe_pantai_front: () => {
    // a plank hut on low stilts under a thatched roof
    for (const x of [-1.6, 0, 1.6]) for (const z of [-1, 0.95]) cyl(x, 0, z, 0.09, 0.3, WOOD2, 0.09, 10); box(0, 0.2, 0.05, 3.8, 0.12, 2.7, PALE, 0.03); for (let k = 0; k < 9; k++) slab(-1.7 + k * 0.425, 0.32, 0.05, 0.02, 0.006, 2.6, WOOD); box(0, 0.05, 1.5, 1.1, 0.14, 0.34, PALE, 0.03)
    box(0, 0.3, -0.25, 3.3, 1.9, 1.9, '#f3f7f4', 0.04); for (let j = 0; j < 7; j++) slab(0, 0.5 + j * 0.25, 0.71, 3.28, 0.02, 0.02, '#cfe0de'); box(0, 0.3, 0.66, 3.34, 0.42, 0.12, SEA, 0.03)
    gable(0, 2.15, -0.1, 4.5, 1.25, 3.1, '#d9b36c'); for (let j = 0; j < 3; j++) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) ball(s * (0.75 + j * 0.65), 2.98 - j * 0.36, -1.5 + k * 0.47, 0.26, j % 2 ? '#cfa75e' : '#e2c07c', 0.4); gable(0, 2.18, 1.42, 3.7, 0.98, 0.06, '#f3f7f4')
    for (const s of [-1, 1]) { cyl(s * 1.75, 0.3, 1.3, 0.06, 1.95, WOOD2, 0.06, 10); pane(s * 1.05, 0.95, 0.72, 0.96, 0.95, WHITE, 2, 2); box(s * 1.05, 0.8, 0.86, 1.02, 0.08, 0.26, PALE, 0.02) }
    box(0, 0.3, 0.72, 0.92, 1.72, 0.1, SEA, 0.04); slab(0, 0.42, 0.78, 0.7, 1.46, 0.03, GLOW); ball(0.26, 1.05, 0.83, 0.045, '#f6cf78'); bulbs(-1.7, 1.7, 2.1, 1.42, 9)
    at(1.98, 0.02, 1.0, 0.2, () => { put2('#f08a76'); }); pot(-1.55, 0.32, 1.05, 1.1, SEA); ring(-1.42, 2.55, 1.5, 0.17, 0.05, '#e5675c', 0)
  },
  jendela_kota: () => jendela('#4a4350', 6), jendela_taman: () => { jendela(WHITE, 7, true); for (let k = 0; k < 22; k++) ball(-3.1 + k * 0.295, 1.44 + Math.sin(k * 1.7) * 0.05 - (k < 4 || k > 17 ? 0.14 : 0), 0.09, 0.1, LEAF[k % 4]) }, jendela_pantai: () => { jendela('#f3f7f4', 5); for (const x of [-3.0, 3.0]) { box(x, 0.0, 0.1, 0.34, 1.42, 0.05, '#f7e2b8', 0.03) } },
  bar_kota: () => bar('#9a6b4a', '#4a4350'), bar_taman: () => bar('#d9b07c', '#7f9d6e'), bar_pantai: () => bar('#e2c193', '#7fbfc6'),
  laptop_tamu: () => { box(0, 0, 0, 0.34, 0.016, 0.23, '#cfc8d6', 0.01); slab(0, 0.016, 0.0, 0.28, 0.004, 0.12, INK); at(0, 0.012, -0.12, 0, () => { box(0, 0, 0, 0.34, 0.22, 0.014, '#cfc8d6', 0.01); slab(0, 0.012, 0.009, 0.31, 0.19, 0.004, '#bfe3ee'); slab(-0.05, 0.12, 0.012, 0.16, 0.05, 0.003, WHITE); slab(0.03, 0.04, 0.012, 0.2, 0.05, 0.003, '#f7b8c4') }); cyl(0.26, 0, 0.02, 0.035, 0.08, WHITE, 0.042, 14); cyl(0.26, 0.074, 0.02, 0.036, 0.006, '#8a5a3f', 0.036, 14) },
  rak_tanaman: () => { for (const x of [-0.7, 0.7]) box(x, 0, 0, 0.06, 1.75, 0.34, WOOD2, 0.02); for (const [j, y] of [0.12, 0.66, 1.2, 1.72].entries()) { box(0, y, 0, 1.5, 0.05, 0.38, WOOD, 0.02); for (let k = 0; k < 4; k++) pot(-0.52 + k * 0.35, y + 0.05, 0, 0.78 + ((k + j) % 3) * 0.12, ['#d98a62', '#8fc3b4', '#f0c36a', '#fff1dc'][(k + j) % 4], 5) } },
  gantung_daun: () => { slab(0, -0.05, 0, 0.012, 0.3, 0.012, WOOD2); dome(0, -0.18, 0, 0.17, '#d98a62', -0.7); for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; for (let j = 0; j < 2 + (k % 3); j++) ball(Math.sin(a) * (0.14 + j * 0.02), -0.12 - j * 0.12, Math.cos(a) * (0.14 + j * 0.02), 0.075, LEAF[(k + j) % 4]) } ball(0, -0.08, 0, 0.17, LEAF[1], 0.6) }
}
/** A surfboard leaning by the door. */
function put2(c: string) { ball(0, 0.95, 0, 0.95, c, 1, 0.24, 0.05); slab(0, 0.12, 0.05, 0.03, 1.66, 0.008, WHITE); ball(0, 1.25, 0.03, 0.2, WHITE, 0.4, 0.8, 0.12) }
