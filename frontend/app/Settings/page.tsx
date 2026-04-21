"use client";
// app/Settings/page.tsx
//
// Non-technical:
// This page keeps account controls and accessibility choices in one place.
// It stays simple: account basics, reset password, language, and light/dark mode.
//
// Technical:
// - Reads the logged-in user from AuthContext
// - Saves accessibility preferences to localStorage
// - Removes the extra display-name concept to keep identity simpler

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { Navbar, Footer } from '../components/NavbarFooter';

type AccessibilitySettings = {
  language: string;
  colorMode: 'light' | 'dark';
};

const SETTINGS_KEY = 'glh_accessibility_settings';

export default function SettingsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [settings, setSettings] = useState<AccessibilitySettings>({
    language: 'English',
    colorMode: 'light',
  });
  const [savedMessage, setSavedMessage] = useState('');

  // This page belongs to the current logged-in account.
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

  // Save changes locally so both dashboards can use the same preferences.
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
    settings.colorMode === 'dark'
      ? 'bg-black text-white border-white'
      : 'bg-white text-black border-black';

  return (
    <main className="min-h-screen bg-[#8fd14f] flex flex-col">
      <Navbar />

      <section className="p-6 md:p-12 flex-grow">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-5xl font-black text-black">Settings</h1>
              <p className="font-bold text-black/70 mt-2">
                One simple settings page for the same logged-in account across customer and producer views.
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
                  <p className="text-sm font-black uppercase">Role</p>
                  <p className="text-2xl font-black capitalize">{user.role}</p>
                </div>
                <div>
                  <p className="text-sm font-black uppercase">Loyalty Points</p>
                  <p className="text-2xl font-black">{user.loyalty_points ?? 0}</p>
                </div>

                {/* Reset password stays simple by reusing the existing forgot-password flow. */}
                <div className="pt-4 border-t-4 border-black/10">
                  <p className="text-sm font-black uppercase mb-2">Reset Password</p>
                  <p className="font-bold text-black/70 mb-4">
                    Use the password reset page to send a reset link to your account email.
                  </p>
                  <Link href="/ForgotPassword" className="inline-block bg-[#ff5e3a] border-4 border-black px-6 py-3 rounded-full font-black text-black hover:bg-white transition-all">
                    Reset Password
                  </Link>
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
                    // The language preference is saved now so translated screens can reuse it later.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-black uppercase text-black mb-2">Color Change</label>
                  <select
                    value={settings.colorMode}
                    onChange={(e) => updateSettings({ colorMode: e.target.value as AccessibilitySettings['colorMode'] })}
                    className="w-full border-4 border-black rounded-2xl px-4 py-3 font-black text-black bg-[#fffdf7]"
                  >
                    <option value="light">Light Mode</option>
                    <option value="dark">Dark Mode</option>
                  </select>
                </div>

                <div className={`border-4 rounded-3xl p-5 ${previewClass}`}>
                  <p className="text-sm font-black uppercase">Preview</p>
                  <p className="text-2xl font-black mt-2">This is how your selected mode feels.</p>
                  <p className="font-bold mt-2 opacity-80">Language: {settings.language}</p>
                  <p className="font-bold opacity-80">Mode: {settings.colorMode === 'dark' ? 'Dark Mode' : 'Light Mode'}</p>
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
