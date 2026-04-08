import type { Player } from '../types/game';

interface ScoresProps {
  clients: Player[];
}

const Scores: React.FC<ScoresProps> = ({ clients }) => {
  return (
    <div className="scores">
      {clients.map((client, index) => (
        <div key={index} className="score-item">
          <span className="player-name">{client.name}</span>
          <span className="player-status">
            {client.ready ? 'Готов' : 'Не готов'}
          </span>
          <span className="card-count">
            Карты: {client.hand?.length || 0}
          </span>
        </div>
      ))}
    </div>
  );
};

export default Scores;