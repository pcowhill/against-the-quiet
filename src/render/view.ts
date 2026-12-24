import { park } from './park'
import * as T from 'three'
import { roles, roster, type Role } from '../game/content'
import { foes, type Species } from '../game/waves'
import { Game } from '../game/simulation'
import { musician, shadow } from './models'
import { plaza } from './plaza'

class Batch {
  mesh: T.InstancedMesh
  private temp = new T.Object3D()
  private color = new T.Color()
  constructor(scene: T.Scene, geometry: T.BufferGeometry, lit = false, opacity = 1, max = 512) {
    const material = lit
      ? new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
      : new T.MeshBasicMaterial({
          transparent: opacity < 1,
          opacity,
          depthWrite: opacity === 1,
          side: T.DoubleSide,
        })
    this.mesh = new T.InstancedMesh(geometry, material, max)
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.count = 0
    scene.add(this.mesh)
  }
  add(
    x: number,
    y: number,
    z: number,
    color: string,
    w: number,
    h = w,
    d = w,
    ry = 0,
    rz = 0,
    rx = 0,
    brightness = 1,
  ) {
    const m = this.mesh,
      i = m.count
    if (i >= m.instanceMatrix.count) return
    this.temp.position.set(x, y, z)
    this.temp.scale.set(w, h, d)
    this.temp.rotation.set(rx, ry, rz, 'YXZ')
    this.temp.updateMatrix()
    m.setMatrixAt(i, this.temp.matrix)
    m.setColorAt(i, this.color.set(color).multiplyScalar(brightness))
    m.count++
  }
  flush() {
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}
export class View {
  private scene = new T.Scene()
  private camera = new T.OrthographicCamera(-16, 16, 9, -9, 0.1, 100)
  private webgl: T.WebGLRenderer
  private band: Partial<Record<Role, T.Mesh>> = {}
  private boxes = new Batch(this.scene, new T.BoxGeometry())
  private spheres = new Batch(this.scene, new T.IcosahedronGeometry(0.5, 1))
  private rings = new Batch(
    this.scene,
    new T.RingGeometry(0.94, 1, 64).rotateX(-Math.PI / 2),
    false,
    0.82,
  )
  private shadows = new Batch(
    this.scene,
    new T.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2),
    false,
    0.44,
  )
  private glow = new Batch(this.scene, new T.CircleGeometry(0.5, 18).rotateX(-Math.PI / 2), false, 0.19)
  private enemies: Record<Species, Batch> = {
    imp: new Batch(this.scene, shadow('imp'), true),
    bomb: new Batch(this.scene, shadow('bomb'), true),
    tank: new Batch(this.scene, shadow('tank'), true),
  }
  private groups = [
    ...Object.values(this.enemies),
    this.boxes,
    this.spheres,
    this.rings,
    this.shadows,
    this.glow,
  ]
  private venue?: ReturnType<typeof park>
  private high: boolean
  private sky = new T.HemisphereLight(0xfff4fb, 0xd8bcff, 2)
  private observer: ResizeObserver
  constructor(
    private canvas: HTMLCanvasElement,
    private game: Game,
  ) {
    this.high = game.options.quality === 'High'
    this.webgl = new T.WebGLRenderer({
      canvas,
      antialias: this.high,
      powerPreference: this.high ? 'high-performance' : 'low-power',
    })
    this.webgl.setClearColor('#24223f')
    this.webgl.setPixelRatio(Math.min(devicePixelRatio, this.high ? 1.8 : 1))
    this.scene.add(this.sky)
    const sun = new T.DirectionalLight(0xffe8c9, 2.1)
    sun.position.set(-5, 10, 4)
    this.scene.add(sun)
    if (game.territory) this.venue = park(this.scene)
    else plaza(this.scene, game.stats.mission === 1)
    for (const role of roles) {
      const id = game.save.band[role]
      if (!id) continue
      const mesh = new T.Mesh(
        musician(role, id),
        new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      )
      this.band[role] = mesh
      this.scene.add(mesh)
    }
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(canvas)
    this.resize()
  }
  resize = () => {
    const { clientWidth: w, clientHeight: h } = this.canvas
    this.webgl.setSize(w, h, false)
    const ratio = w / h
    const half = Math.max(9.9, 13 / ratio) / this.game.options.zoom
    Object.assign(this.camera, { left: -half * ratio, right: half * ratio, top: half, bottom: -half })
    this.camera.updateProjectionMatrix()
  }
  point(x: number, y: number) {
    const ray = new T.Raycaster(),
      rect = this.canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((x - rect.x) / rect.width) * 2 - 1, 1 - ((y - rect.y) / rect.height) * 2),
      this.camera,
    )
    return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -0.72), new T.Vector3())!
  }
  draw() {
    const g = this.game,
      t = g.time,
      { x, z } = g.lead,
      tilt = (g.options.angle * Math.PI) / 180
    const focus = Math.min(
      0.85,
      Math.max(0.19, (g.options.zoom - 1) * 1.45 + 0.27 + (g.options.angle - 48) * 0.006),
    )
    const cx = x * focus,
      cz = z * focus - (g.territory ? 0.76 : 0)
    this.camera.position.set(cx, 32 * Math.sin(tilt), cz + 32 * Math.cos(tilt))
    this.camera.lookAt(cx, 0, cz)
    for (const group of this.groups) group.mesh.count = 0
    const beat = Math.max(0, 1 - (g.beat - g.lastBeat) * 2.6)
    this.sky.intensity = 2 + beat * (g.stats.progress > 0.8 ? 0.65 : 0.23)
    if (this.high) {
      for (let i = 0; i < 56; i++) {
        const f = (t * 0.36 + i * 0.57) % 1
        const x = Math.sin(i * 3.62) * 12 + f,
          z = Math.sin(i * 1.28) * 9
        this.spheres.add(x, 2.7 * f, z, i % 2 ? '#ffc17e' : '#ffdcee', Math.sin(f * Math.PI) * 0.074)
      }
    }
    const finale = g.localBeat >= g.song.sections.at(-1)!.beat
    if (this.venue) {
      const energy = g.stats.progress
      this.venue.ground.material.color.setRGB(
        0.36 + energy * 0.69,
        0.44 + energy * 0.62,
        0.69 + energy * 0.38,
      )
      this.venue.mesh.material.color.setRGB(
        0.27 + energy * 0.9,
        0.36 + energy * 0.75,
        0.55 + energy * 0.6,
      )
      for (const s of g.sites) {
        const { x, z, charge } = s,
          on = charge === 1
        const active = on ? '#4effb5' : s.rift ? '#ff548f' : '#ffd539'
        const rift = g.sites[s.district]
        if (!s.rift) {
          const a = Math.atan2(rift.x - x, rift.z - z),
            d = Math.hypot(rift.x - x, rift.z - z)
          this.boxes.add(
            (x + rift.x) / 2,
            0.027,
            (z + rift.z) / 2,
            on ? '#79ffd2' : '#b8909b',
            0.09,
            0.032,
            d,
            a,
          )
          this.boxes.add(x, 0.65, z, '#24203a', 1, 1.3, 0.68)
          this.boxes.add(x, 1.3, z, active, 1, 0.11, 0.72)
          for (const y of [0.48, 0.99])
            this.spheres.add(
              x,
              y,
              z + 0.36,
              active,
              (y > 0.8 ? 0.29 : 0.57) * (1 + (on ? beat * 0.25 : 0)),
              y > 0.8 ? 0.29 : 0.57,
              0.16,
            )
        } else if (!on) {
          for (let i = 0; i < 6; i++) {
            const a = t * 1.8 + (i * Math.PI) / 3
            this.boxes.add(
              x + 0.52 * Math.sin(a),
              0.6 + 0.29 * Math.sin(t * 4 + i),
              z + 0.52 * Math.cos(a),
              '#270e37',
              0.35,
              1.3,
              0.35,
              a,
              0.47,
            )
          }
          this.spheres.add(x, 1.23, z, g.links(s) ? '#ff5283' : '#a884bd', 0.62 + 0.19 * beat)
        }
        this.glow.add(x, 0.041, z, active, on ? 7.4 : 3.6)
        this.rings.add(x, 0.06, z, active, on ? 2.5 : 1.85)
        if (!on) {
          this.boxes.add(x, 1.88, z, '#241731', 1.84, 0.16, 0.1)
          if (charge)
            this.boxes.add(x + 0.9 * (charge - 1), 1.9, z + 0.06, active, 1.8 * charge, 0.15, 0.12)
        }
      }
      if (g.danger) {
        const { x, z, at } = g.danger
        this.rings.add(x, 0.14, z, '#ff344e', 1.55)
        this.rings.add(x, 0.14, z, '#fff5d9', (1.55 * (at - t)) / 1.65)
        this.glow.add(x, 0.07, z, '#ff2b49', 3.1)
      }
      for (let i = -5; i <= 5; i++)
        this.spheres.add(i * 2.45, 1, -8.65, i % 2 ? '#ff7064' : '#ffef84', 0.26 + beat * 0.16)
    } else
      for (const s of [-1, 1])
        for (const a of [-1, 1]) {
          for (let k = 0; k < 2; k++) {
            const px = s * (4.2 + 1.12 * k)
            this.spheres.add(
              px,
              0.49,
              a * 8.38 + 0.51,
              finale ? '#ff538f' : '#ffdc78',
              0.32 + 0.21 * beat,
              0.32 + 0.21 * beat,
              0.13,
            )
          }
          this.glow.add(s * 11.68, 3.2, a * 3.59, '#fff7a2', 1 + beat * 0.54)
          this.glow.add(s * 4.7, 0.06, a * 8, finale ? '#ff479b' : '#ffa542', 3 + beat * 2)
          if (finale) this.rings.add(s * 4.7, 0.08, a * 8, '#fc658c', 2.7 - beat * 1.8)
        }
    for (const role of roles) {
      const mesh = this.band[role]
      if (!mesh) continue
      const p = g.position(role),
        jump = Math.max(0, 1 - (t - (g.lastNote[role] ?? -1)) * 6)
      const a = role === 'guitar' ? g.direction : role === 'bass' ? -0.34 : 0.3
      if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[0] = jump
      const star = g.playingSolo && role === g.performance.choice
      mesh.position.set(p.x, 0.04 + jump * (star ? 0.49 : 0.14), p.z)
      if (star) this.rings.add(p.x, 0.06, p.z, roster[role].color, 1.25 + jump * 0.65)
      if (role === 'guitar' && g.shield > 0) this.rings.add(p.x, 0.64, p.z, '#63ffb8', 1.35)

      mesh.rotation.set(
        role === 'drums' ? jump * 0.25 : role === 'keys' ? jump * 0.14 : 0,
        a,
        Math.sin(t * 7) * 0.04 + jump * 0.08,
        'YXZ',
      )
      mesh.scale.setScalar(role === 'guitar' ? 1.25 : 1.04)
      if (this.high) this.shadows.add(p.x + 0.51, 0.021, p.z + 0.27, '#100b27', 2.3, 1, 0.92, -0.4)
      this.shadows.add(p.x, 0.024, p.z, '#090920', 1.67, 1, 1.16)
      this.rings.add(
        p.x,
        0.05,
        p.z,
        g.playingSolo ? '#ff5522' : roster[role].color,
        role === 'guitar' ? 1.03 : 0.83,
      )
      if (jump > 0) this.glow.add(p.x, 0.032, p.z, roster[role].color, 2 + jump)
    }
    for (let i = 0; i < (!g.options.auto || g.input.aim ? 7 : 1); i++) {
      const l = 1.31 + i * 0.64
      this.spheres.add(
        x + Math.sin(g.direction) * l,
        0.5,
        z + Math.cos(g.direction) * l,
        '#fffeb1',
        i === 0 ? 0.26 : 0.11,
      )
    }
    for (const e of g.enemies) {
      const cfg = foes[e.kind],
        a = Math.atan2(x - e.x, z - e.z),
        r = cfg.radius
      const y = Math.abs(Math.sin(t * cfg.speed * 4 + e.id)) * 0.18
      this.enemies[e.kind].add(
        e.x,
        y,
        e.z,
        'white',
        1,
        1,
        1,
        a,
        Math.sin(t * 6 + e.id) * 0.11,
        0,
        e.flash > 0 ? 10 : 1.24,
      )
      this.shadows.add(e.x, 0.022, e.z, '#0b0924', r * 2.5, 1, r * 2)
      if (e.weak > 0) this.rings.add(e.x, 0.05, e.z, '#f173ff', r * 1.3)
      if (e.kind === 'bomb') this.glow.add(e.x, 0.04, e.z, '#ff5321', 1.75 + beat)
      if (e.hp < e.max || e.kind === 'tank') {
        const f = e.hp / e.max
        this.boxes.add(e.x, 2 * r + 0.95, e.z, '#26213c', 1, 0.085, 0.08)
        this.boxes.add(e.x + (f - 1) * 0.5, 2 * r + 0.96, e.z + 0.017, cfg.color, f, 0.092, 0.1)
      }
    }
    for (const b of g.bolts) {
      const a = Math.atan2(b.dx, b.dz),
        long = b.pierce > 1
      this.glow.add(b.x, 0.04, b.z, b.color, 1.52)
      this.spheres.add(b.x, 0.85, b.z, b.color, 0.42, 0.42, long ? 1.65 : 0.69, a)
      this.spheres.add(b.x, 0.98, b.z + 0.04, '#fffddd', 0.24, 0.25, 0.52, a)
      this.spheres.add(b.x - b.dx * 0.052, 0.8, b.z - b.dz * 0.052, b.color, 0.125)
      this.spheres.add(b.x - b.dx * 0.065, 0.75, b.z - b.dz * 0.065, '#fff9ae', 0.08)
      this.boxes.add(b.x - b.dx * 0.033, 0.84, b.z - b.dz * 0.033, b.color, 0.095, 0.11, 1.28, a)
      if (!long) this.boxes.add(b.x + 0.16, 1.12, b.z, b.color, 0.075, 0.61, 0.075)
    }
    for (const e of g.effects) {
      const u = (t - e.born) / 0.52,
        r = e.radius * (1 - (1 - u) ** 3)
      if (e.type === 'ring') {
        if (u < 0.81) this.rings.add(e.x, 0.15, e.z, e.color, r)
        if (u < 0.51) this.glow.add(e.x, 0.08, e.z, e.color, 2 * r)
        if (this.high) this.rings.add(e.x, 0.14, e.z, '#fff8de', r * 0.83)
      } else if (e.type === 'wave') {
        const half = g.save.band.bass === 'slap' ? 0.67 : 1.43
        for (let i = -8; i <= 8; i++) {
          const a = e.angle! + (half * i) / 8
          this.boxes.add(
            e.x + Math.sin(a) * r,
            0.32,
            e.z + Math.cos(a) * r,
            e.color,
            0.12 + (r * half) / 9,
            0.29 * (1 - u),
            0.13,
            a,
          )
        }
      } else if (e.type === 'heal') {
        const p = g.position('keys')
        const a = Math.atan2(x - p.x, z - p.z)
        this.boxes.add(
          (p.x + x) / 2,
          1.04,
          (p.z + z) / 2,
          e.color,
          0.18 * (1 - u),
          0.15,
          Math.hypot(x - p.x, z - p.z),
          a,
        )
        this.rings.add(x, 0.23, z, e.color, 1.6 * (1 - u))

        this.boxes.add(e.x + 0.8, 1 + u * 2, e.z, e.color, 0.53, 0.15, 0.16)
        this.boxes.add(e.x + 0.8, 1 + u * 2, e.z, e.color, 0.15, 0.55, 0.16)
      } else {
        if (e.type === 'burst') {
          this.spheres.add(e.x, 1 + u * 2, e.z, '#fff3ca', 0.32, 0.24, 0.18)
          this.boxes.add(e.x + 0.13, 1.32 + u * 2, e.z, '#fff3ca', 0.09, 0.67, 0.1)
          this.boxes.add(e.x + 0.25, 1.58 + u * 2, e.z, '#fff3ca', 0.28, 0.15, 0.1, 0, -0.38)
        }
        for (let i = 0; i < (this.high ? 13 : 6); i++) {
          const a = i * 2.4 + e.born,
            s = 0.26 * (1 - u)
          this.boxes.add(
            e.x + Math.sin(a) * r,
            0.62 + Math.sin(u * Math.PI) * (i % 4) * 0.49,
            e.z + Math.cos(a) * r,
            i % 3 ? e.color : '#fff6af',
            s,
            s * 1.9,
            s,
            a,
            a + t * 7,
          )
        }
      }
    }
    for (const group of this.groups) group.flush()
    this.webgl.render(this.scene, this.camera)
  }
  dispose() {
    this.observer.disconnect()
    this.scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose()
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        o.material.map?.dispose()
        o.material.dispose()
      }
    })
    this.webgl.dispose()
  }
}
