"use client"

import { useEffect, useRef, useState } from "react"
import type * as MatterNS from "matter-js"
import { AtSignIcon, ClockIcon, MessageSquareIcon, NavigationIcon, PhoneIcon, StarIcon, UtensilsIcon, WifiIcon } from "lucide-react"
import type { IconComponent } from "./product-ui"

type Tone = "ink" | "lime" | "white" | "line"

/** What a guest finds on the page (all live in V1). */
const TAGS: { icon: IconComponent; label: string; tone: Tone }[] = [
  { icon: UtensilsIcon, label: "Digital menu", tone: "ink" },
  { icon: WifiIcon, label: "Wi-Fi", tone: "lime" },
  { icon: NavigationIcon, label: "Directions", tone: "white" },
  { icon: ClockIcon, label: "Opening hours", tone: "line" },
  { icon: StarIcon, label: "Google reviews", tone: "white" },
  { icon: MessageSquareIcon, label: "Private feedback", tone: "ink" },
  { icon: PhoneIcon, label: "Call & WhatsApp", tone: "line" },
  { icon: AtSignIcon, label: "Socials", tone: "lime" },
]

/**
 * Hero feature tags as a physics pile (owner 2026-12-11, after Framer's "PhysicsTagPile").
 *
 * The server renders the tags as a static, slightly tumbled pile, so the first paint is complete
 * and nothing shifts. Owner: no drop-in; the resting pile is what loads. When the box first
 * scrolls into view, matter-js is loaded (dynamic import, not in the initial bundle) and takes
 * over each tag at the exact spot it was drawn, asleep, so nothing moves. Tags can then be grabbed
 * and thrown (pointer events on each tag, so swiping the empty tray still scrolls the page on
 * phones). The loop stops while everything is asleep or the box is off screen. Under
 * prefers-reduced-motion the static pile stays.
 */
export function FeaturePile() {
  const box = useRef<HTMLDivElement>(null)
  const tags = useRef<(HTMLLIElement | null)[]>([])
  const [live, setLive] = useState(false)

  useEffect(() => {
    const el = box.current
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let stop = () => {}
    let cancelled = false
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        const Matter = await import("matter-js")
        if (cancelled) return
        stop = runPile(
          Matter,
          el,
          tags.current.filter((n): n is HTMLLIElement => n !== null),
          () => setLive(true),
        )
      },
      { threshold: 0.4 },
    )
    io.observe(el)
    return () => {
      cancelled = true
      io.disconnect()
      stop()
    }
  }, [])

  return (
    <div ref={box} className="ed-pile" data-live={live ? "" : undefined}>
      <ul aria-label="On your page">
        {TAGS.map(({ icon: Icon, label, tone }, i) => (
          <li
            key={label}
            ref={(n) => {
              tags.current[i] = n
            }}
            className="ed-tag"
            data-tone={tone}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {label}
          </li>
        ))}
      </ul>
    </div>
  )
}

