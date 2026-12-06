import type { Cell } from './optics'

export const STEP_X = 84
export const STEP_Y = 68
export const INSET_X = 21
export const INSET_Y = 22

export const boardWidth = (cols: number) => cols * STEP_X + INSET_X * 2
export const boardHeight = (rows: number) => rows * STEP_Y + INSET_Y * 2
export const cellX = (col: number) => INSET_X + STEP_X * (col + 0.5)
export const cellY = (row: number) => INSET_Y + STEP_Y * (row + 0.5)
export const cellPlacement = ({ row, col }: Cell) => `translate(${cellX(col)} ${cellY(row)})`
export const columnLetter = (col: number) => String.fromCharCode(65 + col)
export const cellCoord = ({ row, col }: Cell) => `${columnLetter(col)}${row + 1}`
