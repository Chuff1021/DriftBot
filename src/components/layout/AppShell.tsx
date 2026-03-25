'use client';

import Sidebar from './Sidebar';
import Header from './Header';
import { useAppStore } from '@/lib/store';
import { useSSE } from '@/hooks/useSSE';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { sidebarOpen } = useAppStore();

  // Connect to SSE stream for real-time updates
  useSSE();

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <Sidebar />
      <Header />
      <main
        className="pt-14 min-h-screen transition-all"
        style={{ marginLeft: sidebarOpen ? '220px' : '0' }}
      >
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
