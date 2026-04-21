// app/layout.tsx  ← MUST be at this exact path in your Next.js project
//
// ─── WHY THIS FILE FIXES THE INFINITE LOADING SCREEN ───────────────────────
// Without this file, useAuth() returns { loading: true } forever because
// AuthProvider never runs — so the loading flag is never set to false.
// Every page that checks "if (loading) return <spinner>" gets permanently stuck.
//
// Non-technical: Think of this as the front entrance all pages pass through.
// It makes "who is logged in" and "what's in the basket" available to every
// single page automatically — without having to set it up per page.
//
// Technical: Next.js App Router root layout. Wraps every route with:
//   AuthProvider — reads localStorage on startup, sets loading=false, exposes user
//   CartProvider — holds the shopping cart in memory for every page
// ─────────────────────────────────────────────────────────────────────────────

import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';

export const metadata: Metadata = {
  title: 'Greenfield Local Hub',
  description: 'Fresh local produce from our cooperative of farmers.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* AuthProvider must wrap CartProvider so auth state is resolved first */}
        <AuthProvider>
          <CartProvider>
            {children}
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
