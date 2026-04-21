"use client";
// app/payment/page.tsx
//
// Non-technical: The checkout page where customers enter card details to pay.
// After clicking Pay, their order is saved, loyalty points go up, the basket
// is emptied, and they are sent back to their dashboard.
//
// Technical: Decoy payment form — card data is validated client-side only and
// never sent to the server. The real work (insert order, award points, deduct
// stock) is done by orders.php. After all orders post successfully:
//   1. updateUser() bumps loyalty_points in React state + localStorage instantly
//   2. clearCart() empties the basket
//   3. router.replace() sends the user to /CustomerDashboard
//
// Redirects to /AuthPage if not logged in.
// Redirects to /ShoppingCart if the basket is empty.

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LockClosedIcon, CreditCardIcon, StarIcon, CheckCircleIcon } from '@heroicons/react/24/solid';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { Navbar, Footer } from '../components/NavbarFooter';

export default function PaymentPage() {
  const { cart, total, clearCart } = useCart();
  const { user, updateUser } = useAuth();
  const router = useRouter();

  const [cardType,   setCardType]   = useState<'Visa' | 'Mastercard' | 'Amex' | 'Maestro'>('Visa');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry,     setExpiry]     = useState('');
  const [cvv,        setCvv]        = useState('');
  const [cardName,   setCardName]   = useState('');

  const [paying,  setPaying]  = useState(false);
  const [success, setSuccess] = useState(false);
  const [error,   setError]   = useState('');

  // Guard: must be logged in and have items in the cart
  useEffect(() => {
    if (!user) { router.replace('/AuthPage'); return; }
    if (cart.length === 0 && !success) { router.replace('/ShoppingCart'); }
  }, [user, cart, success, router]);

  // Total loyalty points this order will earn (sum across all cart rows)
  const totalPoints = cart.reduce(
    (sum, item) => sum + ((item as any).points ?? 10) * item.cartQty, 0
  );

  // Format card number with a space every 4 digits: "1234 5678 9012 3456"
  const formatCardNumber = (value: string) =>
    value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

  // Auto-insert slash in expiry: "0328" → "03/28"
  const formatExpiry = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    return digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits;
  };

  const handlePay = async () => {
    // Client-side validation before any network request
    if (cardNumber.replace(/\s/g, '').length !== 16) {
      setError('Please enter a valid 16-digit card number.'); return;
    }
    if (!expiry.match(/^\d{2}\/\d{2}$/)) {
      setError('Please enter expiry as MM/YY (e.g. 03/28).'); return;
    }
    if (cvv.length < 3) {
      setError('Please enter a valid 3 or 4 digit CVV.'); return;
    }
    if (!cardName.trim()) {
      setError('Please enter the name as it appears on your card.'); return;
    }

    setPaying(true);
    setError('');

    try {
      // Post one order row per cart item to orders.php.
      // orders.php handles awarding points and decrementing stock in the database.
      for (const item of cart) {
        const cost = parseFloat(item.price.replace(/[^0-9.]/g, '')) * item.cartQty;
        await fetch('http://localhost/api/orders.php', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_id: user!.id,
            product_id:  item.id ?? 0,
            name:        item.name,
            producer:    (item as any).producer ?? '',
            type:        item.category,
            amount:      `${item.cartQty}x ${item.grams || item.name}`,
            cost,
            points:      ((item as any).points ?? 10) * item.cartQty,
            order_type:  'Online',
          }),
        });
      }

      // Update loyalty_points in React state + localStorage so the dashboard
      // badge reflects the new total immediately without needing a page reload
      const newTotal = (user!.loyalty_points ?? 0) + totalPoints;
      updateUser({ loyalty_points: newTotal });

      clearCart(); // Empty the basket — items should not persist after purchase
      setSuccess(true);
      setTimeout(() => router.replace('/CustomerDashboard'), 2000);

    } catch {
      setError('Payment failed. Check that XAMPP is running and try again.');
      setPaying(false);
    }
  };

  // ── Success screen shown briefly before redirect ──────────────────────────
  if (success) {
    return (
      <main className="min-h-screen bg-[#8aaa45] flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-6 p-12 text-center">
          <CheckCircleIcon className="w-24 h-24 text-[#4c8435]" />
          <h1 className="text-5xl font-black text-black">Payment Successful!</h1>
          <p className="text-2xl font-bold text-black/70">
            You earned <span className="text-[#e8530d] font-black">+{totalPoints} loyalty points</span>
          </p>
          <p className="text-lg font-bold text-black/60">Taking you back to your dashboard…</p>
        </div>
        <Footer />
      </main>
    );
  }

  if (!user || cart.length === 0) return null;

  return (
    <main className="min-h-screen bg-[#8aaa45] flex flex-col">
      <Navbar />

      <section className="flex-grow p-6 md:p-12">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-5xl font-black text-black mb-8 tracking-tight">Payment</h1>

          <div className="flex flex-col lg:flex-row gap-6">

            {/* ── Left: card details form ────────────────────────────────── */}
            <div className="lg:w-3/5">
              <div className="bg-[#2a5216] border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">

                <h2 className="text-3xl font-black text-white mb-6 flex items-center gap-3">
                  <CreditCardIcon className="w-8 h-8 shrink-0" />
                  Card Details
                </h2>

                {/* Card type selector */}
                <div className="mb-6">
                  <label className="block text-white font-black text-sm mb-3 uppercase tracking-wide">Card Type</label>
                  <div className="flex gap-3 flex-wrap">
                    {(['Visa', 'Mastercard', 'Amex', 'Maestro'] as const).map(type => (
                      <button
                        key={type}
                        onClick={() => setCardType(type)}
                        className={`px-5 py-2 border-4 border-black rounded-full font-black text-sm transition-all active:scale-95 ${
                          cardType === type
                            ? 'bg-[#ffb238] text-black shadow-[3px_3px_0px_rgba(0,0,0,1)]'
                            : 'bg-white/20 text-white hover:bg-white/30'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Card number — formats with spaces as you type */}
                <div className="mb-5">
                  <label className="block text-white font-black text-sm mb-2 uppercase tracking-wide">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={e => setCardNumber(formatCardNumber(e.target.value))}
                    placeholder="1234 5678 9012 3456"
                    maxLength={19}
                    className="w-full bg-white/20 border-4 border-black rounded-xl px-4 py-3 font-black text-white placeholder-white/40 text-xl outline-none focus:bg-white/30 transition-all"
                  />
                </div>

                {/* Expiry and CVV side by side */}
                <div className="flex gap-4 mb-5">
                  <div className="flex-1">
                    <label className="block text-white font-black text-sm mb-2 uppercase tracking-wide">Expiry MM/YY</label>
                    <input
                      type="text"
                      value={expiry}
                      onChange={e => setExpiry(formatExpiry(e.target.value))}
                      placeholder="03/28"
                      maxLength={5}
                      className="w-full bg-white/20 border-4 border-black rounded-xl px-4 py-3 font-black text-white placeholder-white/40 text-xl outline-none focus:bg-white/30 transition-all"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-white font-black text-sm mb-2 uppercase tracking-wide">CVV</label>
                    <input
                      type="password"
                      value={cvv}
                      onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="•••"
                      maxLength={4}
                      className="w-full bg-white/20 border-4 border-black rounded-xl px-4 py-3 font-black text-white placeholder-white/40 text-xl outline-none focus:bg-white/30 transition-all"
                    />
                  </div>
                </div>

                {/* Cardholder name */}
                <div className="mb-6">
                  <label className="block text-white font-black text-sm mb-2 uppercase tracking-wide">Name on Card</label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={e => setCardName(e.target.value)}
                    placeholder="Cardholder Name"
                    className="w-full bg-white/20 border-4 border-black rounded-xl px-4 py-3 font-black text-white placeholder-white/40 text-xl outline-none focus:bg-white/30 transition-all"
                  />
                </div>

                {/* Validation error message */}
                {error && (
                  <div className="mb-5 bg-[#ff5e3a] border-4 border-black rounded-2xl px-5 py-3">
                    <p className="font-black text-black">{error}</p>
                  </div>
                )}

                {/* Pay button — shows the total cost */}
                <button
                  onClick={handlePay}
                  disabled={paying}
                  className="w-full bg-[#ff5e3a] border-4 border-black py-5 rounded-full font-black text-2xl text-black hover:bg-[#ffb238] transition-all shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] active:scale-95 disabled:opacity-60 flex items-center justify-center gap-3"
                >
                  <LockClosedIcon className="w-6 h-6" />
                  {paying ? 'Processing…' : `Pay £${total.toFixed(2)}`}
                </button>

                <p className="text-white/50 text-xs text-center font-bold mt-4">
                  🔒 Secure checkout — your card details are never stored
                </p>
              </div>
            </div>

            {/* ── Right: order summary ───────────────────────────────────── */}
            <div className="lg:w-2/5 flex flex-col gap-4">

              {/* Item list */}
              <div className="bg-white border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                <h2 className="text-2xl font-black text-black mb-4">Your Order</h2>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {cart.map(item => {
                    const lineTotal  = parseFloat(item.price.replace(/[^0-9.]/g, '')) * item.cartQty;
                    const linePoints = ((item as any).points ?? 10) * item.cartQty;
                    return (
                      <div key={item.id} className="flex justify-between items-start border-b-2 border-gray-100 pb-3 last:border-0">
                        <div>
                          <p className="font-black text-black text-sm">{item.name}</p>
                          <p className="text-xs text-gray-500 font-bold">
                            {(item as any).producer || 'Local Producer'} × {item.cartQty}
                          </p>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <p className="font-black text-black text-sm">£{lineTotal.toFixed(2)}</p>
                          <p className="text-xs text-[#e8530d] font-bold">+{linePoints} pts</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Totals */}
              <div className="bg-[#4c8435] border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                <div className="flex justify-between items-center mb-3">
                  <span className="font-bold text-white text-lg">Subtotal</span>
                  <span className="font-black text-white text-lg">£{total.toFixed(2)}</span>
                </div>
                <div className="border-t-2 border-white/20 pt-3 flex justify-between items-center">
                  <span className="font-black text-white text-2xl">Total</span>
                  <span className="font-black text-[#ffb238] text-3xl">£{total.toFixed(2)}</span>
                </div>
              </div>

              {/* Loyalty points earned */}
              <div className="bg-[#ffb238] border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex items-center gap-4">
                <StarIcon className="w-10 h-10 text-[#e8530d] shrink-0" />
                <div>
                  <p className="font-black text-black text-sm uppercase tracking-wide">Points you'll earn</p>
                  <p className="font-black text-black text-3xl">+{totalPoints} pts</p>
                </div>
              </div>

              <Link href="/ShoppingCart" className="text-center font-black text-black underline underline-offset-2 hover:opacity-70 transition-opacity">
                ← Back to basket
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
