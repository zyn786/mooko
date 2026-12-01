"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronsDownIcon,
  PauseIcon,
  PlayIcon,
  RotateCwIcon,
} from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import {
  clearLines,
  COLS,
  collides,
  createBag,
  dropDistance,
  emptyBoard,
  gravityMs,
  levelFor,
  merge,
  type Piece,
  ROWS,
  scoreFor,
  spawn,
  tryRotate,
} from "./stack-engine"

// Brand palette: black, lime and greens/greys (index 1..7).
const PALETTE = ["", "#111111", "#C7F36B", "#9FD13F", "#4B6700", "#6B7066", "#2E312E", "#B4E34F"]
const BEST_KEY = "mooko.stack.best" // device-only, no personal data
const BEST_EVENT = "mooko-stack-best"

// Best score lives in localStorage; read it as an external store (null on the server).
function subscribeBest(onChange: () => void) {
  window.addEventListener(BEST_EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(BEST_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}
const readBest = () => Number(localStorage.getItem(BEST_KEY) ?? 0) || 0

type Status = "ready" | "playing" | "paused" | "over"

export function StackGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const game = useRef({
    board: emptyBoard(),
    piece: null as Piece | null,
    next: createBag(),
    lines: 0,
    score: 0,
    acc: 0,
    last: 0,
    flash: 0,
  })
  const [status, setStatus] = useState<Status>("ready")
  const [hud, setHud] = useState({ score: 0, lines: 0, level: 1 })
  const best = useSyncExternalStore(subscribeBest, readBest, () => 0)
  const statusRef = useRef<Status>("ready")
  useEffect(() => {
    statusRef.current = status
  }, [status])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const cell = Math.floor(Math.min(wrap.clientWidth / COLS, (window.innerHeight * 0.62) / ROWS))
    const dpr = window.devicePixelRatio || 1
    const w = cell * COLS
    const h = cell * ROWS
    if (canvas.width !== w * dpr) {
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
    }
    const ctx = canvas.getContext("2d")!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = "#F2F4EF"
    ctx.fillRect(0, 0, w, h)
    // subtle grid
    ctx.fillStyle = "#E8EAE5"
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) ctx.fillRect(x * cell + cell / 2 - 1, y * cell + cell / 2 - 1, 2, 2)

    const g = game.current
    const block = (x: number, y: number, color: string, alpha = 1) => {
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      const r = Math.max(3, cell * 0.22)
      ctx.beginPath()
      ctx.roundRect(x * cell + 1.5, y * cell + 1.5, cell - 3, cell - 3, r)
      ctx.fill()
      ctx.globalAlpha = 1
    }
    g.board.forEach((row, y) => row.forEach((v, x) => v && block(x, y, PALETTE[v]!)))
    if (g.piece) {
      const ghost = dropDistance(g.board, g.piece)
      g.piece.matrix.forEach((row, dy) =>
        row.forEach((v, dx) => {
          if (!v) return
          block(g.piece!.x + dx, g.piece!.y + dy + ghost, PALETTE[v]!, 0.18)
          block(g.piece!.x + dx, g.piece!.y + dy, PALETTE[v]!)
        }),
      )
    }
    if (g.flash > 0) {
      ctx.fillStyle = `rgba(199, 243, 107, ${Math.min(0.5, g.flash / 400)})`
      ctx.fillRect(0, 0, w, h)
    }
  }, [])

  const syncHud = useCallback(() => {
    const g = game.current
    setHud({ score: g.score, lines: g.lines, level: levelFor(g.lines) })
  }, [])

  const endGame = useCallback(() => {
    const g = game.current
    statusRef.current = "over"
    setStatus("over")
    if (g.score > readBest()) {
      localStorage.setItem(BEST_KEY, String(g.score))
      window.dispatchEvent(new Event(BEST_EVENT))
    }
  }, [])

  const lockPiece = useCallback(() => {
    const g = game.current
    if (!g.piece) return
    const { board, cleared } = clearLines(merge(g.board, g.piece))
    g.board = board
    if (cleared) {
      g.score += scoreFor(cleared, levelFor(g.lines))
      g.lines += cleared
      g.flash = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 400
      navigator.vibrate?.(cleared >= 4 ? [30, 40, 30] : 20)
    }
    g.piece = spawn(g.next())
    if (collides(g.board, g.piece)) {
      g.piece = null
      endGame()
    }
    syncHud()
  }, [endGame, syncHud])

  const act = useCallback(
    (action: "left" | "right" | "rotate" | "soft" | "hard") => {
      const g = game.current
      if (statusRef.current !== "playing" || !g.piece) return
      const p = g.piece
      if (action === "left" || action === "right") {
        const next = { ...p, x: p.x + (action === "left" ? -1 : 1) }
        if (!collides(g.board, next)) g.piece = next
      } else if (action === "rotate") {
        g.piece = tryRotate(g.board, p)
      } else if (action === "soft") {
        const next = { ...p, y: p.y + 1 }
        if (collides(g.board, next)) lockPiece()
        else {
          g.piece = next
          g.score += 1
          g.acc = 0
        }
      } else {
        const d = dropDistance(g.board, p)
        g.piece = { ...p, y: p.y + d }
        g.score += d * 2
        lockPiece()
      }
      syncHud()
      draw()
    },
    [draw, lockPiece, syncHud],
  )

  const start = useCallback(() => {
    const g = game.current
    g.board = emptyBoard()
    g.next = createBag()
    g.piece = spawn(g.next())
    g.lines = 0
    g.score = 0
    g.acc = 0
    g.last = performance.now()
    syncHud()
    statusRef.current = "playing"
    setStatus("playing")
  }, [syncHud])

  // Game loop
  useEffect(() => {
    let raf = 0
    const tick = (now: number) => {
      const g = game.current
      const dt = now - g.last
      g.last = now
      if (statusRef.current === "playing" && g.piece) {
        g.acc += dt
        if (g.acc >= gravityMs(levelFor(g.lines))) {
          g.acc = 0
          const next = { ...g.piece, y: g.piece.y + 1 }
          if (collides(g.board, next)) lockPiece()
          else g.piece = next
        }
      }
      if (g.flash > 0) g.flash = Math.max(0, g.flash - dt)
      draw()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame((t) => {
      game.current.last = t
      tick(t)
    })
    const onResize = () => draw()
    const onHide = () => document.hidden && statusRef.current === "playing" && setStatus("paused")
    window.addEventListener("resize", onResize)
    document.addEventListener("visibilitychange", onHide)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", onResize)
      document.removeEventListener("visibilitychange", onHide)
    }
  }, [draw, lockPiece])

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Parameters<typeof act>[0]> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "rotate",
        ArrowDown: "soft",
        " ": "hard",
      }
      const action = map[e.key]
      if (action && statusRef.current === "playing") {
        e.preventDefault()
        act(action)
      } else if (e.key === "p" || e.key === "Escape") {
        setStatus((s) => (s === "playing" ? "paused" : s === "paused" ? "playing" : s))
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [act])

  // Touch on the board: tap = rotate, drag sideways = move, quick flick down = drop.
  const touch = useRef<{ x: number; y: number; t: number; moved: boolean } | null>(null)
  const cellWidth = () => (canvasRef.current?.clientWidth ?? 300) / COLS
  function onPointerDown(e: React.PointerEvent) {
    touch.current = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false }
  }
  function onPointerMove(e: React.PointerEvent) {
    const t = touch.current
    if (!t) return
    const step = cellWidth()
    while (e.clientX - t.x > step) {
      act("right")
      t.x += step
      t.moved = true
    }
    while (t.x - e.clientX > step) {
      act("left")
      t.x -= step
      t.moved = true
    }
    if (e.clientY - t.y > step * 1.2) {
      act("soft")
      t.y = e.clientY
      t.moved = true
    }
  }
  function onPointerUp(e: React.PointerEvent) {
    const t = touch.current
    touch.current = null
    if (!t) return
    const dy = e.clientY - t.y
    const fast = performance.now() - t.t < 250
    if (fast && dy > 50) act("hard")
    else if (!t.moved) act("rotate")
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="grid w-full grid-cols-4 gap-2 text-center" aria-live="polite">
        {[
          ["Score", hud.score],
          ["Lines", hud.lines],
          ["Level", hud.level],
          ["Best", Math.max(best, hud.score)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white px-2 py-2 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]">
            <p className="text-[0.6875rem] font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
            <p className="font-heading text-lg font-bold tabular-nums">{value.toLocaleString("en-PK")}</p>
          </div>
        ))}
      </div>

      <div ref={wrapRef} className="relative flex w-full justify-center">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Stack board. Score ${hud.score}, lines ${hud.lines}.`}
          className="touch-none rounded-2xl shadow-[0_8px_30px_rgb(17_17_17/0.08)] ring-1 ring-black/[0.06] select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (touch.current = null)}
        />
        {status !== "playing" ? (
          <div className="absolute inset-0 grid place-items-center">
            <div className="pop mx-6 rounded-3xl bg-white/90 p-6 text-center shadow-xl ring-1 ring-black/5 backdrop-blur-xl">
              <p className="font-heading text-2xl font-extrabold">
                {status === "ready" ? "Stack" : status === "paused" ? "Paused" : "Game over"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {status === "ready"
                  ? "Fill rows to clear them. Tap to turn, drag to move, flick down to drop."
                  : status === "over"
                    ? `You scored ${hud.score.toLocaleString("en-PK")}.`
                    : "Take your time."}
              </p>
              <Button
                type="button"
                className="mt-4 h-11 w-full rounded-2xl"
                onClick={() => (status === "paused" ? setStatus("playing") : start())}
              >
                <PlayIcon aria-hidden /> {status === "ready" ? "Play" : status === "paused" ? "Resume" : "Play again"}
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <div className={cn("grid w-full max-w-sm grid-cols-6 gap-2", status !== "playing" && "pointer-events-none opacity-40")}>
        <ControlButton label="Move left" onPress={() => act("left")} repeat>
          <ArrowLeftIcon />
        </ControlButton>
        <ControlButton label="Turn" onPress={() => act("rotate")}>
          <RotateCwIcon />
        </ControlButton>
        <ControlButton label="Move right" onPress={() => act("right")} repeat>
          <ArrowRightIcon />
        </ControlButton>
        <ControlButton label="Soft drop" onPress={() => act("soft")} repeat>
          <ArrowDownIcon />
        </ControlButton>
        <ControlButton label="Drop" onPress={() => act("hard")} dark>
          <ChevronsDownIcon />
        </ControlButton>
        <ControlButton label="Pause" onPress={() => setStatus("paused")}>
          <PauseIcon />
        </ControlButton>
      </div>
    </div>
  )
}

/** Big thumb button; `repeat` auto-repeats while held. */
function ControlButton({
  label,
  onPress,
  repeat,
  dark,
  children,
}: {
  label: string
  onPress: () => void
  repeat?: boolean
  dark?: boolean
  children: React.ReactNode
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stop = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => stop, [])
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "pressable grid h-14 touch-none place-items-center rounded-2xl shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-black/[0.06] [&_svg]:size-5",
        dark ? "bg-brand-black text-brand-lime" : "bg-white",
      )}
      onPointerDown={(e) => {
        e.preventDefault()
        onPress()
        if (!repeat) return
        const loop = (delay: number) => {
          timer.current = setTimeout(() => {
            onPress()
            loop(60)
          }, delay)
        }
        loop(220)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onPress()
        }
      }}
    >
      {children}
    </button>
  )
}
