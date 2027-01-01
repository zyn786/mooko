/*
 * Mooko the mascot: every movement is a small spring, then it stops. No React in here: it moves the
 * SVG drawn by ./mascot.tsx. With reduced motion it only takes up its pose.
 * Smooth because one loop runs until everything rests: new goals and little pushes change where the
 * springs are heading, never restart them, so any movement can turn into any other without a jump.
 * Kept cheap for older phones: only values that changed are written, and off screen it does nothing.
 */

/** 0 = waiting, 1 to 5 = the feedback ratings, from Bad to Great. */
export type Mood = 0 | 1 | 2 | 3 | 4 | 5

type Face = {
  /** How far below the line (lower number = higher up). */
  peek: number
  /** How closed the eyes are, 0 to 1. */
  lid: number
  /** Eyelids: + angry, - sad. */
  slant: number
  /** Happy squint, 0 to 1. */
  cheek: number
  pupil: number
  /** Smile (+) or frown (-). */
  curve: number
  open: number
  width: number
}
type Pose = Face & {
  look: number
  lookY: number
  heart: number
  blush: number
  /** The party horn (baaja) at its mouth, and the shine in its eyes: 0 to 1. */
  horn: number
  glint: number
  /** It drops onto the head: 0 = not there, 1 = worn. */
  crown: number
  lean: number
  /** Little pushes that swing back to 0: up (-) and down, sideways, and a turn in degrees. */
  hop: number
  sway: number
  tilt: number
}

type Mixed = Face & Partial<Pose>

/** The lowest it sits while awake. */
const LOWEST = 34
/** Better moods sit higher, 3.8 a step (owner's numbers). Above 54 the line would cut through the eyes. */
export const MOODS: Record<Mood, Face> = {
  0: { peek: LOWEST, lid: 0, slant: 0, cheek: 0, pupil: 7, curve: 4, open: 0, width: 5 },
  1: { peek: LOWEST, lid: 0.4, slant: 22, cheek: 0, pupil: 5.5, curve: -5, open: 0, width: 6 },
  2: { peek: 30.2, lid: 0.3, slant: -20, cheek: 0, pupil: 7, curve: -5, open: 0, width: 6 },
  3: { peek: 26.4, lid: 0.42, slant: 0, cheek: 0, pupil: 7, curve: 0, open: 0, width: 6 },
  4: { peek: 22.6, lid: 0, slant: 0, cheek: 0, pupil: 8, curve: 8, open: 0, width: 8 },
  5: { peek: 18.8, lid: 0, slant: 0, cheek: 0.3, pupil: 9, curve: 2, open: 15, width: 9 },
}
/** Out of sight, for a tap. */
const HIDDEN = 102
/** Sitting on a button at the bottom of the screen. */
export const PERCHED: Face = { ...MOODS[4], peek: 20, pupil: 7.5 }
/** Waiting for the guest, but not shy about it. */
export const WAITING: Face = { ...MOODS[0], peek: 26.4 }
/** Asking a question. */
export const GREET: Face = { ...MOODS[4], peek: 20 }
/** Big shiny eyes, rosy cheeks, open smile. */
export const CUTE: Mixed = { ...MOODS[5], cheek: 0.1, pupil: 10, curve: 4, open: 11, width: 8, glint: 1, blush: 1 }
/** For a full card. */
export const ROYAL: Mixed = { ...CUTE, crown: 1 }
const BLOWING: Partial<Pose> = { ...CUTE, cheek: 0.45, curve: 0, open: 5, width: 3, horn: 1 }
const UNSURE: Face = { ...MOODS[3], peek: 24, lid: 0.2, slant: -12, curve: -2 }
/** Only the top of its head shows. */
const DUCKED: Partial<Pose> = { ...MOODS[0], peek: 87, lookY: 5 }
const LOVE: Partial<Pose> = { ...MOODS[5], cheek: 0, heart: 1, blush: 1, open: 11 }
const ASLEEP: Partial<Pose> = { ...MOODS[0], peek: 40, lid: 1, curve: 0, open: 7, width: 3, blush: 0.8, lean: 13 }

