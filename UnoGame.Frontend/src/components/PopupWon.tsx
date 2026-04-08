import React from 'react';
import Popup from './Popup';
import Button from './Button';

interface PopupWonProps {
  winner: string;
  mainMenuHandler?: () => void;
}

const PopupWon: React.FC<PopupWonProps> = ({ winner, mainMenuHandler }) => {
  return (
    <Popup>
      <div className="row">
        <div className="won-message">{winner} победил!</div>
      </div>

      {mainMenuHandler && (
        <div className="row">
          <Button faIcon="home" clickHandler={mainMenuHandler}>Главное меню</Button>
        </div>
      )}
    </Popup>
  );
};

export default PopupWon;