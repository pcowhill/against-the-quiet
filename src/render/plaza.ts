import * as T from 'three'
import { Shape } from './models'

function pavement(night: boolean) {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1536
  const g = c.getContext('2d')!
  g.scale(64, 64)
  g.translate(16, 12)
  g.fillStyle = night ? '#343558' : '#555477'
  g.fillRect(-16, -12, 32, 24)
  for (let i = -16; i < 16; i += 2)
    for (let j = -12; j < 12; j += 2) {
      g.fillStyle = ['#ffffff05', '#ffffff0c', '#1010330c', '#ffffff0a'][
        Math.abs((i * 11 + j * 7) / 2) % 4
      ]
      g.fillRect(i + 0.015, j + 0.015, 1.97, 1.97)
      g.fillStyle = '#10083224'
      g.fillRect(i + 0.08, j + 0.08, 0.05, 0.05)
    }
  const light = night ? '#42dafe' : '#ffce8c'
  g.lineWidth = 0.068
  g.strokeStyle = light + '77'
  g.beginPath()
  g.roundRect(-10.7, -7.35, 21.4, 14.7, 0.65)
  g.stroke()
  g.lineWidth = 0.11
  for (const radius of [2.55, 2.8, 5.5]) {
    g.beginPath()
    g.setLineDash(radius === 5.5 ? [0.16, 0.36] : [])
    g.strokeStyle = light + '48'
    g.arc(0, 0, radius, 0, Math.PI * 2)
    g.stroke()
  }
  g.fillStyle = light + '44'
  g.fill(new Path2D('M.1 -1.89 L-1.25 .2 L-.2 .2 L-.8 1.93 L1.28 -.22 L.18 -.22 L1.15 -1.89Z'))
  for (const s of [-1, 1]) {
    g.fillStyle = '#22213b'
    g.fillRect(s === 1 ? 12 : -16, -12, 4, 24)
    g.fillRect(-16, s === 1 ? 9 : -12, 32, 3)
    for (let i = -6; i < 7; i++) {
      g.fillStyle = '#fff6ef99'
      g.fillRect(s * 13 - 1, i * 0.53, 2, 0.25)
      g.fillRect(i * 0.53, s * 10 - 0.95, 0.25, 1.9)
      if (Math.abs(i) > 2) {
        g.fillStyle = '#ffc854'
        g.fillRect(s * 14.6, i * 2, 0.09, 1)
        g.fillRect(i * 2, s * 10.6, 1, 0.09)
      }
    }
  }
  // Bake pools of light, cast shadows and road wear once, even on low quality.
  function lightPool(x: number, y: number, r: number, color: string) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, color)
    grad.addColorStop(1, 'transparent')
    g.fillStyle = grad
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  lightPool(-1, -1, 13, night ? '#22a2cb66' : '#ffbd854d')
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      lightPool(11.7 * s, 3.6 * t, 4, night ? '#23ebff92' : '#ffae5599')
      lightPool(5 * s, 8.2 * t, 3, night ? '#ff28cd72' : '#ee648659')
      g.fillStyle = '#140e314f'
      for (const [x, z] of [
        [s * 11.6, t * 5.8],
        [s * 7.7, t * 8.5],
      ]) {
        g.beginPath()
        g.ellipse(x + 1, z + 0.4, 2.35, 1.3, 0.42, 0, Math.PI * 2)
        g.fill()
      }
      g.fillRect(s * 4.76 - 0.8, t * 8.38 - 0.22, 2.15, 1.27)
      for (let i = 0; i < 33; i++) {
        const x = s * (7 + Math.cos(i * 14) * 2.2),
          z = t * (6.7 + Math.sin(i * 4) * 1.5)
        g.fillStyle = night ? '#ee71b68a' : '#ffb34b90'
        g.beginPath()
        g.ellipse(x, z, 0.11, 0.048, i * 0.64, 0, Math.PI * 2)
        g.fill()
      }
    }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function plaza(scene: T.Scene, night: boolean) {
  const ground = new T.Mesh(
    new T.PlaneGeometry(32, 24),
    new T.MeshBasicMaterial({ map: pavement(night) }),
  )
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  const b = new Shape()
  b.box('#292941', 0, -0.14, 0, 130, 0.2, 95)
  const accent = night ? '#1ccfe7' : '#ff9e46'
  const metal = '#292644'
  for (const s of [-1, 1]) {
    // Storefronts, canopies and roof signs
    if (s === 1)
      for (let i = -4; i <= 4; i++) {
        const x = i * 5
        const c = ['#463964', '#90517d', '#3a4770', '#507792'][(i + 4) & 3]
        const h = 2.5 + ((i + 4) % 3)
        b.box(c, x, h / 2, -13, 4.96, h, 3.9)
        b.box(metal, x, h, -13, 5, 0.16, 4.15)
        b.box('#342b56', x, 1, -10.99, 4.6, 1.95, 0.1)
        for (let j = -2; j <= 2; j++)
          b.box(j % 2 ? accent : '#ffc6a5', x + j * 0.91, 1.22, -10.9, 0.81, 1.16, 0.04)
        for (let j = -4; j <= 4; j++)
          b.box(
            j % 2 ? '#ffe4bd' : night ? '#fe447c' : '#f84e3b',
            x + j * 0.52,
            2.1,
            -10.61,
            0.52,
            0.15,
            1.15,
            0,
            0.25,
          )
        if (s === 1) b.box(accent, x, h + 0.2, -11.43, 3.6, 0.22, 0.23)
      }
    for (let j = -4; j <= 4; j++) {
      const z = j * 4
      b.box(metal, s * 17, 1, z, 4, 2, 3.96)
      b.box(j % 2 ? '#5f5782' : '#443569', s * 17, 2, z, 4.2, 0.25, 4)
      b.box(accent, s * 15, 1.8, z, 0.26, 0.16, 3.55)
      b.box(metal, s * 15, 2.18, z, 0.12, 0.25, 4)
      if (j % 2) {
        b.box('#333253', s * 16.75, 2.32, z, 1.9, 0.47, 1.5)
        b.tube('#221f40', s * 16.75, 2.59, z, 1.27, 0.12)
        for (let k = -2; k < 3; k++) b.box('#646087', s * 16.75 + k * 0.22, 2.69, z, 0.062, 0.06, 1.17)
      } else {
        b.box('#232144', s * 16.75, 2.21, z, 2.3, 0.16, 2.9)
        for (const a of [-1, 1]) b.box('#5087a5', s * 16.75, 2.32, z + a * 0.67, 2.13, 0.1, 1.19)
      }
    }
    for (const t of [-1, 1]) {
      // Compact cars parked beside the stage.
      const ax = s * 13.58,
        az = t * 6.4,
        paint = t === s ? '#fe6354' : '#44bccc'
      b.box(paint, ax, 0.55, az, 1.45, 0.72, 3.15)
      b.box('#222039', ax, 1, az, 1.36, 0.66, 1.99)
      b.box('#524c7b', ax, 1.14, az + 0.83, 1.27, 0.53, 0.56, 0, 0.36)
      b.box(paint, ax, 1.37, az, 1.35, 0.15, 1.53)
      for (const a of [-1, 1]) {
        b.box('#fff7ac', ax + a * 0.51, 0.71, az + 1.58, 0.32, 0.22, 0.04)
        b.box('#ff4b5b', ax + a * 0.52, 0.71, az - 1.58, 0.28, 0.22, 0.04)
        for (const k of [-1, 1]) b.ball('#242039', ax + a * 0.68, 0.35, az + k * 1.03, 0.31, 0.7, 0.7)
      }
      for (let j = 0; j < 2; j++) {
        const x = s * (j ? 7.7 : 11.58),
          z = t * (j ? 8.48 : 5.8)
        b.box('#3a3353', x, 0.28, z, j ? 3.3 : 1, 0.56, j ? 1 : 3.3)
        b.box('#897e9c', x, 0.57, z, j ? 3.45 : 1.12, 0.12, j ? 1.12 : 3.45)
        for (const k of [-1, 0, 1]) {
          b.ball(
            night ? '#177492' : '#269778',
            x + (j ? k : 0),
            0.78,
            z + (j ? 0 : k),
            1.42,
            0.88,
            1.25,
            0,
            0,
          )
        }
        b.tube('#613740', x, 1.45, z, 0.29, 2)
        for (const k of [-1, 1, 0])
          b.ball(
            (night ? ['#8c3a77', '#bd4678', '#f5699c'] : ['#dd5130', '#f38b30', '#ffc443'])[k + 1],
            x + k * 0.49,
            2.83 + (k === 0 ? 0.64 : 0),
            z + k * 0.16,
            1.94,
            2.05,
            1.95,
            k,
            0,
          )
      }
      const x = s * 11.68,
        z = t * 3.59
      b.tube(metal, x, 1.65, z, 0.105, 3.3)
      b.tube('#ffeda6', x, 3.2, z, 0.48, 0.62, 0.48, 0, 0, 0.78)
      b.tube(metal, x, 3.55, z, 0.61, 0.22, 0.61, 0, 0, 0)
      // PA cabinets
      for (const k of [0, 1]) {
        const px = s * (4.2 + 1.12 * k),
          pz = t * 8.38
        b.box(metal, px, 0.71, pz, 1.07, 1.42, 0.82)
        b.box('#51415c', px, 0.71, pz, 1.01, 1.34, 0.85)
        for (const h of [0.49, 1.12]) {
          const size = h < 1 ? 0.75 : 0.35
          b.tube('#17162e', px, h, pz + 0.425, size, 0.08, size, 0, Math.PI / 2)
          b.tube(accent, px, h, pz + 0.48, size * 0.42, 0.06, size * 0.42, 0, Math.PI / 2)
        }
      }
    }
  }
  scene.add(new T.Mesh(b.build(), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })))
}
