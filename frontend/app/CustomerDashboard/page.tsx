"use client";
// app/CustomerDashboard/page.tsx
//
// Non-technical: The customer's personal area — shows their orders, loyalty points,
// and access to Offers. Includes a Log Out button to safely end the session.
//
// Technical: Protected route — redirects to /AuthPage if not logged in.
// A 4-second safety net prevents getting permanently stuck if layout.tsx is missing.
// Loyalty points are fetched fresh from orders.php and synced back to AuthContext.

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { Navbar, Footer } from '../components/NavbarFooter';

type Order = {
  id: number;
  name: string;
  producer: string;
  created_at: string;
  order_type: string;
  amount: string;
  cost: string;
  points: number;
};

export default function CustomerDashboard() {
  const { user, loading, logout, updateUser } = useAuth();
  const router = useRouter();

  const [orders,        setOrders]        = useState<Order[]>([]);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [fetchError,    setFetchError]    = useState('');
  const [loadingOrders, setLoadingOrders] = useState(true);
  // Safety net: if loading is still true after 4s (layout.tsx missing), redirect
  const [authTimedOut,  setAuthTimedOut]  = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAuthTimedOut(true), 4000);
    return () => clearTimeout(t);
  }, []);

  // Redirect to login if not logged in (waits for auth to resolve first)
  useEffect(() => {
    if ((!loading || authTimedOut) && !user) router.replace('/AuthPage');
  }, [user, loading, authTimedOut, router]);

  // Fetch orders + loyalty points from the backend
  useEffect(() => {
    if (!user?.id) return;
    setLoadingOrders(true);
    fetch(`http://localhost/api/orders.php?customer_id=${user.id}`)
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setOrders(data.orders ?? []);
          const pts = data.loyalty_points ?? 0;
          setLoyaltyPoints(pts);
          updateUser({ loyalty_points: pts }); // keeps navbar badge in sync
        } else {
          setFetchError('Could not load orders.');
        }
      })
      .catch(() => setFetchError('Could not connect to server. Check XAMPP is running.'))
      .finally(() => setLoadingOrders(false));
  }, [user?.id]);

  // The dashboard should greet the same account identifier the user logged in with.
  // Username is the safest visible label because it is always tied to the login identity.
  const welcomeLabel = user?.username?.trim() || user?.name?.trim() || 'Customer';

  // Clears state + localStorage then redirects. replace() blocks the Back button.
  const handleLogout = () => {
    logout();
    router.replace('/AuthPage');
  };

  if ((loading && !authTimedOut) || (!user && !authTimedOut)) {
    return (
      <main className="min-h-screen bg-[#8fd14f] flex items-center justify-center flex-col gap-4">
        <div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin" />
        <p className="font-black text-2xl text-black">Loading your dashboard…</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[#8fd14f] flex items-center justify-center">
        <p className="font-black text-2xl text-black">Redirecting to login…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-[#8fd14f]">
      <Navbar />

      <section className="bg-[#5da9e9] p-8 pt-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">

          <h1 className="text-6xl font-black text-black tracking-tight">
            Welcome{' '}
            <span className="text-black underline decoration-black italic">
              {welcomeLabel}
            </span>
          </h1>

          <div className="flex items-center gap-4 flex-wrap">
            {user.role === 'producer' && (
              <Link
                href="/ProducerDashboard"
                className="bg-[#5da9e9] border-4 border-black px-8 py-3 rounded-full font-black text-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-white transition-all"
              >
                Producer Dashboard
              </Link>
            )}

            <Link
              href="/Offers"
              className="bg-[#ffb238] border-4 border-black px-12 py-3 rounded-full font-black text-2xl text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-white transition-all"
            >
              Offers
            </Link>

            <Link
              href="/Settings"
              className="bg-white border-4 border-black px-8 py-3 rounded-full font-black text-2xl text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-[#d1e2a5] transition-all"
            >
              Settings
            </Link>

            <div className="bg-[#d1e2a5] border-4 border-black px-6 py-3 rounded-full font-black text-2xl text-black flex items-center gap-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              Loyalty points:{' '}
              <span className="bg-white border-2 border-black px-3 rounded-full text-black">{loyaltyPoints}</span>
            </div>

            {/* Log Out button — clears the session and sends the user back to login */}
            <button
              onClick={handleLogout}
              className="bg-[#ff5e3a] border-4 border-black px-8 py-3 rounded-full font-black text-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-white transition-all active:scale-95"
            >
              Log Out
            </button>
          </div>
        </div>
      </section>

      <section className="flex-grow p-6 md:p-12">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-black text-black mb-6 underline decoration-4 underline-offset-8">
            Dashboard
          </h2>

          <div className="bg-[#667538] border-8 border-black rounded-[40px] overflow-hidden shadow-[15px_15px_0px_0px_rgba(0,0,0,1)]">
            <div className="bg-[#4c8435] p-6 text-center border-b-8 border-black">
              <h3 className="text-5xl font-black text-black italic">Online Orders</h3>
            </div>

            <div className="p-6 md:p-10 space-y-6 max-h-[600px] overflow-y-auto custom-scrollbar">
              {loadingOrders ? (
                <div className="flex items-center justify-center py-16">
                  <p className="text-2xl font-black text-white">Loading your orders…</p>
                </div>
              ) : fetchError ? (
                <div className="flex items-center justify-center py-16">
                  <p className="text-xl font-black text-red-200">{fetchError}</p>
                </div>
              ) : orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-4">
                  <p className="text-2xl font-black text-white">No orders yet.</p>
                  <Link href="/shop-page" className="bg-[#ffb238] border-4 border-black px-10 py-3 rounded-full font-black text-xl hover:bg-white transition-all">
                    Start Shopping
                  </Link>
                </div>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="bg-[#8fd14f] border-4 border-black rounded-3xl p-4 flex flex-col md:flex-row items-center gap-6 hover:translate-x-2 transition-transform cursor-pointer group">
                    <div className="w-full md:w-40 h-32 bg-[#ffb238] border-4 border-black rounded-2xl flex items-center justify-center font-black text-2xl text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] group-hover:bg-white">
                      Item.img
                    </div>
                    <div className="flex-grow grid grid-cols-2 md:grid-cols-5 gap-4 w-full">
                      <div>
                        <p className="font-black text-black leading-tight">{order.name}</p>
                        <p className="font-bold text-black/70 text-sm">{order.producer}</p>
                        <p className="text-xs font-bold text-black/50 mt-1">
                          Purchased: {new Date(order.created_at).toLocaleDateString('en-GB')}
                        </p>
                      </div>
                      <div className="flex flex-col justify-center">
                        <span className="text-xs font-black uppercase">Order type</span>
                        <p className="text-xl font-black">{order.order_type}</p>
                      </div>
                      <div className="flex flex-col justify-center">
                        <span className="text-xs font-black uppercase">Amount</span>
                        <p className="text-xl font-black">{order.amount}</p>
                      </div>
                      <div className="flex flex-col justify-center">
                        <span className="text-xs font-black uppercase">Cost</span>
                        <p className="text-xl font-black">£{parseFloat(order.cost).toFixed(2)}</p>
                      </div>
                      <div className="flex flex-col justify-center items-end md:items-center">
                        <span className="text-xs font-black uppercase">Points</span>
                        <p className="text-2xl font-black text-[#ff5e3a]">+{order.points}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { display: none; }
        .custom-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </main>
  );
}
