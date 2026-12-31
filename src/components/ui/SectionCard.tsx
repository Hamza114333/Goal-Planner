import React from 'react';

interface SectionCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const SectionCard: React.FC<SectionCardProps> = ({
  children,
  className = '',
  padding = 'md',
}) => {
  const padMap = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-7',
  };

  return (
    <div
      className={`bg-surface border border-borderc rounded-2xl shadow-card ${padMap[padding]} ${className}`}
    >
      {children}
    </div>
  );
};

interface SectionHeaderProps {
  icon?: React.ReactNode;
  iconBg?: string;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  icon,
  iconBg = 'bg-emeraldBrand-50 text-emeraldBrand-600 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200',
  title,
  subtitle,
  badge,
  action,
}) => {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
      <div className="flex items-start gap-3 min-w-0">
        {icon && (
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display font-bold text-lg text-ink tracking-tight">{title}</h2>
            {badge}
          </div>
          {subtitle && <p className="text-sm text-ink-muted mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
