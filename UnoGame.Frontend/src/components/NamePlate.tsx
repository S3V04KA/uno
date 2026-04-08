import type { Player } from '../types/game';

interface Position {
  x: number;
  y: number;
}

interface NamePlateProps {
  client: Player;
  position: Position;
  isTurn?: boolean;
  playerNumber?: number;
}

const NamePlate: React.FC<NamePlateProps> = ({ client, position, isTurn = false, playerNumber }) => {
  return (
    <div
      className={`name-plate ${isTurn ? 'active' : ''}`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      {playerNumber && <span className="player-number">#{playerNumber}</span>}
      <span className="player-name">{client.name}</span>
      {isTurn && <span className="turn-indicator">→</span>}
    </div>
  );
};

export default NamePlate;