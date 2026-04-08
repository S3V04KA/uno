export interface Transform {
  x: number;
  y: number;
  z: number;
  angle: number;
  scale: number;
}

export interface Card {
  id: number;
  type: string | null; // e.g., "y1", "r4", "kc", "kg", null for face down
  transform: Transform;
  owner: string | null; // "draw", "dsc", or player name
  move?: any;
  playedAt?: string;
}

export interface Player {
  name: string;
  code?: number;
  ready: boolean;
  takeOrLeave: Card | null;
  turn?: boolean;
  connectionId?: string;
  hand?: Card[];
  handCount?: number;
}

export interface GameEvent {
  cardId: number;
  ownerPrev?: string;
  ownerNew?: string;
}

export interface GameRoom {
  roomName?: string;
  players: Player[];
  cards: Card[];
  events: GameEvent[];
  ready: boolean;
  winner?: string;
  currentTurnIndex: number;
  reverseDirection: boolean;
  currentColor?: string;
  drawPenalty?: number;
}

export interface GameState {
  game: GameRoom;
  client: Player;
  clients: Player[]; // Simplified player list for UI
}