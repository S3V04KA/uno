import { motion } from 'framer-motion';
import type { Card as CardType } from '../types/game';

interface CardProps {
  card: CardType;
  onClick: (card: CardType) => void;
  onTransitionFinish: () => void;
  isInHand: boolean;
  isFaceDown: boolean;
  isPlayable?: boolean;
  isHighlighted?: boolean;
}

const Card: React.FC<CardProps> = ({ card, onClick, onTransitionFinish, isInHand, isFaceDown, isPlayable = false, isHighlighted = false }) => {
  const { transform = { x: 0, y: 0, z: 0, angle: 0, scale: 1 }, type } = card;

  return (
    <motion.div
      className={`card ${isPlayable ? 'card-playable' : ''} ${isHighlighted ? 'card-highlighted' : ''}`}
      animate={{
        x: transform.x,
        y: transform.y,
        rotate: transform.angle,
        scale: transform.scale,
        zIndex: transform.z
      }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      onClick={() => onClick(card)}
      onAnimationComplete={onTransitionFinish}
      {...(isInHand && {
        whileHover: { scale: transform.scale * 1.05, y: transform.y - 10 },
        whileTap: { scale: transform.scale * 0.95 }
      })}
    >
      <div className={`inner ${type && !isFaceDown ? '' : 'hidden'}`}>
        <div className="card-front-face">
          {type && !isFaceDown && (
            <div className={`playing_card ${type}`}>
              <div></div>
              <div></div>
              <div></div>
            </div>
          )}
          {!isPlayable && isInHand && card.owner !== 'dsc' && <div className="overlay"></div>}
        </div>
        <div className="card-back-face"></div>
      </div>
    </motion.div>
  );
};

export default Card;