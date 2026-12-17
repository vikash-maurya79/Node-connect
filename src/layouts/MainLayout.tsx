import React from 'react';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';

export function MainLayout({ children, hideFooter = false }: { children: React.ReactNode; hideFooter?: boolean }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-[#061e47]">
      <Navbar />
      <main className="flex-1">{children}</main>
      {!hideFooter && <Footer />}
    </div>
  );
}
