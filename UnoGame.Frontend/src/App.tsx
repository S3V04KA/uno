import { GameProvider, useGame } from './hooks/useGame';
import GameBoard from './components/GameBoard';
import Authorize from './components/Authorize';
import './App.css';

function App() {
  console.log('App render');
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}

function AppContent() {
  const { gameState } = useGame();
  console.log('AppContent render, has code:', !!gameState?.client?.code);

  return (
    <div className="frame">
      {gameState?.client?.code !== undefined ? <GameBoard /> : <Authorize />}
    </div>
  );
}

export default App;