function runPile(M: typeof MatterNS, el: HTMLElement, nodes: HTMLLIElement[], onLive: () => void) {
  const { Engine, Bodies, Composite, Constraint, Sleeping } = M
  const engine = Engine.create({ enableSleeping: true })
  engine.gravity.y = 1.1

  // Measure while still in the static layout (absolute positioning keeps the same size).
  const sizes = nodes.map((n) => ({ w: n.offsetWidth, h: n.offsetHeight }))
  let W = el.clientWidth
  let H = el.clientHeight
  // Tags become absolutely positioned, so lock the height the resting pile gave the box.
  el.style.height = `${H}px`
  const T = 100

  let walls: MatterNS.Body[] = []
  const buildWalls = () => {
    Composite.remove(engine.world, walls)
    walls = [
      Bodies.rectangle(W / 2, H + T / 2, W * 3, T, { isStatic: true }), // floor
      Bodies.rectangle(-T / 2, H / 2, T, H + 2 * T, { isStatic: true }), // left
      Bodies.rectangle(W + T / 2, H / 2, T, H + 2 * T, { isStatic: true }), // right
      Bodies.rectangle(W / 2, -T / 2, W * 3, T, { isStatic: true }), // ceiling: tags stay inside the box
    ]
    Composite.add(engine.world, walls)
  }
  buildWalls()

  // Each tag starts exactly where the static layout drew it (centre + its CSS tilt) and asleep,
  // so switching to physics changes nothing on screen. Nothing moves until a tag is grabbed.
  const bodies = nodes.map((n, i) => {
    const { w, h } = sizes[i]
    const tilt = parseFloat(getComputedStyle(n).rotate) || 0
    const b = Bodies.rectangle(n.offsetLeft + w / 2, n.offsetTop + h / 2, w, h, {
      chamfer: { radius: h / 2 },
      angle: (tilt * Math.PI) / 180,
      restitution: 0.3,
      friction: 0.5,
      frictionAir: 0.015,
      density: 0.002,
    })
    Sleeping.set(b, true)
    return b
  })
  Composite.add(engine.world, bodies)

  const paint = () => {
    bodies.forEach((b, i) => {
      const { w, h } = sizes[i]
      nodes[i].style.transform = `translate3d(${b.position.x - w / 2}px, ${b.position.y - h / 2}px, 0) rotate(${b.angle}rad)`
    })
  }
  paint()
  onLive()

  let raf = 0
  let visible = true
  let drag: MatterNS.Constraint | null = null
  // Self-righting: a tag tipped past ~50° (or upside down) rolls back toward upright, so labels
  // stay readable. The dragged tag is left alone.
  const right = () => {
    for (const b of bodies) {
      if (drag?.bodyB === b) continue
      const a = ((((b.angle + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI
      if (Math.abs(a) > 0.9) {
        Sleeping.set(b, false)
        M.Body.setAngularVelocity(b, b.angularVelocity * 0.9 - Math.sign(a) * 0.02)
      }
    }
  }
  // Hard limits every frame: a speed cap (no tunnelling through walls) and, if a tag still ends
  // up outside the box, it is put back inside.
  const contain = () => {
    for (const [i, b] of bodies.entries()) {
      const v = Math.hypot(b.velocity.x, b.velocity.y)
      if (v > 30) M.Body.setVelocity(b, { x: (b.velocity.x / v) * 30, y: (b.velocity.y / v) * 30 })
      const r = sizes[i].h / 2
      const x = Math.min(W - r, Math.max(r, b.position.x))
      const y = Math.min(H - r, Math.max(r, b.position.y))
      if (x !== b.position.x || y !== b.position.y) M.Body.setPosition(b, { x, y })
    }
  }
  const tick = () => {
    right()
    Engine.update(engine, 1000 / 60)
    contain()
    paint()
    const settled = !drag && bodies.every((b) => b.isSleeping)
    raf = settled || !visible ? 0 : requestAnimationFrame(tick)
  }
  const wake = () => {
    if (!raf && visible) raf = requestAnimationFrame(tick)
  }
  wake()

  // Drag and throw: a spring from the pointer to the grabbed point on the tag.
  const local = (e: PointerEvent) => {
    const r = el.getBoundingClientRect()
    // The drag point never leaves the box, so neither does the tag.
    return { x: Math.min(W, Math.max(0, e.clientX - r.left)), y: Math.min(H, Math.max(0, e.clientY - r.top)) }
  }
  const downs = nodes.map((n, i) => {
    const onDown = (e: PointerEvent) => {
      const b = bodies[i]
      const p = local(e)
      Sleeping.set(b, false)
      if (drag) Composite.remove(engine.world, drag)
      drag = Constraint.create({
        pointA: p,
        bodyB: b,
        pointB: { x: p.x - b.position.x, y: p.y - b.position.y },
        stiffness: 0.12,
        damping: 0.08,
        length: 0,
      })
      Composite.add(engine.world, drag)
      n.setPointerCapture(e.pointerId)
      n.dataset.grab = ""
      wake()
    }
    const onMove = (e: PointerEvent) => {
      if (drag && drag.bodyB === bodies[i]) drag.pointA = local(e)
    }
    const onUp = () => {
      if (drag && drag.bodyB === bodies[i]) {
        Composite.remove(engine.world, drag)
        drag = null
        // Cap the throw so a fast flick can't tunnel through a wall.
        const b = bodies[i]
        const v = Math.hypot(b.velocity.x, b.velocity.y)
        if (v > 25) M.Body.setVelocity(b, { x: (b.velocity.x / v) * 25, y: (b.velocity.y / v) * 25 })
      }
      delete n.dataset.grab
      wake()
    }
    n.addEventListener("pointerdown", onDown)
    n.addEventListener("pointermove", onMove)
    n.addEventListener("pointerup", onUp)
    n.addEventListener("pointercancel", onUp)
    return () => {
      n.removeEventListener("pointerdown", onDown)
      n.removeEventListener("pointermove", onMove)
      n.removeEventListener("pointerup", onUp)
      n.removeEventListener("pointercancel", onUp)
    }
  })

  const ro = new ResizeObserver(() => {
    if (el.clientWidth === W && el.clientHeight === H) return
    W = el.clientWidth
    H = el.clientHeight
    buildWalls()
    // Keep every tag inside the new width.
    bodies.forEach((b, i) => {
      const half = sizes[i].w / 2
      if (b.position.x > W - half) M.Body.setPosition(b, { x: W - half, y: b.position.y })
      Sleeping.set(b, false)
    })
    wake()
  })
  ro.observe(el)

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) wake()
  })
  io.observe(el)

  return () => {
    cancelAnimationFrame(raf)
    raf = 0
    ro.disconnect()
    io.disconnect()
    downs.forEach((off) => off())
    Composite.clear(engine.world, false)
    Engine.clear(engine)
  }
}
