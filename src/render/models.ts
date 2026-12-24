import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { roster, type Role, type Item } from '../game/content'
import type { Species } from '../game/waves'

// Combine a model's parts into one draw call. Colors are baked into vertex attributes.
export class Shape {
  private parts: T.BufferGeometry[] = []
  private add(
    geo: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo
    g.deleteAttribute('uv')
    g.scale(w, h, d).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z)
    const rgb = new T.Color(c),
      values = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < values.length; i += 3) rgb.toArray(values, i)
    g.setAttribute('color', new T.BufferAttribute(values, 3))
    this.parts.push(g)
  }
  box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    this.add(new T.BoxGeometry(), c, x, y, z, w, h, d, rz, rx, ry)
  }
  ball(c: string, x: number, y: number, z: number, w: number, h = w, d = w, rz = 0, detail = 1) {
    this.add(new T.IcosahedronGeometry(0.5, detail), c, x, y, z, w, h, d, rz)
  }
  tube(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d = w,
    rz = 0,
    rx = 0,
    top = 1,
  ) {
    this.add(new T.CylinderGeometry(top * 0.5, 0.5, 1, 12), c, x, y, z, w, h, d, rz, rx)
  }
  // Store a second pose only for moving parts, retaining a single draw per musician.
  private poses = new Map<T.BufferGeometry, T.Matrix4>()
  strike(dy: number, dx = 0, tilt = 0) {
    const part = this.parts.at(-1)!
    const pose = new T.Matrix4().makeRotationX(tilt)
    pose.setPosition(dx, dy + 0.48 * Math.sin(tilt), -0.88 * Math.sin(tilt))
    this.poses.set(part, pose)
  }
  build() {
    if (this.poses.size) {
      const result = mergeGeometries(this.parts)
      for (const [part, matrix] of this.poses) part.applyMatrix4(matrix)
      const pose = mergeGeometries(this.parts)
      result.morphAttributes.position = [pose.attributes.position as T.BufferAttribute]
      return result
    }

    return mergeGeometries(this.parts)
  }
}
const dark = '#201d39',
  white = '#fff6de',
  red = '#fa3038',
  gold = '#ffbb11'
