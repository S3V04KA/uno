import React, { useState, useEffect } from 'react';
import { useGame } from '../hooks/useGame';

const Authorize: React.FC = () => {
  const { gameState, joinRoom, availableRooms, refreshAvailableRooms, isConnected } = useGame();
  const [roomName, setRoomName] = useState('test');
  const [playerName, setPlayerName] = useState('Player' + Math.random().toString(36).substr(2, 9));
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);

  console.log('Authorize render, gameState:', gameState);

  // Load available rooms on mount
  useEffect(() => {
    refreshAvailableRooms();
  }, [refreshAvailableRooms]);

  // Hide if already joined a room
  if (gameState?.client && gameState.client.code !== undefined) {
    console.log('Hiding Authorize, code:', gameState.client.code);
    return null;
  }

  // Handle room selection
  const handleRoomSelect = (room: string) => {
    setSelectedRoom(room);
    setRoomName(room);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Submitting join form, room:', roomName, 'player:', playerName);
    if (!isConnected) {
      console.log('SignalR not connected');
      return;
    }
    if (roomName && playerName) {
      await joinRoom(roomName, playerName);
    } else {
      console.log('Missing roomName or playerName');
    }
  };

  return (
    <div className="authorize-overlay">
      <div className="authorize-container">
        <div className="rooms-list">
          <h3>Доступные комнаты</h3>
          <ul>
            {availableRooms.map((room) => (
              <li key={room} className={selectedRoom === room ? 'selected' : ''}>
                <button onClick={() => handleRoomSelect(room)}>{room}</button>
              </li>
            ))}
          </ul>
          <button onClick={refreshAvailableRooms} className="refresh-button">Обновить</button>
        </div>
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
                placeholder={selectedRoom ? `Выбрана: ${selectedRoom}` : "Введите название комнаты"}
                required
                disabled={selectedRoom !== null}
              />
              {selectedRoom && (
                <button type="button" onClick={() => setSelectedRoom(null)} className="clear-button">
                  Очистить выбор
                </button>
              )}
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
          </form>
        </div>
      </div>
    </div>
  );
};

export default Authorize;