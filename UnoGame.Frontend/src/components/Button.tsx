import React from 'react';

interface ButtonProps {
  faIcon?: string;
  clickHandler: () => void;
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ faIcon, clickHandler, children }) => {
  return (
    <div className="button" onClick={clickHandler}>
      {faIcon && <i className={`fa fa-${faIcon}`}></i>} {children}
    </div>
  );
};

export default Button;