import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function BrandLogo({ variant = 'light', size = 'md', showTagline = false }: BrandLogoProps) {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';
  const textColor = variant === 'light' ? 'text-white' : 'text-[#061e47]';
  const subColor = variant === 'light' ? 'text-[#68a4f1]' : 'text-[#2b6ad0]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0`}
        aria-hidden="true"
      >
        {/* Outer rounded chat/video frame */}
        <rect
          x="2"
          y="4"
          width="36"
          height="28"
          rx="7"
          fill={variant === 'light' ? '#1f4591' : '#061e47'}
          stroke="#68a4f1"
          strokeWidth="1.75"
        />
        {/* Chat tail */}
        <path
          d="M11 31.5L7.5 36.5L17.5 31.5"
          fill={variant === 'light' ? '#1f4591' : '#061e47'}
          stroke="#68a4f1"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Interconnected network edges */}
        <line x1="12" y1="14" x2="21" y2="18" stroke="#68a4f1" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="12" y1="23" x2="21" y2="18" stroke="#68a4f1" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="21" y1="18" x2="29" y2="18" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
        {/* Interconnected nodes */}
        <circle cx="12" cy="14" r="2.75" fill="#68a4f1" />
        <circle cx="12" cy="23" r="2.75" fill="#68a4f1" />
        <circle cx="21" cy="18" r="3" fill="#ffffff" />
        {/* Video lens triangle */}
        <path d="M27.5 14.5L32.5 18L27.5 21.5V14.5Z" fill="#68a4f1" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`font-display font-bold tracking-tight ${textSize} ${textColor}`}>
          Node-Connect
        </span>
        {showTagline && (
          <span className={`text-[11px] font-medium mt-1 ${subColor}`}>
            Connecting Talent with Opportunities.
          </span>
        )}
      </span>
    </span>
  );
}
