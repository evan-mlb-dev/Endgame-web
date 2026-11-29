import { GameGoal } from './game-goal';
import { GameStatus } from './game-status.enum';

export interface UserGame {
  id: number;
  userId: number;
  gameId: number;
  status: GameStatus;
  personalNote?: string | null;
  personalRating?: number | null;
  progress?: number | null;
  position?: number | null;
  goal?: GameGoal | null;
  completedAt?: string | null;
  statusChangedAt?: string | null;
}

export type UserGamesMap = Partial<Record<GameStatus, UserGame[]>>;
