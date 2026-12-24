import * as T from 'three'
import { Shape } from './models'
// A riverside bandstand. One merged scenery draw, one painted dance floor.
export function park(scene: T.Scene) {
  const b = new Shape()
  b.box('#22475e', 0, -0.27, 0, 100, 0.3, 90)
  for (let i = 0; i < 150; i++)
    b.box(
      i % 2 ? '#3e7e9c' : '#6fb8c1',
      Math.sin(i * 27) * 22,
      -0.1,
      Math.cos(i * 8) * 15,
      1.6,
      0.01,
      0.08,
    )
  b.box('#5b4060', 0, -0.32, 0, 26, 0.58, 18)
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 5; i++) {
      const x = i * 2.45
      b.tube('#78505b', x, 0.32, 8.65 * s, 0.29, 0.96)
      b.tube('#fff3b8', x, 0.84, 8.65 * s, 0.31, 0.17)
    }
    b.box('#e49a72', 0, 0.44, s * 8.67, 24.7, 0.13, 0.12)
    for (let i = -3; i <= 3; i++) {
      const x = 13.5 * s,
        z = i * 3
      b.tube('#3a6967', x, 0.05, z, 2.85, 0.58)
      b.tube('#894b4f', x, 1, z, 0.4, 2)
      for (let j = 0; j < 3; j++)
        b.tube(
          i % 2 ? '#36ca96' : '#74dc8d',
          x,
          1.65 + j * 0.83,
          z,
          2.9 - j * 0.56,
          2.6 - j * 0.45,
          2.9 - j * 0.56,
          0,
          0,
          0.05,
        )
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * 3.2,
        z = -11
      b.tube('#774663', x, 1, z, 0.23, 2)
      b.tube(i % 2 ? '#f65a84' : '#ffb833', x, 2, z, 3.4, 1.23, 3.4, 0, 0, 0.08)
      b.ball('#fff3b0', x, 2.72, z, 0.32)
    }
  }
  const mesh = new T.Mesh(b.build(), new T.MeshLambertMaterial({ vertexColors: true }))
  scene.add(mesh)
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 1024
  const ctx = c.getContext('2d')!
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = ['#604863', '#695169', '#634663', '#764e68'][i % 4]
    ctx.fillRect(i * 32, 0, 32, 1024)
    ctx.fillStyle = '#432e4e'
    ctx.fillRect(i * 32, 0, 2, 1024)
  }
  ctx.translate(768, 512)
  for (let i = 0; i < 36; i++) {
    ctx.rotate(Math.PI / 18)
    ctx.fillStyle = '#ffca8325'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(-28, 600)
    ctx.lineTo(28, 600)
    ctx.fill()
  }
  ctx.lineWidth = 6
  ctx.strokeStyle = '#ffdb9990'
  ctx.beginPath()
  ctx.roundRect(-630, -395, 1260, 790, 52)
  ctx.stroke()
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  const ground = new T.Mesh(new T.PlaneGeometry(26, 18), new T.MeshBasicMaterial({ map: tex }))
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  return { ground, mesh }
}
