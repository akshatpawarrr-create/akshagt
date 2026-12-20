import React from 'react';
import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Toast: React.FC = () => {
  const { toast, dismissToast } = useStore();
  if (!toast) return null;

  const toneClass =
    toast.tone === 'error'
      ? 'bg-red-900 text-white border-red-800'
      : 'bg-[#111111] text-white border-[#2A2A28]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-[60] max-w-sm px-4 py-3 border shadow-lg flex items-center gap-3 text-xs font-medium tracking-wide animate-fade-in ${toneClass}`}
    >
      <span className="leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="text-white/70 hover:text-white cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
