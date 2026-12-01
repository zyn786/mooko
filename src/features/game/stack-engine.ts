/**
 * "Stack" — Mooko's original falling-block puzzle (pure logic, no DOM).
 * Board is COLS × ROWS; cells hold 0 (empty) or a 1-based palette index.
 */
export const COLS = 10
export const ROWS = 18

export type Matrix = number[][]
export type Piece = { matrix: Matrix; x: number; y: number }
export type Board = number[][]

// Seven classic four-cell shapes; the number is the palette index.
const SHAPES: Matrix[] = [
  [[1, 1, 1, 1]],
  [
    [2, 2],
    [2, 2],
  ],
  [
    [0, 3, 0],
    [3, 3, 3],
  ],
  [
    [0, 4, 4],
    [4, 4, 0],
  ],
  [
    [5, 5, 0],
    [0, 5, 5],
  ],
  [
    [6, 0, 0],
    [6, 6, 6],
  ],
  [
    [0, 0, 7],
    [7, 7, 7],
  ],
]

export const emptyBoard = (): Board => Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0))

/** 7-bag: every shape once per bag, shuffled — fair, no long droughts. */
export function createBag(random: () => number = Math.random): () => Matrix {
  let bag: Matrix[] = []
  return () => {
    if (!bag.length) {
      bag = [...SHAPES]
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[bag[i], bag[j]] = [bag[j]!, bag[i]!]
      }
    }
    return bag.pop()!
  }
}

export function spawn(matrix: Matrix): Piece {
  return { matrix, x: Math.floor((COLS - matrix[0]!.length) / 2), y: 0 }
}

export function rotate(matrix: Matrix): Matrix {
  return matrix[0]!.map((_, c) => matrix.map((row) => row[c]!).reverse())
}

export function collides(board: Board, piece: Piece): boolean {
  return piece.matrix.some((row, dy) =>
    row.some((v, dx) => {
      if (!v) return false
      const x = piece.x + dx
      const y = piece.y + dy
      return x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y]![x] !== 0)
    }),
  )
}

/** Rotate with simple wall kicks; returns the original piece if nothing fits. */
export function tryRotate(board: Board, piece: Piece): Piece {
  const matrix = rotate(piece.matrix)
  // ±3 lets the 4-long bar turn while hugging either wall.
  for (const kick of [0, -1, 1, -2, 2, -3, 3]) {
    const next = { ...piece, matrix, x: piece.x + kick }
    if (!collides(board, next)) return next
  }
  return piece
}

export function merge(board: Board, piece: Piece): Board {
  const next = board.map((row) => [...row])
  piece.matrix.forEach((row, dy) =>
    row.forEach((v, dx) => {
      const y = piece.y + dy
      if (v && y >= 0) next[y]![piece.x + dx] = v
    }),
  )
  return next
}

export function clearLines(board: Board): { board: Board; cleared: number } {
  const kept = board.filter((row) => row.some((v) => v === 0))
  const cleared = ROWS - kept.length
  return { board: [...Array.from({ length: cleared }, () => Array<number>(COLS).fill(0)), ...kept], cleared }
}

export function dropDistance(board: Board, piece: Piece): number {
  let d = 0
  while (!collides(board, { ...piece, y: piece.y + d + 1 })) d++
  return d
}

const LINE_POINTS = [0, 100, 300, 500, 800]
export const scoreFor = (lines: number, level: number) => (LINE_POINTS[lines] ?? 800) * level
export const levelFor = (lines: number) => 1 + Math.floor(lines / 10)
/** Gravity interval in ms: speeds up each level, never faster than 90ms. */
export const gravityMs = (level: number) => Math.max(90, 800 - (level - 1) * 70)
