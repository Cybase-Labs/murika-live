'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Cached data stays usable for a minute, so navigating back to a page
      // or refocusing the window no longer re-hits every endpoint.
      staleTime: 1000 * 60,
      gcTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});

export function Providers({ children }: { children: ReactNode }) {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}), { once: true });
    }
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      {offline && <div role="status" className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-2 border-b border-amber-300/20 bg-[#201a10] px-4 py-2.5 text-center text-sm font-medium text-amber-100"><WifiOff className="h-4 w-4 shrink-0" />You’re offline. Live data and payments will resume when your connection returns.</div>}
      {children}
    </QueryClientProvider>
  );
}
