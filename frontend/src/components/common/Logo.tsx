import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
  onClick?: () => void;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showTagline = false,
  className = '',
  onClick,
}) => {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textClass = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-2.5 select-none ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      <div className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-sky-500 p-1.5 shadow-sm text-white ${iconSize}`}>
        {/* Leaf & Airflow SVG Icon */}
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full text-white"
        >
          {/* Stylized Leaf Silhouette */}
          <path
            d="M6 24C6 15 13 8 26 6C26 19 19 26 10 26C8.5 26 7.2 25.4 6 24Z"
            fill="currentColor"
            fillOpacity="0.9"
          />
          {/* Flowing Air Stream / Pure Current */}
          <path
            d="M8 19C12 18 16 14 18 8"
            stroke="#BAE6FD"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M12 23C15.5 22 19 18.5 21 14"
            stroke="#E0F2FE"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Smart Intelligence / AI Sensor Node */}
          <circle cx="21" cy="11" r="2.2" fill="#FFFFFF" />
          <circle cx="21" cy="11" r="3.5" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1" />
        </svg>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center">
          <span className={`font-bold tracking-tight text-slate-900 ${textClass}`}>
            Pavitra<span className="text-emerald-600">Air</span>
          </span>
          <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"></span>
        </div>
        {showTagline && (
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Breathe Pure. Live Better.
          </span>
        )}
      </div>
    </div>
  );
};
