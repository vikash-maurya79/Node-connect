import React, { useState } from 'react';
import { getInitials } from '../utils/helpers';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  showOnline?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export function Avatar({ src, name, size = 'md', isOnline, showOnline = false }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={`relative inline-flex shrink-0 rounded-full ${SIZE_CLASSES[size]}`}>
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full rounded-full object-cover border border-slate-200 bg-slate-100"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-full bg-[#1f4591] text-white font-display font-semibold tracking-tight border border-[#2b6ad0]">
          {getInitials(name)}
        </span>
      )}
      {showOnline && (
        <span
          title={isOnline ? 'Online' : 'Offline'}
          className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
            isOnline ? 'bg-emerald-500' : 'bg-slate-300'
          }`}
        />
      )}
    </span>
  );
}
