import React, { useMemo, useState, useEffect } from 'react';
import { useGame } from '../hooks/useGame';
import type { Card as CardType, Player } from '../types/game';
import Card from './Card';

import NamePlate from './NamePlate';
import Board from './Board';
import PopupReady from './PopupReady';
import PopupWon from './PopupWon';
import PopupSpecial from './PopupSpecial';
import PopupTake from './PopupTake';
import PopupTurn from './PopupTurn';

// Config constants similar to Vue reference
const BOARD_WIDTH = window.innerWidth;
const BOARD_HEIGHT = window.innerHeight;
const DRAW_POS = { x: BOARD_WIDTH * 0.1875, y: BOARD_HEIGHT * 0.4 };
const DISCARD_POS = { x: BOARD_WIDTH / 2 - 46.5, y: BOARD_HEIGHT * 0.4 };
const OPPONENT_CARD_SCALE = 0.4;
const SELF_SCALE = 0.8;

const OWNER_DRAW_DECK = "draw";
const OWNER_DISCARD_DECK = "dsc";

const GameBoard: React.FC = () => {
  const { gameState, playCard, drawCard, passTurn, playerReady, setGameState } = useGame();
  const [specialCard, setSpecialCard] = useState<CardType | null>(null);
  const [isWaitingForUpdate, setIsWaitingForUpdate] = useState(false);
  const [showTurnPopup, setShowTurnPopup] = useState(false);

  console.log('GameBoard render, gameState:', gameState);

  // Reset waiting state when game state updates
  useEffect(() => {
    if (gameState?.game) {
      setIsWaitingForUpdate(false);
    }
  }, [gameState?.game]);

  // Timeout to reset waiting state if server doesn't respond
  useEffect(() => {
    if (isWaitingForUpdate) {
      const timeout = setTimeout(() => {
        console.log('Server response timeout, resetting waiting state');
        setIsWaitingForUpdate(false);
      }, 10000); // 10 seconds
      return () => clearTimeout(timeout);
    }
  }, [isWaitingForUpdate]);

  // Function to check if a card can be played
  const canPlayCard = (card: CardType, topCard: CardType | undefined): boolean => {
    if (!card.type) return false;

    // If no discard pile yet (start of game), any card can be played
    if (!topCard) return true;

    const cardColor = card.type[0];
    const cardValue = card.type.slice(1);
    const topColor = topCard.type ? (topCard.type[0] === 'k' ? (game.currentColor || null) : topCard.type[0]) : null;
    const topValue = topCard.type ? topCard.type.slice(1) : null;

    // Wild cards can always be played
    if (cardColor === 'k') return true;

    if (topCard.type && topCard.type[0] === 'k') {
        // For wild top card, only match color
        return cardColor === topColor;
    } else {
        // Match color or value
        return topColor ? (cardColor === topColor || cardValue === topValue) : false;
    }
  };

  // If no gameState yet, show connecting message
  if (!gameState) {
    return (
      <Board>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          color: 'white',
          fontSize: '24px'
        }}>
          Подключение к серверу...
        </div>
      </Board>
    );
  }

  // Only show if player has joined a room
  if (!gameState.client || gameState.client.code === undefined) {
    console.log('GameBoard not showing, no code');
    return null;
  }

  if (!gameState.game) {
    console.log('No game in state');
    return (
      <Board>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          color: 'white',
          fontSize: '24px'
        }}>
          Присоединились к комнате, ожидание данных игры...
        </div>
      </Board>
    );
  }

  const { game, clients } = gameState;

  // Determine if it's the current player's turn
  const isPlayerTurn = useMemo(() => {
    const currentPlayer = clients[game.currentTurnIndex];
    return currentPlayer?.name === gameState.client.name;
  }, [clients, gameState.client.name, game.currentTurnIndex]);

  // Find the top card on discard pile
  const topCard = useMemo(() => {
    const discardCards = game.cards.filter(c => c.owner === OWNER_DISCARD_DECK);
    console.log('Discard cards playedAt:', discardCards.map(c => ({id: c.id, playedAt: c.playedAt})));
    const sorted = discardCards.sort((a, b) => new Date(b.playedAt || 0).getTime() - new Date(a.playedAt || 0).getTime());
    // For initial card, prefer non-wild to avoid starting with wild; otherwise use real top
    const isInitial = discardCards.length === 1;
    const top = isInitial ? sorted.find(c => c.type && !c.type.startsWith('k')) || sorted[0] : sorted[0];
    console.log('topCard:', top);
    return top;
  }, [game.cards]);

  // Determine winner if not set by backend
  const winner = useMemo(() => {
    if (game.winner) return game.winner;
    if (!game.ready || game.cards.length === 0) return undefined;
    const winnerClient = clients.find(client => {
      const cardCount = game.cards.filter(c => c.owner === client.name).length;
      return cardCount === 0;
    });
    return winnerClient?.name;
  }, [game.winner, clients, game.cards, game.ready]);

  // Check if player has playable cards
  const hasPlayableCards = useMemo(() => {
    const handPlayable = gameState.client.hand?.some(card => canPlayCard(card, topCard)) ?? false;
    const takeOrLeavePlayable = gameState.client.takeOrLeave ? canPlayCard(gameState.client.takeOrLeave, topCard) : false;
    return handPlayable || takeOrLeavePlayable;
  }, [gameState.client.hand, gameState.client.takeOrLeave, topCard, canPlayCard]);

  // Calculate player positions
  const playerPositions = useMemo(() => {
    const positions: { [key: string]: { x: number; y: number; scale: number } } = {};
    const count = clients.length - 1;
    const marg = BOARD_WIDTH / count;
    let index = 0;
    const offsetFactors = {
      1: [0.033],
      2: [0.033, 0.033],
      3: [0.183, 0.033, 0.183],
      4: [0.183, 0.033, 0.183, 0.033]
    }[count] || [0.033];
    const offsets = offsetFactors.map(f => BOARD_HEIGHT * f);

    clients.forEach((client: Player) => {
      if (client.name === gameState.client.name) {
        positions[client.name] = {
          x: BOARD_WIDTH * 0.5,
          y: BOARD_HEIGHT - (BOARD_HEIGHT * 0.366),
          scale: SELF_SCALE
        };
      } else {
        positions[client.name] = {
          x: (marg / 2) + (index * marg),
          y: offsets[index] || (BOARD_HEIGHT * 0.033),
          scale: OPPONENT_CARD_SCALE
        };
        index++;
      }
    });
    return positions;
  }, [clients, gameState.client.name]);

  // Update card transforms based on owner
  const cardsWithTransforms = useMemo(() => {
    // Get all played cards for discard pile, sorted by playedAt desc, then by id desc
    const discardCards = game.cards
      .filter(card => card.owner === OWNER_DISCARD_DECK)
      .sort((a, b) => {
        const aTime = new Date(a.playedAt || 0).getTime();
        const bTime = new Date(b.playedAt || 0).getTime();
        if (aTime !== bTime) return bTime - aTime;
        return b.id - a.id;
      });

    return game.cards
      .filter(card => card.owner === OWNER_DRAW_DECK ||
        (card.owner === OWNER_DISCARD_DECK && discardCards.some(dc => dc.id === card.id)) ||
        clients.some(c => c.name === card.owner))
      .map(card => {
      let transform = { ...card.transform };

      switch (card.owner) {
        case OWNER_DRAW_DECK:
          transform.x = DRAW_POS.x + (5 - Math.random() * 10);
          transform.y = DRAW_POS.y + (5 - Math.random() * 10);
          transform.angle = 5 - Math.random() * 10;
          transform.z = 150;
          transform.scale = 1;
          break;
        case OWNER_DISCARD_DECK:
          transform.x = DISCARD_POS.x;
          transform.y = DISCARD_POS.y;
          transform.angle = 5 - Math.random() * 10;
          const discardIndex = discardCards.findIndex(dc => dc.id === card.id);
          transform.z = 200 + (discardCards.length - 1 - discardIndex); // Most recent has highest z
          transform.scale = 1;
          break;
        default:
          // Player hand
          if (card.owner && playerPositions[card.owner]) {
            const playerPos = playerPositions[card.owner];
            // Sort cards by type for this player
            const playerCards = game.cards
              .filter(c => c.owner === card.owner)
              .sort((a, b) => (a.type || '').localeCompare(b.type || ''));

            const cardIndex = playerCards.findIndex(c => c.id === card.id);
            const cardCount = playerCards.length;

            if (cardCount > 0) {
            const scale = playerPos.scale;
            const pivotSetting = card.owner === gameState.client.name ? BOARD_HEIGHT * 0.6 : BOARD_HEIGHT * 0.5;
              const angleRangeDiv = card.owner === gameState.client.name ? 10 : 9;
              const maxAngle = card.owner === gameState.client.name ? 25 : 35;

            let angleRange = (cardCount * 40) / angleRangeDiv;
            angleRange = Math.min(angleRange, maxAngle);

            const angleMin = -(angleRange / 2);
            const angleMax = (angleRange / 2);
            let angle;
            if (cardCount === 1) {
              angle = 0;
            } else {
              const angleStep = (angleMax - angleMin) / (cardCount - 1);
              angle = angleMin + (cardIndex * angleStep);
            }

              const cosi = (1 - Math.cos(angle * (Math.PI / 180))) * pivotSetting;
              const sini = Math.sin(angle * (Math.PI / 180)) * pivotSetting;

              transform.x = playerPos.x + sini;
              transform.y = playerPos.y + cosi;
              transform.angle = angle;
              transform.z = 50 + cardIndex;
              transform.scale = scale;
            }
          }
          break;
      }

      return { ...card, transform };
    });
  }, [game.cards, playerPositions, gameState.client.name]);

  const handleCardClick = async (card: CardType) => {
    console.log('handleCardClick called for card:', card);

    // Check if waiting for server update
    if (isWaitingForUpdate) {
      console.log('Waiting for server update');
      return;
    }

    // Check if it's the player's turn
    if (!isPlayerTurn) {
      console.log('Not player turn');
      return;
    }

    // Handle draw deck
    if (card.owner === OWNER_DRAW_DECK) {
      console.log('Drawing card');
      setIsWaitingForUpdate(true);
      try {
        await drawCard();
      } catch (error) {
        console.error('DrawCard failed:', error);
        setIsWaitingForUpdate(false);
        return;
      }
      return;
    }

    // Check if card belongs to current player
    if (card.owner !== gameState.client.name) {
      console.log('Card not owned by player');
      return;
    }

    // Check if card can be played
    if (!canPlayCard(card, topCard)) {
      console.log('Card cannot be played', card, topCard);
      return;
    }

    // Handle special cards
    if (card.type === 'kc' || card.type === 'kg') {
      console.log('Special card, setting specialCard');
      setSpecialCard(card);
      return;
    }

    // Optimistically update the card
    const originalOwner = card.owner;
    const originalPlayedAt = card.playedAt;
    card.owner = OWNER_DISCARD_DECK;
    card.playedAt = new Date().toISOString();

    // Play the card
    console.log('Playing card', card.id);
    setIsWaitingForUpdate(true);
    try {
      await playCard(card.id);
    } catch (error) {
      console.error('PlayCard failed:', error);
      // Revert optimistic update
      card.owner = originalOwner;
      card.playedAt = originalPlayedAt;
      setIsWaitingForUpdate(false);
      return;
    }


  };

  const handleSpecialCard = async (cardId: number, type: string) => {
    const card = game.cards.find(c => c.id === cardId);
    if (card) {
      setIsWaitingForUpdate(true);
      try {
        if (card.type?.startsWith('k')) {
          // For wild cards, don't change type, just play with chosen color
          await playCard(cardId, type);
        } else {
          // For action cards, change type and play
          card.type = type;
          await playCard(cardId);
        }
        setIsWaitingForUpdate(false);
      } catch (error) {
        console.error('Special PlayCard failed:', error);
        setIsWaitingForUpdate(false);
        return;
      }

      setSpecialCard(null);
    }
  };

  const handleTakeCard = async (_cardId?: number) => {
    setIsWaitingForUpdate(true);
    try {
      if (gameState.client.takeOrLeave) {
        const card = gameState.client.takeOrLeave;
        if (card.type === 'kc' || card.type === 'kg') {
          setSpecialCard(card);
          setIsWaitingForUpdate(false);
          return;
        } else {
          await playCard(card.id);
        }
      } else {
        await drawCard();
      }
      setGameState(prev => prev ? { ...prev, client: { ...prev.client, takeOrLeave: null } } : null);
      setIsWaitingForUpdate(false);
    } catch (error) {
      console.error('TakeCard failed:', error);
      setIsWaitingForUpdate(false);
    }
  };

  const handleLeaveCard = async (cardId?: number) => {
    setIsWaitingForUpdate(true);
    try {
      if (gameState.client.takeOrLeave) {
        await passTurn();
      } else if (cardId) {
        await playCard(cardId);
      }
      setGameState(prev => prev ? { ...prev, client: { ...prev.client, takeOrLeave: null } } : null);
      setIsWaitingForUpdate(false);
    } catch (error) {
      console.error('LeaveCard failed:', error);
      setIsWaitingForUpdate(false);
    }
  };

  // Calculate overlay visibility
  const overlayVisible = useMemo(() => {
    const visible = gameState?.client?.code !== undefined && gameState.game &&
      (!gameState.game.ready || winner || specialCard ||
        (!specialCard && gameState.client.takeOrLeave));
    console.log('overlayVisible:', visible, 'game.ready:', gameState?.game?.ready, 'client.ready:', gameState?.client?.ready, 'game:', !!gameState?.game, 'specialCard:', !!specialCard);
    return visible;
  }, [gameState, specialCard, winner]);

  // Show turn popup when it's player's turn
  useEffect(() => {
    if (isPlayerTurn && !overlayVisible) {
      setShowTurnPopup(true);
      const timeout = setTimeout(() => {
        setShowTurnPopup(false);
      }, 750);
      return () => clearTimeout(timeout);
    }
  }, [isPlayerTurn, overlayVisible]);



  // Calculate name plate positions
  const namePlatePositions = useMemo(() => {
    return clients.map((client: Player) => {
      const pos = playerPositions[client.name];
      if (pos) {
        return { x: pos.x, y: pos.y + (BOARD_HEIGHT * 0.15) };
      }
      return { x: 0, y: 0 };
    });
  }, [clients, playerPositions, gameState.client.name]);

  // If no cards yet, show waiting message
  if (game.cards.length === 0) {
    return (
      <Board>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          color: 'white',
          fontSize: '24px'
        }}>
          Ожидание начала игры...
        </div>
      </Board>
    );
  }

  return (
    <Board>


      {/* Cards */}
      {cardsWithTransforms.map((card) => (
        <Card
          key={card.id}
          card={card}
          onClick={handleCardClick}
          onTransitionFinish={() => {/* TODO: implement transition finish */}}
          isInHand={card.owner !== OWNER_DRAW_DECK && card.owner !== OWNER_DISCARD_DECK}
           isFaceDown={
             card.owner === OWNER_DRAW_DECK ||
             (card.owner !== OWNER_DRAW_DECK && card.owner !== OWNER_DISCARD_DECK && card.owner !== gameState.client.name)
           }
          isPlayable={card.owner === gameState.client.name && canPlayCard(card, topCard) && isPlayerTurn}
          isHighlighted={card.owner === OWNER_DRAW_DECK && !hasPlayableCards && isPlayerTurn}
        />
      ))}

      {/* Player name plates */}
      {game.ready && !winner && clients.map((client, index) => {
        const isTurn = index === game.currentTurnIndex;
        return (
          <NamePlate
            key={`client_${index}`}
            client={client}
            position={namePlatePositions[index]}
            isTurn={isTurn}
            playerNumber={index + 1}
          />
        );
      })}

      {/* Board overlay with popups */}
      {(overlayVisible || showTurnPopup) && (
        <div className="board-overlay">
          {showTurnPopup && (
            <PopupTurn />
          )}
          {!winner && !game.ready && (
            (() => {
              const showButton = !gameState.client?.ready;
              console.log('Rendering PopupReady, showButton:', showButton, 'client.ready:', gameState.client?.ready);
              return (
                <PopupReady
                  buttonHandler={playerReady}
                  showButton={showButton}
                />
              );
            })()
          )}
          {winner && (
            <PopupWon
              winner={winner}
              mainMenuHandler={() => setGameState(null)}
            />
          )}
          {specialCard && (
            <PopupSpecial
              clickHandler={handleSpecialCard}
              card={specialCard}
            />
          )}
          {!specialCard && gameState.client.takeOrLeave && (
            <PopupTake
              card={gameState.client.takeOrLeave}
              takeHandler={handleTakeCard}
              leaveHandler={handleLeaveCard}
            />
          )}
        </div>
      )}
    </Board>
  );
};

export default GameBoard;