/** On the stamp card Mooko climbs higher with every stamp. */
export function stampMood(stamps: number, required: number): Face {
  const part = Math.min(1, Math.max(0, stamps / required))
  return part === 1 ? MOODS[5] : { ...MOODS[4], peek: LOWEST - part * 13, pupil: 7 }
}

/** Anywhere between two moods (1 to 5), e.g. 3.4 while the finger is still sliding. */
export function blendMoods(value: number): Face {
  const v = Math.min(5, Math.max(1, value))
  const low = MOODS[Math.floor(v) as Mood]
  const high = MOODS[Math.ceil(v) as Mood]
  const part = v - Math.floor(v)
  return Object.fromEntries(
    (Object.keys(low) as (keyof Face)[]).map((k) => [k, low[k] + (high[k] - low[k]) * part]),
  ) as Face
}

/** How hard each mood pushes, in units per second. Mooko doesn't stretch: it hops, shakes and tilts. */
const PUSH: Record<Exclude<Mood, 0>, Partial<Record<"hop" | "sway" | "tilt", number>>> = {
  1: { sway: 260, tilt: 60 },
  2: { hop: 130, tilt: -60 },
  3: { tilt: 170 },
  4: { hop: -310, tilt: 50 },
  5: { hop: -560, tilt: -150 },
}

/** Small lucide glyphs that pop up beside Mooko. Fixed strings, never guest or owner text. */
export const EMOTES = {
  heart:
    '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
  stamp:
    '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  search: '<path d="m13.5 8.5-5 5"/><path d="m8.5 8.5 5 5"/><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  gift: '<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
}
export type Emote = keyof typeof EMOTES

/** [pull, drag] per second. Body and eyes overshoot a little, the rest eases in. */
const SPRING: Partial<Record<keyof Pose, [number, number]>> = {
  peek: [300, 23],
  look: [420, 34],
  lookY: [420, 34],
  lean: [220, 20],
  hop: [290, 17],
  sway: [460, 13],
  tilt: [260, 15],
  horn: [340, 17],
  crown: [210, 15],
}
const EASE: [number, number] = [480, 44]
/** These run from 0 to 1, so they settle on a finer step. */
const FINE = new Set<keyof Pose>(["heart", "blush", "horn", "glint", "crown", "lid", "cheek"])
/** What every new expression clears first. */
const PLAIN = { heart: 0, blush: 0, horn: 0, glint: 0, crown: 0, lean: 0 }
const REST = { ...PLAIN, look: 0, lookY: 0, hop: 0, sway: 0, tilt: 0 }

