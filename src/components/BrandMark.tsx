import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-9 h-6' }) => {
  return (
    <svg
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left bar */}
      <path d="M4 10H28L56 62H38L16 22H4V10Z" fill="#C41414" />
      {/* Middle bar */}
      <path d="M34 10H54L82 62H64L42 22H34V10Z" fill="#C41414" />
      {/* Right bar with foot */}
      <path d="M62 10H82L104 50H116V62H92L70 22H62V10Z" fill="#C41414" />
    </svg>
  );
};

export const GoldenArcBackdrop: React.FC = () => {
  return (
    <svg
      viewBox="0 0 900 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="pointer-events-none absolute -top-12 right-0 w-[680px] max-w-full opacity-35"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="goldGlow" cx="72%" cy="22%" r="68%">
          <stop offset="0%" stopColor="#C4A35A" stopOpacity="0.4" />
          <stop offset="55%" stopColor="#C4A35A" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#C4A35A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="640" cy="120" rx="420" ry="220" fill="url(#goldGlow)" />
      <path
        d="M120 350 C 310 310, 560 220, 880 38"
        stroke="#C4A35A"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeDasharray="2 7"
      />
      <path
        d="M190 382 C 380 330, 610 245, 895 72"
        stroke="#C4A35A"
        strokeOpacity="0.28"
        strokeWidth="1"
        strokeDasharray="1 5"
      />
      <path
        d="M270 405 C 450 352, 660 272, 900 112"
        stroke="#C41414"
        strokeOpacity="0.32"
        strokeWidth="1"
        strokeDasharray="2 9"
      />
    </svg>
  );
};
