"use client";
// app/AuthPage/page.tsx
//
// Non-technical: The login page. Enter your username and password to get in.
// After login, you're automatically sent to the right dashboard based on your role.
//
// Technical: Calls POST /api/login.php. On success, calls login() from AuthContext
// which saves the user to localStorage. Role-based routing: admin → /admin,
// producer → /ProducerDashboard, customer → /CustomerDashboard.
//
// THE INFINITE LOADING FIX: If this page is showing a green loading screen
// instead of the login form, it means app/layout.tsx is missing.
// Without layout.tsx, AuthProvider never runs so loading is always true.
// Add layout.tsx to fix it — see layout.tsx comments for details.

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { Navbar, Footer } from '../components/NavbarFooter';

export default function AuthPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [busy,     setBusy]     = useState(false);

  // If already logged in, skip the login page and go straight to the dashboard
  useEffect(() => {
    if (!loading && user) {
      if (user.role === 'admin')    { router.replace('/admin'); return; }
      if (user.role === 'producer') { router.replace('/ProducerDashboard'); return; }
      router.replace('/CustomerDashboard');
    }
  }, [user, loading, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password.'); return;
    }
    setBusy(true);
    setError('');
    try {
      const res  = await fetch('http://localhost/api/login.php', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (data.success) {
        login(data.user); // Saves to React state + localStorage
        // Route based on role
        if (data.user.role === 'admin')    { router.replace('/admin'); return; }
        if (data.user.role === 'producer') { router.replace('/ProducerDashboard'); return; }
        router.replace('/CustomerDashboard');
      } else {
        setError(data.error || 'Login failed. Please try again.');
      }
    } catch {
      setError('Could not connect to server. Make sure XAMPP is running.');
    } finally {
      setBusy(false);
    }
  };

  // While checking localStorage for an existing session — show brief loading state
  if (loading) {
    return (
      <main className="min-h-screen bg-[#8fd14f] flex items-center justify-center flex-col gap-4">
        <div className="w-10 h-10 border-4 border-black border-t-transparent rounded-full animate-spin" />
        <p className="font-black text-xl text-black">Loading…</p>
        <p className="text-sm font-bold text-black/60 max-w-xs text-center">
          If this screen doesn't disappear, make sure app/layout.tsx exists and wraps the app with AuthProvider.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-white overflow-hidden">
      <Navbar />

      <section className="flex-grow flex flex-col lg:flex-row w-full relative -mt-6 z-0">

        {/* Left panel — login form */}
        <div className="lg:w-1/2 bg-[#667538] flex flex-col justify-center items-center p-12 md:p-24 text-white rounded-r-[180px] lg:rounded-r-[220px] shadow-2xl z-20 lg:-mr-[170px] relative">
          <h1 className="text-5xl font-black mb-10 tracking-tight text-black">Login</h1>

          {error && (
            <div className="mb-6 p-4 border-4 border-black bg-red-400 font-black text-black rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] w-full max-w-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="bg-[#ff5e3a] border-4 border-black p-8 rounded-[60px] w-full max-w-lg shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] mb-10">
            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-2 border-b-2 border-black pb-2">
                <label className="text-xl font-black text-black whitespace-nowrap">Username:</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="bg-transparent border-none outline-none text-xl font-black text-black placeholder-black/60 w-full"
                />
              </div>
              <div className="flex items-center gap-2 border-b-2 border-black pb-2">
                <label className="text-xl font-black text-black whitespace-nowrap">Password:</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="bg-transparent border-none outline-none text-xl font-black text-black placeholder-black/60 w-full"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full bg-[#5da9e9] text-black border-4 border-black py-3 rounded-full font-black text-3xl hover:bg-white transition-all active:scale-95 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] disabled:opacity-60"
            >
              {busy ? 'Logging in…' : 'Login'}
            </button>
          </form>

          <div className="text-center space-y-4">
            <div>
              <h3 className="text-2xl font-black text-black mb-2">No account yet?</h3>
              <Link href="/Register" className="inline-block bg-[#ff5e3a] text-black border-4 border-black px-12 py-2 rounded-full font-black text-lg hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                Register
              </Link>
            </div>
            <Link href="/ForgotPassword" className="inline-block text-black font-bold underline underline-offset-2 hover:opacity-70 transition-opacity">
              Forgot password?
            </Link>
          </div>
        </div>

        {/* Right panel — background image */}
        <div className="hidden lg:block lg:flex-1 relative z-10 min-h-[600px]">
          <Image src="/farmer.png" alt="Fresh produce" fill className="object-cover object-center" priority unoptimized />
        </div>
        <div className="lg:hidden h-64 relative w-full z-10">
          <Image src="/farmer.png" fill className="object-cover" alt="Fresh produce" unoptimized />
        </div>
      </section>

      <Footer />
    </main>
  );
}
