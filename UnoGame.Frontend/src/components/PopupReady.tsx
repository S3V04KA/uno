import React from 'react';
import Popup from './Popup';
import Button from './Button';

interface PopupReadyProps {
  buttonHandler: () => void;
  showButton: boolean;
}

const PopupReady: React.FC<PopupReadyProps> = ({ buttonHandler, showButton }) => {
  console.log('PopupReady render, showButton:', showButton);
  return (
    <Popup>
      <div className="row">
        <div className="wait-message">Ожидание начала игры</div>
      </div>
      {showButton && (
        <div className="row">
          <div className="spacer"></div>
          <Button faIcon="paper-plane" clickHandler={buttonHandler}>Готов!</Button>
        </div>
      )}
    </Popup>
  );
};

export default PopupReady;