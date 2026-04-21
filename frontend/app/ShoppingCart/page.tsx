"use client";
// app/ShoppingCart/page.tsx
//
// Non-technical: The basket page shows what you've added, lets you change
// quantities, and sends you to the payment page to complete your purchase.
// Points you'll earn are shown next to every item and in a totals box (Issue #21).
//
// Technical:
//   - Uses CartContext.tsx API: cart, updateQty, clearCart, total, itemCount
//   - "Continue to Payment" routes to /payment (not directly to orders.php)

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TrashIcon, StarIcon } from '@heroicons/react/24/solid';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { Navbar, Footer } from '../components/NavbarFooter';

export default function ShoppingCartPage() {
  const { cart, removeFromCart, updateQty, clearCart, total } = useCart();
  const { user } = useAuth();
  const router   = useRouter();

  const [orderType,     setOrderType]     = useState<'Online' | 'Delivery' | 'Pickup'>('Online');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');

  // Minimum selectable date for delivery/pickup scheduling = tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  // Loyalty now follows a simple purchase-total rule instead of per-item guesses.
  const totalPoints = Math.floor(total / 10) * 10;

  // Routes to /payment — payment page handles order submission, points, and clearCart
  const handleContinue = () => {
    if (!user) { router.push('/AuthPage'); return; }

    if (orderType !== 'Online' && (!scheduledDate || !scheduledTime)) {
      return;
    }

    sessionStorage.setItem('glh_checkout_options', JSON.stringify({
      orderType,
      scheduledDate,
      scheduledTime,
    }));

    router.push('/payment');
  };

  // ── Empty basket ────────────────────────────────────────────────────────────
  if (cart.length === 0) {
    return (
      <main className="min-h-screen bg-[#8aaa45] flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-6 p-12">
          <p className="text-5xl font-black text-black">Your basket is empty</p>
          <p className="text-xl font-bold text-black/70">Add some products from the shop to get started</p>
          <Link href="/shop-page" className="bg-[#ffb238] border-4 border-black px-12 py-4 rounded-full font-black text-2xl hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            Browse Shop
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#8aaa45] flex flex-col">
      <Navbar />

      <section className="flex-grow p-6 md:p-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl font-black text-black mb-8 tracking-tight">Your Basket</h1>

          {/* ── Cart item rows ──────────────────────────────────────────── */}
          <div className="space-y-4 mb-8">
            {cart.map((item) => {
              const lineTotal  = parseFloat(item.price.replace(/[^0-9.]/g, '')) * item.cartQty;
              const atMaxStock = item.cartQty >= item.quantity;

              return (
                <div key={item.id} className="bg-white border-4 border-black rounded-3xl p-5 flex flex-col sm:flex-row items-center gap-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">

                  {/* Product image or name placeholder */}
                  <div className="w-24 h-24 bg-[#e8530d] border-4 border-black rounded-2xl overflow-hidden shrink-0 flex items-center justify-center">
                    {item.image ? (
                      <Image src={item.image} alt={item.name} width={96} height={96} className="object-cover w-full h-full" unoptimized />
                    ) : (
                      <span className="text-white font-black text-xs text-center px-1">{item.name}</span>
                    )}
                  </div>

                  {/* Name, producer, price, per-item points (Issue #21) */}
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-black text-xl truncate">{item.name}</p>
                    <p className="font-bold text-black/60 text-sm">{(item as any).producer || 'Local Producer'}</p>
                    <p className="font-bold text-[#4c8435] text-lg mt-1">{item.price} each</p>
                    <p className="text-xs text-black/60 font-black mt-0.5">
                      Stock available: {item.quantity}
                    </p>
                  </div>

                  {/* Quantity − / + controls */}
                  <div className="flex items-center gap-3">
                    <button onClick={() => updateQty(item.id, item.cartQty - 1)} className="w-9 h-9 rounded-full bg-[#ff5e3a] border-2 border-black font-black text-white flex items-center justify-center hover:brightness-110 text-xl">−</button>
                    <span className="font-black text-black text-xl w-8 text-center">{item.cartQty}</span>
                    <button onClick={() => updateQty(item.id, item.cartQty + 1)} disabled={atMaxStock} className="w-9 h-9 rounded-full bg-[#4c8435] border-2 border-black font-black text-white flex items-center justify-center hover:brightness-110 text-xl disabled:opacity-40 disabled:cursor-not-allowed">+</button>
                  </div>

                  {/* Line total */}
                  <div className="text-right shrink-0">
                    <p className="font-black text-black text-xl">£{lineTotal.toFixed(2)}</p>
                    <p className="text-xs text-black/60 font-black flex items-center justify-end gap-1">
                      {atMaxStock ? 'Max stock reached' : 'Adjust quantity'}
                    </p>
                  </div>

                  <button onClick={() => removeFromCart(item.id)} className="p-2 rounded-full bg-red-100 border-2 border-red-400 hover:bg-red-200 transition-all shrink-0" aria-label="Remove item">
                    <TrashIcon className="w-5 h-5 text-red-600" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* ── Order type selector ─────────────────────────────────────── */}
          <div className="bg-white border-4 border-black rounded-3xl p-6 mb-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
            <h2 className="font-black text-2xl text-black mb-4">Order Type</h2>
            <div className="flex gap-3 flex-wrap mb-4">
              {(['Online', 'Delivery', 'Pickup'] as const).map(type => (
                <button key={type} onClick={() => setOrderType(type)}
                  className={`px-6 py-2 rounded-full border-4 border-black font-black text-base transition-all ${
                    orderType === type ? 'bg-[#4c8435] text-white shadow-inner' : 'bg-white text-black hover:bg-[#d1e2a5]'
                  }`}
                >
                  {type === 'Online' ? '🖥 Online' : type === 'Delivery' ? '🚚 Delivery' : '📦 Pickup'}
                </button>
              ))}
            </div>

            {/* Date + time slot — only for Delivery/Pickup */}
            {orderType !== 'Online' && (
              <div className="flex flex-col sm:flex-row gap-4 mt-2">
                <div className="flex-1">
                  <label className="block font-black text-sm text-black mb-2">Date</label>
                  <input type="date" min={minDate} value={scheduledDate} onChange={e => setScheduledDate(e.target.value)} className="w-full border-4 border-black rounded-xl px-4 py-3 font-black text-black outline-none" />
                </div>
                <div className="flex-1">
                  <label className="block font-black text-sm text-black mb-2">Time slot</label>
                  <select value={scheduledTime} onChange={e => setScheduledTime(e.target.value)} className="w-full border-4 border-black rounded-xl px-4 py-3 font-black text-black outline-none cursor-pointer">
                    <option value="">Select a time…</option>
                    {['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00'].map(t => (
                      <option key={t} value={t}>{t} – {String(parseInt(t)+1).padStart(2,'0')}:00</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* ── Checkout panel ──────────────────────────────────────────── */}
          <div className="bg-[#4c8435] border-4 border-black rounded-3xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">

            {/* Subtotal box + total points box side by side (Issue #21) */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1 bg-[#2a5216] border-4 border-black rounded-2xl p-4">
                <p className="text-white font-black text-sm uppercase tracking-wide">Subtotal</p>
                <p className="text-[#ffb238] font-black text-3xl">£{total.toFixed(2)}</p>
              </div>
              <div className="flex-1 bg-[#ffb238] border-4 border-black rounded-2xl p-4 flex items-center gap-3">
                <StarIcon className="w-8 h-8 text-[#e8530d] shrink-0" />
                <div>
                  <p className="text-black font-black text-sm uppercase tracking-wide">Points you'll earn</p>
                  <p className="text-black font-black text-3xl">+{totalPoints} pts</p>
                  <p className="text-black/70 font-bold text-xs mt-1">10 points for every full £10 spent</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button onClick={clearCart} className="flex-1 bg-[#ff5e3a] border-4 border-black py-4 rounded-full font-black text-xl text-black hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:scale-95">
                Clear Basket
              </button>
              {/* Routes to /payment — payment page handles order + points + cart clear */}
              <button onClick={handleContinue} disabled={orderType !== 'Online' && (!scheduledDate || !scheduledTime)} className="flex-1 bg-[#ffb238] border-4 border-black py-4 rounded-full font-black text-xl text-black hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
                {user ? 'Continue to Payment →' : 'Log in to Order'}
              </button>
            </div>

            {orderType !== 'Online' && (!scheduledDate || !scheduledTime) && (
              <p className="text-white font-bold text-center mt-4 text-sm">
                Choose both a date and a time slot before continuing.
              </p>
            )}

            {!user && (
              <p className="text-white font-bold text-center mt-4 text-sm">
                <Link href="/AuthPage" className="underline">Log in</Link> to place your order and earn loyalty points.
              </p>
            )}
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
