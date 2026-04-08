import React from 'react';
import Popup from './Popup';
import Card from './Card';
import type { Card as CardType } from '../types/game';

interface PopupSpecialProps {
  clickHandler: (cardId: number, type: string) => void;
  card: CardType;
}

const PopupSpecial: React.FC<PopupSpecialProps> = ({ clickHandler, card }) => {
  const colors = ['r', 'y', 'g', 'b'];

  const isWild = card.type?.startsWith('k');

  const handleClick = (color: string) => {
    if (isWild) {
      clickHandler(card.id, color);
    } else {
      const number = card.type ? card.type.charAt(1) : '0';
      clickHandler(card.id, color + number);
    }
  };

  if (isWild) {
    return (
      <Popup>
        <div className="color-selection">
          <h3>Выберите цвет:</h3>
          <div className="color-buttons">
            {colors.map(color => (
              <button
                key={color}
                className={`color-button color-${color}`}
                onClick={() => handleClick(color)}
              >
                {color.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </Popup>
    );
  }

  // For action cards
  const number = card.type ? card.type.charAt(1) : '0';

  return (
    <Popup>
      <div className="row">
        {colors.map(color => (
          <div key={color} className="card-float">
            <Card
              card={{ ...card, type: color + number }}
              onClick={() => handleClick(color)}
              onTransitionFinish={() => {}}
              isInHand={false}
              isFaceDown={false}
            />
          </div>
        ))}
      </div>
    </Popup>
  );
};

export default PopupSpecial;