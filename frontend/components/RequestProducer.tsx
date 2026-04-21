"use client";
// ─────────────────────────────────────────────────────────────────────────────
// components/RequestProducer.tsx
// Place at: your-nextjs-project/components/RequestProducer.tsx
// Usage: <RequestProducer userId={user.id} />
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';

const API_BASE = 'http://localhost/api';

export default function RequestProducer({ userId }: { userId: number }) {
  const [info, setInfo]   = useState('');
  const [msg,  setMsg]    = useState('');
  const [busy, setBusy]   = useState(false);
  const [sent, setSent]   = useState(false);

  const sendRequest = async () => {
    if (!info.trim()) { setMsg('Please enter your shop / business name.'); return; }
    setBusy(true);
    setMsg('');
    try {
      const res  = await fetch(`${API_BASE}/producer_request.php`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ user_id: userId, business_info: info }),
      });
      const data = await res.json();
      if (data.success) {
        setMsg('✅ Request sent to Admin! You\'ll be notified once approved.');
        setSent(true);
      } else {
        setMsg(`❌ ${data.error}`);
      }
    } catch {
      setMsg('❌ Error connecting to server. Check XAMPP.');
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="p-6 border-4 border-black rounded-3xl bg-[#d1e2a5] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <p className="font-black text-xl text-[#4c8435]">✅ Application submitted!</p>
        <p className="font-bold text-sm mt-1">An admin will review your request shortly.</p>
      </div>
    );
  }

  return (
    <div className="p-6 border-4 border-black rounded-3xl bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
      <h3 className="text-xl font-black mb-2">Apply for Producer Status</h3>
      <p className="text-sm font-bold text-black/60 mb-4">
        Tell us about your business or farm and an admin will review your application.
      </p>
      <input
        className="w-full p-3 border-4 border-black rounded-xl mb-4 text-black font-bold focus:outline-none"
        placeholder="Enter your shop / farm name and a brief description…"
        value={info}
        onChange={(e) => setInfo(e.target.value)}
        disabled={busy}
        maxLength={500}
      />
      <button
        onClick={sendRequest}
        disabled={busy}
        className="bg-[#ff5e3a] font-black px-6 py-2 border-4 border-black rounded-full hover:bg-black hover:text-white transition-all disabled:opacity-50"
      >
        {busy ? 'Submitting…' : 'Submit to Admin'}
      </button>
      {msg && <p className="mt-3 font-bold text-sm">{msg}</p>}
    </div>
  );
}
