import type { Game, Point } from './simulation'

export class Input {
  private keys = new Set<string>()
  private stick = { x: 0, z: 0 }
  private pointer: number | null = null
  private origin = { x: 0, y: 0 }
  private activeAim: number | null = null
  constructor(
    private game: Game,
    private canvas: HTMLCanvasElement,
    private joystick: HTMLDivElement,
    private project: (x: number, y: number) => Point,
    private pause: () => void,
  ) {
    window.addEventListener('keydown', this.keyDown)
    window.addEventListener('keyup', this.keyUp)
    window.addEventListener('blur', this.reset)
    joystick.addEventListener('pointerdown', this.down)
    joystick.addEventListener('pointermove', this.move)
    joystick.addEventListener('lostpointercapture', this.up)
    canvas.addEventListener('pointerdown', this.aimStart)
    canvas.addEventListener('pointermove', this.aim)
    canvas.addEventListener('lostpointercapture', this.aimEnd)
  }
  paused = false
  private keyDown = (e: KeyboardEvent) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'Escape') {
      this.pause()
      return
    }
    if (this.paused) return
    if (e.code === 'Space' || e.code === 'KeyQ') {
      e.preventDefault()
      this.game.call()
    } else if (e.code === 'Digit1' || e.code === 'Digit2')
      this.game.choose(e.code === 'Digit1' ? 'guitar' : 'drums')
    else {
      this.keys.add(e.code)
      this.sync()
    }
  }
  private keyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code)
    this.sync()
  }
  private sync() {
    const held = (a: string, b: string) => Number(this.keys.has(a) || this.keys.has(b))
    this.game.input.move = {
      x: held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + this.stick.x,
      z: held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp') + this.stick.z,
    }
  }
  private down = (e: PointerEvent) => {
    if (this.paused || this.pointer !== null) return
    const rect = this.joystick.getBoundingClientRect()
    this.origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    this.pointer = e.pointerId
    this.joystick.setPointerCapture(e.pointerId)
    this.move(e)
  }
  private move = (e: PointerEvent) => {
    if (e.pointerId !== this.pointer) return
    const x = e.clientX - this.origin.x,
      z = e.clientY - this.origin.y
    const r = this.joystick.clientWidth * 0.33,
      scale = Math.max(r, Math.hypot(x, z))
    this.stick = { x: x / scale, z: z / scale }
    this.joystick.style.setProperty('--tx', this.stick.x * r + 'px')
    this.joystick.style.setProperty('--ty', this.stick.z * r + 'px')
    this.sync()
  }
  private up = (e: PointerEvent) => {
    if (e.pointerId === this.pointer) this.clearStick()
  }
  private clearStick() {
    this.pointer = null
    this.stick = { x: 0, z: 0 }
    this.joystick.style.removeProperty('--tx')
    this.joystick.style.removeProperty('--ty')
    this.sync()
  }
  private aimStart = (e: PointerEvent) => {
    if (this.paused) return
    this.activeAim = e.pointerId
    this.canvas.setPointerCapture(e.pointerId)
    this.aim(e)
  }
  private aim = (e: PointerEvent) => {
    if (
      !this.paused &&
      (this.activeAim === e.pointerId || (!this.game.options.auto && e.pointerType === 'mouse'))
    )
      this.game.input.aim = this.project(e.clientX, e.clientY)
  }
  private aimEnd = (e: PointerEvent) => {
    if (e.pointerId === this.activeAim) {
      this.activeAim = null
      if (this.game.options.auto) this.game.input.aim = null
    }
  }
  reset = () => {
    this.keys.clear()
    this.clearStick()
    this.game.input.aim = null
    this.activeAim = null
  }
  dispose() {
    window.removeEventListener('keydown', this.keyDown)
    window.removeEventListener('keyup', this.keyUp)
    window.removeEventListener('blur', this.reset)
    this.joystick.removeEventListener('pointerdown', this.down)
    this.joystick.removeEventListener('pointermove', this.move)
    this.joystick.removeEventListener('lostpointercapture', this.up)
    this.canvas.removeEventListener('pointerdown', this.aimStart)
    this.canvas.removeEventListener('pointermove', this.aim)
    this.canvas.removeEventListener('lostpointercapture', this.aimEnd)
  }
}
