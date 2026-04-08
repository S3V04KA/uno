import React from 'react';
import Popup from './Popup';
import Card from './Card';
import Button from './Button';
import type { Card as CardType } from '../types/game';

interface PopupTakeProps {
  takeHandler: (cardId: number) => void;
  leaveHandler: (cardId: number) => void;
  card: CardType;
}

const PopupTake: React.FC<PopupTakeProps> = ({ takeHandler, leaveHandler, card }) => {
  const handleTake = () => {
    takeHandler(card.id);
  };

  const handleLeave = () => {
    leaveHandler(card.id);
  };

  return (
    <Popup>
      <div className="row">
        <div className="card-center">
          <Card
            card={card}
            onClick={() => {}}
            onTransitionFinish={() => {}}
            isInHand={false}
            isFaceDown={false}
          />
        </div>
      </div>
      <div className="button-float">
        <Button faIcon="arrow-circle-up" clickHandler={handleTake}>Взять</Button>
      </div>
      <div className="button-float">
        <Button faIcon="arrow-circle-down" clickHandler={handleLeave}>Положить</Button>
      </div>
    </Popup>
  );
};

export default PopupTake;