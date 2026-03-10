import { ReactNode } from 'react';
import AppSidebar from './AppSidebar';

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <AppSidebar />
      <main className="ml-[240px] min-h-screen">
        <div className="px-8 py-6">{children}</div>
      </main>
    </div>
  );
}
