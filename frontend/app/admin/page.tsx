"use client";
// ─────────────────────────────────────────────────────────────────────────────
// admin/page.tsx — Admin approval dashboard
//
// BUG FIX (Issue #2 — Admin not accessible / Issue #22 — Admin can't logout):
// Original version had NO Navbar, NO Footer, NO role protection, NO logout.
// Any logged-in user could navigate to /admin and approve/reject requests.
//
// FIXES APPLIED:
//   - Role guard: only admins reach this page; others redirect to homepage
//   - Navbar and Footer added for consistent layout
//   - Logout button added so admin can end their session
//   - router.replace() used so back button doesn't return to admin after logout
//
// Calls: GET  http://localhost/api/admin_actions.php  → list pending requests
//        POST http://localhost/api/admin_actions.php  → approve or reject one
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { Navbar, Footer } from '../components/NavbarFooter';

export default function AdminPage() {
  const { user, loading, logout } = useAuth();
  const router  = useRouter();

  const [list,        setList]        = useState<any[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [producers,   setProducers]   = useState<any[]>([]);
  const [loadingProducers, setLoadingProducers] = useState(true);
  const [selectedProducer, setSelectedProducer] = useState('');
  const [itemName, setItemName] = useState('');
  const [requestNote, setRequestNote] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestMsg, setRequestMsg] = useState('');
  const [productRequests, setProductRequests] = useState<any[]>([]);
  const [loadingProductRequests, setLoadingProductRequests] = useState(true);

  // ── Role protection ────────────────────────────────────────────────────────
  // Non-admins are redirected to the homepage immediately.
  // router.replace() overwrites the browser history so pressing Back doesn't
  // return to this page after being redirected.
  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.replace('/');
    }
  }, [user, loading, router]);

  // Only fetch requests once we've confirmed the user is an admin
  useEffect(() => {
    if (user?.role === 'admin') {
      getPending();
      loadProducers();
      loadProductRequests();
    }
  }, [user]);

  // ── Fetch pending producer applications ────────────────────────────────────
  // cache: 'no-store' means we always get fresh data from the database —
  // never a stale cached version of a request that was already processed
  const getPending = async () => {
    setLoadingList(true);
    try {
      const res  = await fetch('http://localhost/api/admin_actions.php', { cache: 'no-store' });
      const data = await res.json();
      if (data.error) {
        console.error('Server error:', data.error);
        setList([]);
      } else {
        // Array.isArray guard prevents crash if server returns an unexpected format
        setList(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load requests:', err);
      setList([]);
    } finally {
      setLoadingList(false);
    }
  };

  const loadProducers = async () => {
    setLoadingProducers(true);
    try {
      const res = await fetch('http://localhost/api/product_requests.php?mode=producers', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setProducers(data.producers ?? []);
      else setProducers([]);
    } catch {
      setProducers([]);
    } finally {
      setLoadingProducers(false);
    }
  };

  const loadProductRequests = async () => {
    setLoadingProductRequests(true);
    try {
      const res = await fetch('http://localhost/api/product_requests.php?mode=all', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setProductRequests(data.requests ?? []);
      else setProductRequests([]);
    } catch {
      setProductRequests([]);
    } finally {
      setLoadingProductRequests(false);
    }
  };

  // ── Approve or reject a producer application ──────────────────────────────
  // Refreshes the list after processing so the handled request disappears
  const decider = async (requestId: number, action: 'approve' | 'reject') => {
    try {
      const res = await fetch('http://localhost/api/admin_actions.php', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ id: requestId, action }),
      });
      const result = await res.json();
      if (result.success) {
        alert(`Request ${action === 'approve' ? 'Approved ✅' : 'Rejected ❌'}`);
        getPending(); // Refresh the list so the processed entry disappears
      } else {
        alert('Error: ' + (result.error || 'Something went wrong'));
      }
    } catch {
      alert('Connection failed. Make sure XAMPP is running.');
    }
  };

  // ── Logout ─────────────────────────────────────────────────────────────────
  // Clears React state + localStorage then goes to login.
  // router.replace prevents the Back button from returning here.
  const handleLogout = () => {
    logout();
    router.replace('/AuthPage');
  };

  const sendProductRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProducer || !itemName.trim()) {
      setRequestMsg('Choose a producer and enter the product name.');
      return;
    }

    setSendingRequest(true);
    setRequestMsg('');
    try {
      const res = await fetch('http://localhost/api/product_requests.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admin_id: user?.id,
          producer_id: Number(selectedProducer),
          item_name: itemName.trim(),
          request_note: requestNote.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setRequestMsg('✅ Product request sent to producer.');
        setItemName('');
        setRequestNote('');
        loadProductRequests();
      } else {
        setRequestMsg(`❌ ${data.message || 'Could not send request.'}`);
      }
    } catch {
      setRequestMsg('❌ Could not connect to server.');
    } finally {
      setSendingRequest(false);
    }
  };

  // Show loading state while auth initialises
  if (loading || !user) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-2xl font-bold text-gray-600">Checking permissions…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 flex flex-col">
      <Navbar />

      <div className="p-10 flex-grow text-black pb-24">
        <div className="max-w-4xl mx-auto">

          {/* Header row with admin info + logout button */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10">
            <div>
              <h1 className="text-5xl font-black tracking-tight">Admin Dashboard</h1>
              <p className="text-gray-500 font-bold mt-1">
                Logged in as{' '}
                <span className="text-[#4c8435]">@{user.username}</span>
                <span className="text-gray-400"> (admin)</span>
              </p>
            </div>
            {/* Logout button — clears session and redirects to login */}
            <button
              onClick={handleLogout}
              className="bg-[#ff5e3a] border-4 border-black px-8 py-3 rounded-full font-black text-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-white transition-all active:scale-95"
            >
              Log Out
            </button>
          </div>

          {/* ── Pending producer applications ─────────────────────────────── */}
          <h2 className="text-3xl font-black text-black mb-6 underline underline-offset-8 decoration-4">
            Pending Producer Requests
          </h2>

          {/* Loading state */}
          {loadingList ? (
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 border-4 border-black border-t-transparent rounded-full animate-spin" />
              <p className="text-2xl font-bold text-gray-600">Loading requests…</p>
            </div>

          /* No pending requests */
          ) : list.length === 0 ? (
            <div className="bg-white border-4 border-black p-10 rounded-[40px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <p className="text-2xl font-black text-gray-400">No pending producer requests.</p>
              <p className="text-gray-400 font-bold mt-2">
                New applications will appear here when submitted by customers.
              </p>
            </div>

          /* List of pending applications */
          ) : (
            <div className="space-y-6">
              {list.map((u: any) => (
                <div
                  key={u.id}
                  className="bg-white border-4 border-black p-8 flex flex-col md:flex-row justify-between items-start md:items-center rounded-[30px] shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] gap-6"
                >
                  {/* Applicant info */}
                  <div>
                    <p className="text-sm font-black text-gray-400">REQUEST ID: {u.id} · USER ID: {u.user_id}</p>
                    <h3 className="font-black text-3xl text-[#4c8435] mt-1">@{u.username}</h3>
                    {u.email && (
                      <p className="font-bold text-gray-500 text-sm">{u.email}</p>
                    )}
                    <p className="font-bold text-lg italic mt-2 text-gray-700">
                      &ldquo;{u.business_info}&rdquo;
                    </p>
                  </div>

                  {/* Approve / Reject buttons */}
                  <div className="flex gap-4 shrink-0">
                    <button
                      onClick={() => decider(u.id, 'approve')}
                      className="bg-green-400 px-8 py-3 border-4 border-black font-black rounded-full shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-green-300 transition-all active:scale-95"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => decider(u.id, 'reject')}
                      className="bg-red-400 px-8 py-3 border-4 border-black font-black rounded-full shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-red-300 transition-all active:scale-95"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <h2 className="text-3xl font-black text-black mt-14 mb-6 underline underline-offset-8 decoration-4">
            Request Products from Producers
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6">
            <form onSubmit={sendProductRequest} className="bg-white border-4 border-black p-8 rounded-[30px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-4">
              <div>
                <label className="block font-black text-sm mb-2">Choose a Producer</label>
                <select
                  value={selectedProducer}
                  onChange={(e) => setSelectedProducer(e.target.value)}
                  className="w-full border-4 border-black rounded-2xl px-4 py-3 font-bold text-black bg-white"
                >
                  <option value="">Select a producer…</option>
                  {producers.map((producer: any) => (
                    <option key={producer.id} value={producer.id}>
                      @{producer.username} - {producer.name} {producer.surname}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-black text-sm mb-2">Requested Product</label>
                <input
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Organic carrots"
                  className="w-full border-4 border-black rounded-2xl px-4 py-3 font-bold text-black bg-white placeholder:text-gray-500"
                />
              </div>

              <div>
                <label className="block font-black text-sm mb-2">Request Note</label>
                <textarea
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="Add quantity, timing, or special notes…"
                  className="w-full min-h-[120px] border-4 border-black rounded-2xl px-4 py-3 font-bold text-black bg-white placeholder:text-gray-500"
                />
              </div>

              {requestMsg && <p className="font-black text-sm text-black">{requestMsg}</p>}

              <button
                type="submit"
                disabled={sendingRequest || loadingProducers}
                className="bg-[#4c8435] text-white border-4 border-black px-8 py-3 rounded-full font-black text-lg hover:brightness-110 transition-all active:scale-95 disabled:opacity-60"
              >
                {sendingRequest ? 'Sending…' : 'Send Product Request'}
              </button>
            </form>

            <div className="bg-white border-4 border-black p-8 rounded-[30px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <h3 className="text-2xl font-black mb-4">Approved Producers</h3>
              {loadingProducers ? (
                <p className="font-bold text-gray-500">Loading producers…</p>
              ) : producers.length === 0 ? (
                <p className="font-bold text-gray-400">No approved producers yet.</p>
              ) : (
                <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2">
                  {producers.map((producer: any) => (
                    <div key={producer.id} className="border-4 border-black rounded-2xl p-4 bg-[#f6f8eb]">
                      <p className="font-black text-xl text-[#4c8435]">@{producer.username}</p>
                      <p className="font-bold text-black">{producer.name} {producer.surname}</p>
                      <p className="text-sm font-bold text-gray-500">{producer.email}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <h2 className="text-3xl font-black text-black mt-14 mb-6 underline underline-offset-8 decoration-4">
            Sent Product Requests
          </h2>

          <div className="bg-white border-4 border-black p-8 rounded-[30px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            {loadingProductRequests ? (
              <p className="font-bold text-gray-500">Loading sent requests…</p>
            ) : productRequests.length === 0 ? (
              <p className="font-bold text-gray-400">No product requests sent yet.</p>
            ) : (
              <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2">
                {productRequests.map((request: any) => (
                  <div key={request.id} className="border-4 border-black rounded-2xl p-4 bg-[#f9fbef] flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div>
                      <p className="font-black text-xl text-black">{request.item_name}</p>
                      <p className="font-bold text-[#4c8435] mt-1">
                        Producer: @{request.producer_username} ({request.producer_name} {request.producer_surname})
                      </p>
                      {request.request_note && (
                        <p className="font-bold text-black mt-2">{request.request_note}</p>
                      )}
                      <p className="text-sm font-bold text-gray-500 mt-2">
                        Sent {new Date(request.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <span className={`inline-block self-start px-4 py-2 rounded-full border-2 border-black font-black text-sm uppercase ${
                      request.status === 'accepted'
                        ? 'bg-green-300 text-black'
                        : request.status === 'declined'
                        ? 'bg-red-300 text-black'
                        : request.status === 'fulfilled'
                        ? 'bg-[#5da9e9] text-black'
                        : 'bg-[#ffef9a] text-black'
                    }`}>
                      {request.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      <Footer />
    </main>
  );
}
