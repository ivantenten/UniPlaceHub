import React from 'react';
import { BookMarked } from 'lucide-react';

export const Logo: React.FC<{ className?: string, hideText?: boolean }> = ({ className = '', hideText = false }) => {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/logo.png"
        alt="UniPlace Hub"
        className="w-8 h-8 object-contain"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
          e.currentTarget.nextElementSibling?.classList.remove('hidden');
        }}
      />
      <div className="hidden h-9 w-9 bg-brand-700 rounded-lg items-center justify-center shadow-sm flex-shrink-0">
        <BookMarked className="h-[18px] w-[18px] text-brand-50" strokeWidth={2} />
      </div>
      {!hideText && (
        <span className="font-serif font-semibold text-xl tracking-tight text-stone-900">
          UniPlace <span className="text-brand-700">Hub</span>
        </span>
      )}
    </div>
  );
};
