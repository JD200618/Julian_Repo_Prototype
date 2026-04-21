"use client";
// app/Settings/page.tsx
//
// Non-technical:
// This page groups account information and basic accessibility preferences in
// one simple place so the customer and producer dashboards can both use it.
//
// Technical:
// - Reads the logged-in user from AuthContext
// - Saves accessibility preferences to localStorage
// - Keeps the UI simple instead of spreading settings across multiple pages

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { Navbar, Footer } from '../components/NavbarFooter';

type AccessibilitySettings = {
  language: string;
  colorTheme: 'classic' | 'forest' | 'ocean' | 'high-contrast';
};

const SETTINGS_KEY = 'glh_accessibility_settings';

export default function SettingsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [settings, setSettings] = useState<AccessibilitySettings>({
    language: 'English',
    colorTheme: 'classic',
  });
  const [savedMessage, setSavedMessage] = useState('');

  // This page belongs to the currently logged-in account.
  // If there is no account, we redirect back to login.
  useEffect(() => {
    if (!loading && !user) {
      router.replace('/AuthPage');
    }
  }, [loading, user, router]);

  // Restore saved accessibility choices on first load.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        setSettings(JSON.parse(raw));
      }
    } catch {
      localStorage.removeItem(SETTINGS_KEY);
    }
  }, []);

  // Save changes locally so both dashboards can reuse the same preferences.
  const updateSettings = (updates: Partial<AccessibilitySettings>) => {
    const next = { ...settings, ...updates };
    setSettings(next);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    setSavedMessage('Settings saved.');
  };

  useEffect(() => {
    if (!savedMessage) return;
    const timer = setTimeout(() => setSavedMessage(''), 2000);
    return () => clearTimeout(timer);
  }, [savedMessage]);

  if (loading || !user) {
    return (
      <main className="min-h-screen bg-[#8fd14f] flex items-center justify-center">
        <p className="font-black text-2xl text-black">Loading settings…</p>
      </main>
    );
  }

  const previewClass =
    settings.colorTheme === 'forest'
      ? 'bg-[#4c8435] text-white'
      : settings.colorTheme === 'ocean'
      ? 'bg-[#5da9e9] text-black'
      : settings.colorTheme === 'high-contrast'
      ? 'bg-black text-white border-white'
      : 'bg-[#d1e2a5] text-black';

  return (
    <main className="min-h-screen bg-[#8fd14f] flex flex-col">
      <Navbar />

      <section className="p-6 md:p-12 flex-grow">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-5xl font-black text-black">Settings</h1>
              <p className="font-bold text-black/70 mt-2">
                One settings page for the same logged-in account across customer and producer views.
              </p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <Link href="/CustomerDashboard" className="bg-[#ffef9a] border-4 border-black px-6 py-3 rounded-full font-black text-black hover:bg-white transition-all">
                Customer Dashboard
              </Link>
              {user.role === 'producer' && (
                <Link href="/ProducerDashboard" className="bg-white border-4 border-black px-6 py-3 rounded-full font-black text-black hover:bg-[#ffef9a] transition-all">
                  Producer Dashboard
                </Link>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="bg-white border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_rgba(0,0,0,1)]">
              <h2 className="text-3xl font-black text-black mb-4">Account Settings</h2>
              <div className="space-y-4 text-black">
                <div>
                  <p className="text-sm font-black uppercase">Username</p>
                  <p className="text-2xl font-black">{user.username}</p>
                </div>
                <div>
                  <p className="text-sm font-black uppercase">Display Name</p>
                  <p className="text-2xl font-black">{user.name || user.username}</p>
                </div>
                <div>
                  <p className="text-sm font-black uppercase">Role</p>
                  <p className="text-2xl font-black capitalize">{user.role}</p>
                </div>
                <div>
                  <p className="text-sm font-black uppercase">Loyalty Points</p>
                  <p className="text-2xl font-black">{user.loyalty_points ?? 0}</p>
                </div>
              </div>
            </section>

            <section className="bg-white border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_rgba(0,0,0,1)]">
              <h2 className="text-3xl font-black text-black mb-4">Accessibility Features</h2>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-black uppercase text-black mb-2">Change Language</label>
                  <select
                    value={settings.language}
                    onChange={(e) => updateSettings({ language: e.target.value })}
                    className="w-full border-4 border-black rounded-2xl px-4 py-3 font-black text-black bg-[#fffdf7]"
                  >
                    <option>English</option>
                    <option>French</option>
                    <option>Spanish</option>
                    <option>Welsh</option>
                  </select>
                  <p className="text-xs font-bold text-black/60 mt-2">
                    // The language preference is saved now so translated screens can use it later.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-black uppercase text-black mb-2">Color Change</label>
                  <select
                    value={settings.colorTheme}
                    onChange={(e) => updateSettings({ colorTheme: e.target.value as AccessibilitySettings['colorTheme'] })}
                    className="w-full border-4 border-black rounded-2xl px-4 py-3 font-black text-black bg-[#fffdf7]"
                  >
                    <option value="classic">Classic</option>
                    <option value="forest">Forest</option>
                    <option value="ocean">Ocean</option>
                    <option value="high-contrast">High Contrast</option>
                  </select>
                </div>

                <div className={`border-4 rounded-3xl p-5 ${previewClass}`}>
                  <p className="text-sm font-black uppercase">Preview</p>
                  <p className="text-2xl font-black mt-2">This is how your selected color mode feels.</p>
                  <p className="font-bold mt-2 opacity-80">Language: {settings.language}</p>
                </div>

                {savedMessage && (
                  <p className="font-black text-[#4c8435]">{savedMessage}</p>
                )}
              </div>
            </section>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
