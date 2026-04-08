import React from 'react';

interface PopupProps {
  children: React.ReactNode;
}

const Popup: React.FC<PopupProps> = ({ children }) => {
  return (
    <div className="popup">
      {children}
    </div>
  );
};

export default Popup;