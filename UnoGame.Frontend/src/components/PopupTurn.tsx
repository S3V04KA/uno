import React from 'react';
import Popup from './Popup';

const PopupTurn: React.FC = () => {
  return (
    <Popup>
      <div className="turn-message">
        Ваш ход!
      </div>
    </Popup>
  );
};

export default PopupTurn;