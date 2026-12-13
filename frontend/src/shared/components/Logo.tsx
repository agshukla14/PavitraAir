import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
  onClick?: () => void;
  dark?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showTagline = false,
  className = '',
  onClick,
  dark = false,
}) => {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textClass = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  const content = (
    <>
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

      <div className="flex flex-col text-left">
        <div className="flex items-center">
          <span className={`font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-900'} ${textClass}`}>
            Pavitra<span className={dark ? 'text-emerald-400' : 'text-emerald-700'}>Air</span>
          </span>
          <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse"></span>
        </div>
        {showTagline && (
          <span className={`text-[10px] font-medium uppercase tracking-wider ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
            Breathe Pure. Live Better.
          </span>
        )}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={showTagline ? 'PavitraAir: Breathe Pure. Live Better.' : 'PavitraAir'}
        className={`inline-flex items-center gap-2.5 select-none cursor-pointer focus-visible:outline-emerald-600 rounded-xl transition-opacity hover:opacity-95 ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {content}
    </div>
  );
};
