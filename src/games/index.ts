import { lazy, type ComponentType } from 'react'
import type { GameId, GameProps } from '../types'
import { ColorGame } from './ColorGame'
import { ColoringGame } from './ColoringGame'
import { CountGame } from './CountGame'
import { MathGame } from './MathGame'
import { MemoryGame } from './MemoryGame'
import { HalvesGame } from './HalvesGame'
import { MoleGame } from './MoleGame'
import { BubbleGame } from './BubbleGame'
import { DuckGame } from './DuckGame'
import { EchoGame } from './EchoGame'
import { GuessGame } from './GuessGame'
import { ShadowGame } from './ShadowGame'
import { TicTacToeGame } from './TicTacToeGame'
import { SeaGame } from './SeaGame'
import { WipeGame } from './WipeGame'
import { RunGame } from './RunGame'
import { Match3Game } from './Match3Game'
import { TangramGame } from './TangramGame'
import { OddGame } from './OddGame'
import { PuzzleGame } from './PuzzleGame'
import { SequenceGame } from './SequenceGame'
import { ShapeGame } from './ShapeGame'
import { VoiceGame } from './VoiceGame'

export const gameViews: Record<GameId, ComponentType<GameProps>> = {
  colors: ColorGame,
  shapes: ShapeGame,
  voices: VoiceGame,
  memory: MemoryGame,
  count: CountGame,
  odd: OddGame,
  math: MathGame,
  sequence: SequenceGame,
  puzzle: PuzzleGame,
  mole: MoleGame,
  halves: HalvesGame,
  bubbles: BubbleGame,
  ducks: DuckGame,
  tictactoe: TicTacToeGame,
  ships: SeaGame,
  checkers: lazy(async () => ({default: (await import('./CheckersGame')).CheckersGame})),
  chess: lazy(async () => ({default: (await import('./ChessGame')).ChessGame})),
  wipe: WipeGame,
  run: RunGame,
  echo: EchoGame,
  match3: Match3Game,
  tangram: TangramGame,
  paint: ColoringGame,
  guess: GuessGame,
  shadow: ShadowGame,
}
