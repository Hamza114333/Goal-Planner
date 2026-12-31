import React from 'react';

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  sublabel?: string;
  className?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  percent,
  size = 112,
  strokeWidth = 10,
  color = '#0F6E56',
  trackColor = 'rgba(100, 113, 107, 0.14)',
  label,
  sublabel,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span
          className="font-display font-bold tabular-nums text-ink"
          style={{
            fontSize:
              size >= 120
                ? 28
                : size >= 90
                ? 22
                : size >= 64
                ? 15
                : size >= 46
                ? 10.5
                : 9.5,
          }}
        >
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span
            className="text-ink-muted font-medium mt-0.5 px-1"
            style={{ fontSize: size >= 110 ? 11 : 9.5 }}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};