/** Where a spring is after `ms`, and how fast. In small steps, so it moves the same on every screen. */
export function spring(at: number, speed: number, goal: number, [pull, drag]: [number, number], ms: number): [number, number] {
  const steps = Math.max(1, Math.ceil(ms / 4))
  const dt = ms / 1000 / steps
  for (let i = 0; i < steps; i++) {
    speed += ((goal - at) * pull - speed * drag) * dt
    at += speed * dt
  }
  return [at, speed]
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** The Mooko on top (an open sheet, else the page) is the one that watches the guest. */
const stack: MascotEngine[] = []

export type Cheer = 4 | 5 | "love" | "unsure"

/** A short reaction from the Mooko in view, if there is one. */
export function cheerMascot(mood: Cheer, emote?: Emote) {
  stack.at(-1)?.cheer(mood, emote)
}

/** Its eyes turn to a point on the screen, e.g. a dish on its way into the bag. */
export function showMascot(x: number, y: number) {
  stack.at(-1)?.lookAt(x, y)
}

export type MascotOptions = {
  /** Dozes off after this many quiet milliseconds; 0 = never. */
  sleepAfter: number
  /** Ducks while the page scrolls. */
  ducks: boolean
  /** Starts out of sight and comes up. */
  rises: boolean
  /** Has a party horn: taps are for that, so it doesn't duck or change its face by itself. */
  baaja?: boolean
}

export class MascotEngine {
  private now: Pose = { ...MOODS[0], ...REST }
  private goal: Pose = { ...MOODS[0], ...REST }
  private speed: Partial<Record<keyof Pose, number>> = {}
  private base: Mixed = MOODS[0]
  private frame = 0
  private last = 0
  private timer = 0
  private gaze = 0
  private beat = 0
  /** What to look at next; worked out once per frame, however often the mouse reports. */
  private target: { x: number; y: number } | null = null
  /** The pointer is on Mooko or the button it sits on: it comes up a little. */
  private near = false
  /** ...and is pressed: it gives way under the finger. */
  private held = false
  private asleep = false
  /** On a very slow device: no springs, see `calm`. */
  private simple = false
  private lastMove = Date.now()
  private taps = 0
  private lastTap = 0
  private stroked = 0
  private lastX: number | null = null
  private scrollY = window.scrollY
  private seen = true
  private readonly body: SVGGElement
  private readonly eyes: SVGGElement
  private readonly parts: Record<string, { el: Element; side: number; last: Record<string, string> }[]>
  private readonly stop = new AbortController()

  constructor(
    private readonly el: HTMLElement,
    private readonly options: MascotOptions,
  ) {
    if (options.rises) this.now.peek = 110
    this.body = el.querySelector<SVGGElement>("[data-body]")!
    this.eyes = el.querySelector<SVGGElement>("[data-eyes]")!
    this.parts = Object.fromEntries(
      ["peek", "turn", "pupil", "glint", "lid", "cheek", "heart", "blush", "shut", "mouth", "horn", "crown"].map((name) => [
        name,
        [...el.querySelectorAll(`[data-${name}]`)].map((part) => ({
          el: part,
          side: Number(part.getAttribute(`data-${name}`)),
          last: {},
        })),
      ]),
    )
    stack.push(this)
    this.listen()
    this.paint()
  }

  destroy() {
    this.stop.abort()
    cancelAnimationFrame(this.frame)
    clearTimeout(this.timer)
    clearTimeout(this.gaze)
    clearTimeout(this.beat)
    stack.splice(stack.indexOf(this), 1)
  }

  /** The mood it keeps, and comes back to after every short reaction. */
  feel(mood: Mood | Mixed) {
    this.base = typeof mood === "number" ? MOODS[mood] : mood
    if (this.asleep) this.rouse()
    this.settle()
  }

  /** Follows the rating slider: the eyes turn to the chosen word. 0 looks straight ahead. */
  lookAtRating(rating: number) {
    this.goal.look = rating ? (rating - 3) * 3 : 0
    this.goal.lookY = rating ? 4 : 0
    this.glide()
  }

  blend(rating: number) {
    Object.assign(this.goal, blendMoods(rating))
    this.lookAtRating(rating)
  }

  react(mood: Exclude<Mood, 0>) {
    if (reduced() || !this.seen || this.simple) return
    Object.assign(this.speed, PUSH[mood])
    this.glide()
    if (mood === 5 && !this.options.baaja) this.sparkle() // the celebration has its own confetti
  }

  /** Looks up and from side to side until the next mood or reaction. */
  think(side = -1) {
    if (reduced()) return
    this.pose({ ...MOODS[4], peek: this.base.peek - 3, curve: 1, width: 5, look: side * 6, lookY: -6 }, 750, () => this.think(-side))
  }

  cheer(mood: Cheer, emote?: Emote) {
    if (this.asleep) this.rouse()
    this.pose(mood === "love" ? LOVE : mood === "unsure" ? UNSURE : MOODS[mood], 1500)
    this.react(mood === "love" ? 5 : mood === "unsure" ? 3 : mood)
    if (emote) this.emote(emote)
  }

  /** One blow on the baaja, with puffed cheeks. Blow again before `ms` is over and the horn stays up. */
  toot(ms = 450) {
    this.pose(BLOWING, ms)
    if (reduced() || !this.seen || this.simple) return
    Object.assign(this.speed, { horn: 9, hop: -240, tilt: -90 })
    this.glide()
  }

  /**
   * For a device that can't draw it often enough: from now on its face changes at once, and it dances as
   * one picture, which the graphics chip can move by itself.
   */
  calm() {
    this.simple = true
    Object.assign(this.goal, { sway: 0, tilt: 0 })
    clearTimeout(this.beat)
    this.glide()
  }

  /** A little dance: swings from side to side with a hop on every beat, whatever its face is doing. */
  dance(beats: number, size = 1, side = 1) {
    clearTimeout(this.beat)
    const on = beats > 0 && this.seen && !reduced()
    if (this.simple) {
      if (!on) return
      const lean = (i: number) => (i % 2 ? -5 : 5) // more would lift the corners of its cut edge into view
      const steps = Array.from({ length: beats }, (_, i) => ({ transform: `translateX(${lean(i)}px) rotate(${lean(i)}deg)`, easing: "ease-in-out" }))
      const svg = this.el.querySelector("svg")!
      svg.style.transformOrigin = "50% 100%"
      svg.animate([{ transform: "none" }, ...steps, { transform: "none" }], { duration: beats * 240 })
      return
    }
    Object.assign(this.goal, { sway: on ? side * size * 7 : 0, tilt: on ? side * size * 9 : 0 })
    if (on) {
      this.speed.hop = -170 * size
      this.beat = window.setTimeout(() => this.dance(beats - 1, size, -side), 220)
    }
    this.glide()
  }

  emote(name: Emote) {
    this.el.querySelector(".mascot-emote")?.remove()
    const tag = document.createElement("span")
    tag.className = "mascot-emote"
    tag.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${EMOTES[name]}</svg>`
    this.el.append(tag)
    setTimeout(() => tag.remove(), 1500)
  }

  private settle() {
    clearTimeout(this.timer)
    Object.assign(this.goal, PLAIN, this.base)
    this.goal.peek += (this.near ? -5 : 0) + (this.held ? 9 : 0)
    this.glide()
  }

  /** Looks straight ahead again after a while. */
  private lookAway(ms: number) {
    clearTimeout(this.gaze)
    this.gaze = window.setTimeout(() => {
      Object.assign(this.goal, { look: 0, lookY: 0 })
      this.glide()
    }, ms)
  }

  /** A short expression on top of the current mood, then back to it. */
  private pose(changes: Partial<Pose>, ms: number, then: () => void = () => this.settle()) {
    clearTimeout(this.timer)
    Object.assign(this.goal, PLAIN, this.base, changes)
    this.glide()
    this.timer = window.setTimeout(then, ms)
  }

  private paint() {
    const n = this.now
    const r = (v: number) => Math.round(v * 100) / 100
    const set = (name: string, attrs: (side: number) => Record<string, string | number>) => {
      for (const { el, side, last } of this.parts[name]!) {
        for (const [k, v] of Object.entries(attrs(side))) {
          const next = String(v)
          if (last[k] !== next) el.setAttribute(k, (last[k] = next))
        }
      }
    }
    // Hearts, blush and sleeping eyes are not drawn at all until they are needed.
    const fade = (v: number): Record<string, string | number> => (v > 0.05 ? { display: "inline", opacity: r(v) } : { display: "none" })
    const eye = (side: number) => 70 + side * 18.5
    set("peek", () => ({
      // The whole body turns a little towards what it looks at, not only the eyes.
      transform: `translate(${r(70 + n.lean * 0.35 + n.sway)} ${r(110 + n.peek + n.hop)}) rotate(${r(n.tilt + n.look * 0.3)}) skewX(${r(-n.lean * 0.45)}) translate(-70 -130)`,
    }))
    set("turn", () => ({ transform: `translate(${r(n.look * 0.4)} ${r(n.lookY * 0.3)})` }))
    set("pupil", (side) => ({
      r: r(Math.max(0, n.pupil * (1 - n.heart))),
      cx: r(eye(side) + n.look * 0.8),
      cy: r(48 + n.lookY - n.cheek * 6),
    }))
    set("glint", (side) => ({
      r: r(Math.max(0, n.glint * 3.2)),
      cx: r(eye(side) + n.look * 0.8 - 3.5),
      cy: r(44 + n.lookY - n.cheek * 6),
    }))
    set("lid", (side) => ({ transform: `translate(${eye(side)} 48) rotate(${r(side * -n.slant)}) translate(0 ${r(n.lid * 28)})` }))
    set("cheek", () => ({ cy: r(82 - n.cheek * 28) }))
    set("heart", () => ({ ...fade(n.heart), transform: `translate(${r(n.look * 0.3)} 1)` }))
    set("blush", () => fade(n.blush))
    // It grows out of the mouth, and swells a little with every blow.
    set("horn", () => ({
      display: n.horn > 0.02 ? "inline" : "none",
      transform: `translate(70 73) rotate(${r(-20 - n.hop * 0.5)}) scale(${r(Math.max(0, n.horn) * 1.25)})`,
    }))
    set("crown", () => ({ display: n.crown > 0.02 ? "inline" : "none", transform: `translate(0 ${r((n.crown - 1) * 90)})` }))
    set("shut", () => ({ display: n.lid > 0.9 ? "inline" : "none" }))
    set("mouth", () => ({
      d: `M${r(70 - n.width)} 70Q70 ${r(70 + n.curve)} ${r(70 + n.width)} 70Q70 ${r(70 + n.curve + n.open)} ${r(70 - n.width)} 70Z`,
    }))
  }

  /** One frame on; false once everything rests. */
  private tick(ms: number): boolean {
    let moving = false
    for (const k of Object.keys(this.goal) as (keyof Pose)[]) {
      const goal = this.goal[k]
      const [at, speed] = spring(this.now[k], this.speed[k] ?? 0, goal, SPRING[k] ?? EASE, ms)
      const near = FINE.has(k) ? 0.002 : 0.02
      if (Math.abs(goal - at) > near || Math.abs(speed) > near * 20) {
        this.now[k] = at
        this.speed[k] = speed
        moving = true
      } else {
        this.now[k] = goal
        this.speed[k] = 0
      }
    }
    return moving
  }

  /** Starts the loop, or leaves a running one alone. */
  private glide() {
    // Nobody sees the way there: take up the pose at once.
    if (reduced() || !this.seen || this.simple) {
      cancelAnimationFrame(this.frame)
      this.frame = 0
      this.now = { ...this.goal }
      this.speed = {}
      this.paint()
      return
    }
    if (this.frame) return
    this.last = 0
    this.frame = requestAnimationFrame(this.step)
  }

  private step = (time: number) => {
    // A first frame, or one after a pause, counts as one normal frame: never a leap.
    const ms = this.last ? Math.min(50, Math.max(0, time - this.last)) : 16
    this.last = time
    this.aim()
    const moving = this.tick(ms)
    this.paint()
    this.frame = moving ? requestAnimationFrame(this.step) : 0
  }

  private aim() {
    if (!this.target) return
    const box = this.el.getBoundingClientRect()
    const dx = this.target.x - (box.left + box.width / 2)
    const dy = this.target.y - (box.top + box.height * 0.45)
    this.target = null
    const far = Math.hypot(dx, dy) || 1
    const pull = Math.min(1, far / 90)
    this.goal.look = (dx / far) * pull * 8
    this.goal.lookY = (dy / far) * pull * 6
  }

  private sparkle() {
    for (let i = 0; i < 12; i++) {
      const dot = document.createElement("span")
      dot.className = "mascot-spark"
      this.el.append(dot)
      const angle = (i / 12) * Math.PI * 2
      const far = 78 + (i % 3) * 14
      const at = (f: number, down: number, scale: number) =>
        `translate(${Math.cos(angle) * f}px, ${Math.sin(angle) * f * 0.75 + down}px) scale(${scale})`
      dot.animate(
        [
          { transform: "translate(-50%, -50%) scale(0)", opacity: 1 },
          { transform: at(far, 0, 1.1), opacity: 1, offset: 0.6 },
          { transform: at(far * 1.15, 14, 0), opacity: 0 },
        ],
        { duration: 750, delay: 120, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "both" },
      ).onfinish = () => dot.remove()
    }
  }

  /* ---- Playing: it watches the pointer wherever it is, ducks when tapped and likes a stroke ---- */

  private listen() {
    const options = { passive: true, signal: this.stop.signal }
    const mine = () => stack.at(-1) === this
    const watcher = new IntersectionObserver((entries) => {
      // Several changes can come at once: the last one is where it is now.
      this.seen = entries.at(-1)!.isIntersecting
      this.el.toggleAttribute("data-away", !this.seen)
    })
    watcher.observe(this.el)
    this.stop.signal.addEventListener("abort", () => watcher.disconnect())

    document.addEventListener(
      "pointerdown",
      (e) => {
        if (!mine()) return
        this.wakeUp()
        this.lookAt(e.clientX, e.clientY)
        // A finger is gone after the tap; a mouse is still there.
        if (e.pointerType === "touch") this.lookAway(1200)
      },
      options,
    )
    // The button it sits on counts as part of Mooko: it looks up when the mouse comes over, and gives
    // way when it is pressed.
    const host = this.el.closest<HTMLElement>("[data-mascot-host]") ?? this.el
    const attend = (near: boolean, held: boolean) => {
      if (this.options.baaja || (this.near === near && this.held === held)) return
      this.near = near
      this.held = held
      if (!this.asleep) this.settle()
    }
    host.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && attend(true, this.held), options)
    host.addEventListener("pointerleave", () => attend(false, false), options)
    host.addEventListener("pointerdown", () => attend(this.near, true), options)
    for (const end of ["pointerup", "pointercancel"]) document.addEventListener(end, () => attend(this.near, false), options)
    document.documentElement.addEventListener("pointerleave", () => mine() && this.lookAway(300), options)
    // While the guest types it follows the words, with a small nod for each.
    document.addEventListener(
      "input",
      (e) => {
        const field = e.target
        if (!mine() || !(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return
        if (field.type === "checkbox" || field.type === "radio" || field.type === "range") return
        const box = field.getBoundingClientRect()
        this.lookAt(box.left + Math.min(box.width - 24, 16 + field.value.length * 8), box.top + box.height / 2)
        if (reduced() || !this.seen) return
        this.speed.hop = 45
        this.glide()
      },
      options,
    )
    document.addEventListener(
      "pointermove",
      (e) => {
        if (!mine()) return
        this.wakeUp()
        this.lookAt(e.clientX, e.clientY)
        this.stroke(e)
      },
      options,
    )
    this.el.addEventListener("click", () => this.poke(), options)
    document.addEventListener("keydown", () => mine() && this.wakeUp(), options)
    // Eyes follow the page: down when the guest scrolls down, up on the way back.
    document.addEventListener(
      "scroll",
      () => {
        const moved = window.scrollY - this.scrollY
        this.scrollY = window.scrollY
        if (!mine()) return
        this.wakeUp()
        if (Math.abs(moved) < 2 || reduced() || !this.seen) return
        if (this.options.ducks) {
          this.pose(DUCKED, 350, () => {
            this.goal.lookY = 0
            this.settle()
          })
          return
        }
        this.goal.lookY = moved > 0 ? 6 : -6
        this.glide()
        this.lookAway(700)
      },
      options,
    )
    // Keyboard users get the same attention: Mooko looks at whatever has focus.
    document.addEventListener(
      "focusin",
      (e) => {
        if (!mine() || !(e.target instanceof Element) || !e.target.matches(":focus-visible")) return
        const box = e.target.getBoundingClientRect()
        this.lookAt(box.left + box.width / 2, box.top + box.height / 2)
      },
      options,
    )
    // Left alone it blinks and looks around, then dozes off. Nothing runs while it can't be seen.
    const idle = setInterval(() => {
      if (!mine() || this.asleep || document.hidden || reduced() || !this.seen) return
      if (Math.random() < 0.7) {
        this.eyes.animate(
          [
            { transform: "scaleY(1)", easing: "ease-in" },
            { transform: "scaleY(.08)", offset: 0.4, easing: "ease-out" },
            { transform: "scaleY(1)" },
          ],
          // Now and then twice, as people do.
          { duration: 220, iterations: Math.random() < 0.25 ? 2 : 1 },
        )
      }
      const quiet = Date.now() - this.lastMove
      if (quiet < 4000) return
      if (this.options.sleepAfter && quiet > this.options.sleepAfter) return this.sleep()
      Object.assign(this.goal, { look: [-6, 0, 6][Math.floor(Math.random() * 3)], lookY: 0 })
      this.glide()
    }, 2600)
    this.stop.signal.addEventListener("abort", () => clearInterval(idle))
  }

  private touches(e: Event) {
    return e.target instanceof Node && this.el.contains(e.target)
  }

  lookAt(x: number, y: number) {
    if (reduced() || !this.seen) return
    clearTimeout(this.gaze)
    this.target = { x, y }
    this.glide()
  }

  private poke() {
    if (reduced() || this.options.baaja) return
    const now = Date.now()
    this.taps = now - this.lastTap < 1800 ? this.taps + 1 : 1
    this.lastTap = now
    // Every third tap it comes back grumpy; otherwise it ducks and pops up wide-eyed.
    if (this.taps % 3 === 0) this.pose({ peek: HIDDEN }, 500, () => this.pose(MOODS[1], 1100))
    else
      this.pose({ peek: HIDDEN }, 420, () =>
        this.pose({ peek: Math.min(this.base.peek, 22.6), pupil: 5, lid: 0, cheek: 0 }, 480),
      )
    navigator.vibrate?.(8)
  }

  private stroke(e: PointerEvent) {
    if (this.options.baaja || !this.touches(e)) {
      this.stroked = 0
      this.lastX = null
      return
    }
    if (this.lastX !== null) this.stroked += Math.abs(e.clientX - this.lastX)
    this.lastX = e.clientX
    if (this.stroked < 260 || reduced()) return
    this.stroked = 0
    this.pose({ peek: Math.min(this.base.peek, 22.6), lid: 0, slant: 0, cheek: 0.55, curve: 9, open: 0, width: 8 }, 1200)
  }

  /** Eyes droop, the head nods, it catches itself once, then it's gone. */
  private sleep() {
    clearTimeout(this.timer)
    this.asleep = true
    const { peek } = this.goal
    const steps: [number, Partial<Pose>][] = [
      [900, { lid: 0.55, look: 0, lookY: 4, curve: 0, open: 0, cheek: 0 }],
      [700, { lid: 0.85, peek: peek + 9, lean: 8 }],
      [900, { lid: 0.3, peek, lean: 0 }],
      [800, { lid: 0.8, peek: peek + 6, lean: 9 }],
    ]
    const next = (i: number) => {
      const step = steps[i]
      Object.assign(this.goal, step ? step[1] : ASLEEP)
      this.glide()
      if (step) {
        this.timer = window.setTimeout(next, step[0], i + 1)
        return
      }
      this.el.dataset.asleep = ""
      const zzz = document.createElement("span")
      zzz.className = "mascot-zzz"
      for (const letter of ["z", "z", "Z"]) zzz.append(Object.assign(document.createElement("i"), { textContent: letter }))
      this.el.append(zzz)
    }
    next(0)
  }

  private rouse() {
    this.asleep = false
    clearTimeout(this.timer)
    delete this.el.dataset.asleep
    this.el.querySelector(".mascot-zzz")?.remove()
  }

  /** The guest did something. Woken up it jumps, wide-eyed for a moment, then settles. */
  private wakeUp() {
    this.lastMove = Date.now()
    if (!this.asleep) return
    this.rouse()
    this.pose({ peek: Math.min(this.base.peek, 18.8), lid: 0, pupil: 4.5, curve: 0, open: 6, width: 4, look: 0, lookY: 0 }, 550)
    this.react(4)
  }
}
