import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { GameService } from '../services/gameService';
import type { GameState } from '../types/game';

interface GameContextType {
  gameState: GameState | null;
  gameService: GameService;
  setGameState: React.Dispatch<React.SetStateAction<GameState | null>>;
  availableRooms: string[];
  refreshAvailableRooms: () => Promise<void>;
  isConnected: boolean;
  joinRoom: (roomName: string, playerName: string) => Promise<void>;
  startGame: () => Promise<void>;
  playCard: (cardId: number, chosenColor?: string) => Promise<void>;
  drawCard: () => Promise<void>;
  passTurn: () => Promise<void>;
  playerReady: () => Promise<void>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};

interface GameProviderProps {
  children: ReactNode;
}

export const GameProvider: React.FC<GameProviderProps> = ({ children }) => {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [availableRooms, setAvailableRooms] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [gameService] = useState(() => new GameService());

  useEffect(() => {
    const handleStateUpdate = (state: GameState) => {
      console.log('Updating game state:', state);
      setGameState(state);
    };

    gameService.onStateUpdate(handleStateUpdate);
    gameService.onConnected(() => setIsConnected(true));

    gameService.start().then(() => console.log('Game service started')).catch(console.error);

    // For testing
    (window as any).setTestState = (state: GameState) => {
      console.log('Setting test state:', state);
      setGameState(state);
    };

    return () => {
      gameService.stop().catch(console.error);
    };
  }, [gameService]);

  const joinRoom = async (roomName: string, playerName: string) => {
    try {
      await gameService.joinRoom(roomName, playerName);
    } catch (error) {
      console.error('Join room error:', error);
      throw error;
    }
  };

  const startGame = async () => {
    await gameService.startGame();
  };

  const playCard = async (cardId: number, chosenColor?: string) => {
    await gameService.playCard(cardId, chosenColor);
  };

  const drawCard = async () => {
    await gameService.drawCard();
  };

  const passTurn = async () => {
    await gameService.passTurn();
  };

  const playerReady = async () => {
    await gameService.playerReady();
  };

  const refreshAvailableRooms = useCallback(async () => {
    try {
      const rooms = await gameService.getAvailableRooms();
      setAvailableRooms(rooms);
    } catch (error) {
      console.error('Failed to refresh available rooms:', error);
    }
  }, [gameService]);

  const value: GameContextType = {
    gameState,
    gameService,
    setGameState,
    availableRooms,
    refreshAvailableRooms,
    isConnected,
    joinRoom,
    startGame,
    playCard,
    drawCard,
    passTurn,
    playerReady,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};