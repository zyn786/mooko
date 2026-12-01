import { describe, expect, it } from "vitest"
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
  rotate,
  ROWS,
  scoreFor,
  spawn,
  tryRotate,
} from "@/features/game/stack-engine"

describe("stack engine", () => {
  it("7-bag deals every shape once per bag", () => {
    const next = createBag(() => 0.42)
    const firstBag = Array.from({ length: 7 }, () => JSON.stringify(next()))
    expect(new Set(firstBag).size).toBe(7)
  })

  it("rotates clockwise and back after four turns", () => {
    const t = [
      [0, 3, 0],
      [3, 3, 3],
    ]
    expect(rotate(t)).toEqual([
      [3, 0],
      [3, 3],
      [3, 0],
    ])
    expect(rotate(rotate(rotate(rotate(t))))).toEqual(t)
  })

  it("detects walls, floor and settled blocks", () => {
    const board = emptyBoard()
    const bar = spawn([[1, 1, 1, 1]])
    expect(collides(board, bar)).toBe(false)
    expect(collides(board, { ...bar, x: -1 })).toBe(true)
    expect(collides(board, { ...bar, x: COLS - 3 })).toBe(true)
    expect(collides(board, { ...bar, y: ROWS })).toBe(true)
    board[5]![bar.x] = 2
    expect(collides(board, { ...bar, y: 5 })).toBe(true)
  })

  it("hard drop distance lands on the floor", () => {
    const piece = spawn([
      [2, 2],
      [2, 2],
    ])
    expect(dropDistance(emptyBoard(), piece)).toBe(ROWS - 2)
  })

  it("clears full rows and shifts the rest down", () => {
    let board = emptyBoard()
    board[ROWS - 1] = Array(COLS).fill(1)
    board[ROWS - 2]![0] = 5
    const result = clearLines(board)
    expect(result.cleared).toBe(1)
    expect(result.board[ROWS - 1]![0]).toBe(5)
    expect(result.board).toHaveLength(ROWS)
    board = merge(emptyBoard(), { matrix: [[7]], x: 3, y: 4 })
    expect(board[4]![3]).toBe(7)
  })

  it("wall kick lets a vertical bar rotate next to the wall", () => {
    const vertical = { matrix: rotate([[1, 1, 1, 1]]), x: COLS - 1, y: 5 }
    const turned = tryRotate(emptyBoard(), vertical)
    expect(turned.matrix).toEqual([[1, 1, 1, 1]])
    expect(collides(emptyBoard(), turned)).toBe(false)
  })

  it("scores, levels and speeds up", () => {
    expect(scoreFor(1, 1)).toBe(100)
    expect(scoreFor(4, 2)).toBe(1600)
    expect(levelFor(0)).toBe(1)
    expect(levelFor(25)).toBe(3)
    expect(gravityMs(1)).toBe(800)
    expect(gravityMs(50)).toBe(90)
  })
})
