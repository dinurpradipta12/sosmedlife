import * as THREE from 'three'
/** The "go here" sign: a golden cut gem with the interface's dark outline, a soft halo and slowly turning rays. */
export function beacon(): THREE.Group {
  const root = new THREE.Group(), gem = new THREE.Group(), shape = new THREE.OctahedronGeometry(0.15, 0).scale(0.92, 1.4, 0.92).toNonIndexed(), n = shape.getAttribute('position').count, col = new Float32Array(n * 3), tones = ['#ffd766', '#ffb84d', '#fff0a8', '#ffc75a', '#f59a3c', '#e8822f', '#ffb04a', '#f28f38'].map(c => new THREE.Color(c))
  for (let i = 0; i < n; i++) tones[Math.floor(i / 3) % 8].toArray(col, i * 3); shape.setAttribute('color', new THREE.BufferAttribute(col, 3))
  gem.add(new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true })), new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0).scale(1.12, 1.62, 1.12), new THREE.MeshBasicMaterial({ color: '#5a3a2c', side: THREE.BackSide, fog: false, transparent: true })))
  const pic = (draw: (c: CanvasRenderingContext2D) => void) => { const e = document.createElement('canvas'); e.width = e.height = 256; const c = e.getContext('2d')!; c.translate(128, 128); draw(c); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return t }
  const sprite = (map: THREE.Texture, size: number, opacity: number) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity, depthWrite: false, fog: false })); s.scale.setScalar(size); s.renderOrder = -1; return s }
  const halo = sprite(pic(c => { const g = c.createRadialGradient(0, 0, 10, 0, 0, 126); g.addColorStop(0, 'rgba(255,250,214,.95)'); g.addColorStop(0.4, 'rgba(255,226,130,.5)'); g.addColorStop(1, 'rgba(255,214,110,0)'); c.fillStyle = g; c.fillRect(-128, -128, 256, 256) }), 0.95, 0.9)
  const rays = sprite(pic(c => { for (let i = 0; i < 10; i++) { c.rotate(Math.PI / 5); const l = i % 2 ? 118 : 92, g = c.createLinearGradient(0, 0, 0, -l); g.addColorStop(0.25, 'rgba(255,240,170,.95)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-9, -30); c.lineTo(0, -l); c.lineTo(9, -30); c.fill() } }), 1.05, 0.85)
  gem.children[1].renderOrder = 1; gem.children[0].renderOrder = 2
  root.add(halo, rays, gem); root.userData.spin = (t: number) => { gem.rotation.y = t * 1.5; rays.material.rotation = t * 0.35; halo.scale.setScalar(0.95 + Math.sin(t * 3) * 0.12) }
  return root
}
