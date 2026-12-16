import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 right-3 sm:right-auto sm:bottom-4 sm:left-4 z-50 flex items-center gap-2 rounded-lg bg-[#4d3812] border border-steam-warn px-3 py-2 text-xs font-semibold text-steam-warn shadow-2xl mb-[env(safe-area-inset-bottom)] max-w-md">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span className="leading-snug">
        Modo sin conexión — Guardando localmente hasta recuperar red.
      </span>
    </div>
  );
};