export function musician(role: Role, id: Item) {
  const b = new Shape(),
    tint = roster[role].color
  const skin = { guitar: '#ffb477', keys: '#f5ba93', drums: '#bd6644', bass: '#9b4d3b' }[role]
  const hair = role === 'keys' ? '#29ab94' : dark
  for (const s of [-1, 1]) {
    b.box(dark, s * 0.18, 0.34, 0, 0.25, 0.5, 0.25, s * 0.24)
    b.box(role === 'guitar' ? red : tint, s * 0.23, 0.14, 0.06, 0.29, 0.18, 0.46)
    b.box(white, s * 0.23, 0.065, 0.08, 0.31, 0.09, 0.48)
  }
  b.tube(tint, 0, 0.71, 0, 0.64, 0.63, 0.52, 0, 0, 0.8)
  b.ball(tint, 0, 0.96, -0.12, 0.74, 0.4, 0.6)
  b.ball(hair, 0, 1.35, -0.065, 1.04, 1, 0.95)
  b.ball(skin, 0, 1.32, 0.12, 0.88, 0.78, 0.82)
  for (const s of [-1, 1]) {
    b.ball(skin, s * 0.425, 1.32, 0.12, 0.18, 0.23, 0.17)
    b.ball(dark, s * 0.18, 1.36, 0.49, 0.099, 0.19, 0.08)
    b.box(hair, s * 0.19, 1.49, 0.482, 0.18, 0.052, 0.05, s * 0.2)
    b.ball(white, s * 0.18, 1.4, 0.525, 0.04)
    b.tube(hair, s * 0.38, 1.41, 0.315, 0.25, 0.47, 0.24, s * 0.2, Math.PI, 0.03)
    b.tube(hair, s * 0.25, 1.58, 0.425, 0.26, 0.35, 0.19, 0.54, Math.PI, 0.02)
  }
  b.box(dark, 0, 1.17, 0.488, 0.15, 0.045, 0.035, 0.14)
  if (role === 'guitar') {
    b.ball(red, 0, 1.77, -0.04, 1.09, 0.63, 0.99)
    b.tube('#cc2038', 0, 1.68, -0.023, 1.05, 0.12, 1.02)
    b.ball(red, -0.11, 1.69, -0.53, 0.88, 0.105, 0.76)
    b.box(dark, 0, 1.69, 0.483, 0.36, 0.13, 0.04)
    b.box(red, 0, 1.68, 0.514, 0.33, 0.039, 0.03)
    b.tube(gold, 0, 2.075, -0.05, 0.13, 0.07)
  } else if (role === 'drums') {
    for (let i = 0; i < 7; i++) b.ball(hair, Math.sin(i) * 0.38, 1.72, Math.cos(i) * 0.35, 0.52)
    for (const s of [-1, 1]) b.ball(tint, s * 0.51, 1.4, 0, 0.24, 0.48, 0.48)
  } else if (role === 'keys') {
    b.ball(tint, 0, 1.81, 0, 1.12, 0.42, 1)
    b.ball(white, -0.3, 1.99, 0, 0.2)
  } else {
    b.tube(tint, 0, 1.7, -0.06, 1.18, 0.22)
    b.tube(tint, 0, 1.89, -0.06, 0.89, 0.29)
    b.box(dark, 0, 1.38, 0.46, 0.85, 0.22, 0.13)
  }
  for (const s of [-1, 1]) b.ball(tint, s * 0.32, 0.8, 0.17, 0.27, 0.5, 0.3, s * 0.36)
  if (role === 'guitar' || role === 'bass') {
    const body =
      id === 'electric'
        ? red
        : id === 'wire'
          ? '#9eaebe'
          : id === 'slap'
            ? '#00ffc4'
            : id === 'tele'
              ? '#fff1a9'
              : id === 'bass'
                ? tint
                : '#ff862a'
    const l = role === 'bass' ? 1.28 : 1
    b.box('#69372d', 0.38 * l, 0.82, 0.435, 1.2 * l, 0.145, 0.115, 0.38)
    b.box(body, 1 * l, 1.065, 0.435, 0.31, 0.23, 0.13, 0.38)
    if (id === 'wire') {
      b.tube('#8499ac', -0.24, 0.58, 0.45, 0.58, 0.3, 0.58, 0, Math.PI / 2)
      b.tube(white, -0.24, 0.58, 0.61, 0.5, 0.03, 0.5, 0, Math.PI / 2)
    } else {
      b.ball(body, -0.33, 0.55, 0.44, 0.66, 0.71, 0.32)
      b.ball(body, -0.04, 0.66, 0.44, 0.5, 0.54, 0.31)
      if (id === 'electric') b.box(white, -0.06, 0.62, 0.572, 0.48, 0.2, 0.06, 0.36)
      else b.ball(dark, -0.13, 0.62, 0.599, 0.217, 0.23, 0.032)
    }
    b.box(white, 0.29 * l, 0.79, 0.618, 1.35 * l, 0.025, 0.02, 0.38)
    b.ball(skin, 0.46, 0.86, 0.53, 0.22)
    b.ball(skin, -0.32, 0.71, 0.64, 0.215)
    b.strike(role === 'bass' ? -0.13 : -0.27, 0.07)
  } else if (role === 'drums') {
    for (const s of [-1, 1]) {
      b.tube('#cc4825', s * 0.25, 0.49, 0.51, 0.47, 0.47)
      b.tube(white, s * 0.25, 0.74, 0.51, 0.5, 0.06)
      b.box(gold, s * 0.32, 0.99, 0.48, 0.043, 0.65, 0.05, s * 0.53)
      b.strike(-0.09, 0, 1.12)
      b.ball(skin, s * 0.34, 0.88, 0.48, 0.2)
      b.strike(-0.09)
    }
    if (id === 'kit') {
      b.tube(tint, 0, 0.37, 0.78, 0.72, 0.45, 0.72, 0, Math.PI / 2)
      b.tube(white, 0, 0.37, 1.02, 0.63, 0.02, 0.63, 0, Math.PI / 2)
      b.tube(dark, -0.74, 0.58, 0.45, 0.06, 1.16)
      b.tube(gold, -0.74, 1.18, 0.45, 0.68, 0.09, 0.68, 0.1, 0, 0.2)
    }
  } else {
    b.box('#4e3c80', 0, 0.71, 0.5, 1.35, 0.19, 0.54)
    for (let i = -5; i <= 5; i++) {
      b.box(white, i * 0.109, 0.82, 0.53, 0.099, 0.056, 0.38)
      if (i % 3) b.box(dark, i * 0.109 - 0.05, 0.86, 0.45, 0.063, 0.04, 0.19)
    }
    for (const s of [-1, 1]) {
      b.ball(skin, s * 0.27, 1.01, 0.42, 0.19)
      b.strike(-0.12, 0.1)
    }
  }
  return b.build()
}
export function shadow(kind: Species) {
  const b = new Shape(),
    body = '#19152e'
  if (kind === 'tank') {
    b.box(body, 0, 0.74, 0, 1.44, 1.38, 1.12)
    b.box('#66429d', 0, 1.28, 0, 1.6, 0.48, 1.28)
    b.box('#b799e2', 0, 1.49, 0, 0.15, 0.2, 1.32)
    for (const s of [-1, 1]) {
      b.box('#442e72', s * 0.83, 0.75, 0, 0.48, 0.86, 1, s * 0.15)
      b.tube('#d7c8ff', s * 0.71, 1.64, 0, 0.34, 0.68, 0.34, -s * 0.48, 0, 0)
      b.box('#d870ff', s * 0.31, 0.94, 0.58, 0.42, 0.14, 0.06, s * 0.21)
    }
  } else {
    const bomb = kind === 'bomb'
    b.ball(body, 0, 0.56, 0, 1.04, 1.05, 1.04)
    for (const s of [-1, 1]) {
      if (!bomb) b.tube(body, s * 0.36, 0.99, 0, 0.38, 0.54, 0.35, -s * 0.35, 0, 0)
      b.ball(bomb ? '#ffff88' : '#ff287f', s * 0.188, 0.72, 0.46, 0.29, 0.14, 0.093, s * 0.38)
      b.ball(body, s * 0.24, 0.1, 0.04, 0.26, 0.21, 0.39)
    }
    if (bomb) {
      for (let i = 0; i < 8; i++)
        b.tube(
          i % 2 ? '#ff3a28' : '#ff9117',
          Math.sin((i * Math.PI) / 4) * 0.52,
          0.62 + Math.cos((i * Math.PI) / 4) * 0.52,
          0,
          0.38,
          0.56,
          0.48,
          (-i * Math.PI) / 4,
          0,
          0,
        )
      b.tube('#ff4c29', 0, 0.63, -0.48, 0.64, 1.2, 0.64, 0, -Math.PI / 2, 0)
    }
  }
  return b.build()
}
