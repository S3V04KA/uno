import React, { useState } from 'react';
import { useGame } from '../hooks/useGame';

const Authorize: React.FC = () => {
  const { gameState, joinRoom } = useGame();
  const [roomName, setRoomName] = useState('test');
  const [playerName, setPlayerName] = useState('Player' + Math.random().toString(36).substr(2, 9));

  console.log('Authorize render, gameState:', gameState);

  // Hide if already joined a room
  if (gameState?.client && gameState.client.code !== undefined) {
    console.log('Hiding Authorize, code:', gameState.client.code);
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Submitting join form, room:', roomName, 'player:', playerName);
    if (roomName && playerName) {
      await joinRoom(roomName, playerName);
    } else {
      console.log('Missing roomName or playerName');
    }
  };

  return (
    <div className="authorize-overlay">
      <div className="authorize-form">
        <h2>Присоединиться к комнате игры</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="roomName">Название комнаты:</label>
            <input
              type="text"
              id="roomName"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Введите название комнаты"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="playerName">Ваше имя:</label>
            <input
              type="text"
              id="playerName"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Введите ваше имя"
              required
            />
          </div>
          <button type="submit" className="join-button">
            Присоединиться к комнате
          </button>
          <button type="button" onClick={() => console.log('Force refresh')} className="join-button" style={{ marginTop: '10px' }}>
            Принудительное обновление
          </button>
        </form>
      </div>
    </div>
  );
};

export default Authorize;