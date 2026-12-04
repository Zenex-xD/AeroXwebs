import React from 'react';

export const AeroXLogo: React.FC<{ className?: string }> = ({ className = 'w-[110px] sm:w-[130px] h-auto shrink-0 object-contain text-left' }) => {
  return (
    <img
      src="/assets/aistudio/IMG_7243_b3c4cfcb.png"
      alt="AeroX"
      className={className}
    />
  );
};
