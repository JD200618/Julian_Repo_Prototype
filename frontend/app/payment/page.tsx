"use client";
// app/payment/page.tsx
//
// Non-technical:
// This is the checkout page. The customer enters card details, confirms payment,
// and the app sends the full basket to the backend in one request.
//
// Technical:
// - We submit the whole basket together so the backend can validate stock safely.
// - We resolve stale cart item IDs before payment, which prevents
//   "Invalid Order Data" when older local product records are still hanging around.
// - Loyalty points are calculated by the backend from the full basket total.

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LockClosedIcon, CreditCardIcon, StarIcon, CheckCircleIcon } from '@heroicons/react/24/solid';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { Navbar, Footer } from '../components/NavbarFooter';

type CheckoutOptions = {
  orderType: 'Online' | 'Delivery' | 'Pickup';
  scheduledDate: string;
  scheduledTime: string;
};

type ProductLookupRow = {
  id: number;
  name: string;
  producer?: string;
};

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
  const [pointsEarned, setPointsEarned] = useState(0);
  const [checkoutOptions, setCheckoutOptions] = useState<CheckoutOptions | null>(null);

  // Guard: must be logged in and still have a basket.
  useEffect(() => {
    if (!user) { router.replace('/AuthPage'); return; }
    if (cart.length === 0 && !success) { router.replace('/ShoppingCart'); }
  }, [user, cart, success, router]);

  // Restore the order mode chosen on the basket page.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('glh_checkout_options');
      if (raw) setCheckoutOptions(JSON.parse(raw));
    } catch {
      setCheckoutOptions(null);
    }
  }, []);

  // Customer-facing estimate shown before payment.
  // The backend still recomputes the final awarded amount for truth.
  const estimatedPoints = Math.floor(total / 10) * 10;

  const formatCardNumber = (value: string) =>
    value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

  const formatExpiry = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    return digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits;
  };

  // Converts either dbId or id into a usable numeric product id.
  // Older local records sometimes stored custom ids like PRD-XXXXXX instead of DB ids.
  const parseProductId = (value: unknown): number | null => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };

  // Loads the latest public products so stale cart items can be re-linked to the database.
  const loadCurrentProducts = async (): Promise<ProductLookupRow[]> => {
    const response = await fetch('http://localhost/api/products.php', { cache: 'no-store' });
    const data = await response.json();
    return Array.isArray(data.products) ? data.products : [];
  };

  // Builds the basket payload expected by orders.php.
  // If a product id is stale, we try to recover it by matching the live product list.
  const buildOrderItems = async () => {
    const needsLookup = cart.some(item => !parseProductId(item.dbId) && !parseProductId(item.id));
    const liveProducts = needsLookup ? await loadCurrentProducts() : [];

    return cart.map(item => {
      let productId = parseProductId(item.dbId) ?? parseProductId(item.id);

      if (!productId) {
        const matched = liveProducts.find(product => {
          const sameName = product.name === item.name;
          const sameProducer = !item.producer || !product.producer || product.producer === item.producer;
          return sameName && sameProducer;
        });
        productId = parseProductId(matched?.id);
      }

      if (!productId) {
        throw new Error(`"${item.name}" is missing a valid product record. Please remove it from the basket and add it again.`);
      }

      return {
        product_id: productId,
        quantity: item.cartQty,
        amount: `${item.cartQty}x ${item.grams || item.name}`,
      };
    });
  };

  const handlePay = async () => {
    if (cardNumber.replace(/\s/g, '').length !== 16) {
      setError('Please enter a valid 16-digit card number.');
      return;
    }
    if (!expiry.match(/^\d{2}\/\d{2}$/)) {
      setError('Please enter expiry as MM/YY (e.g. 03/28).');
      return;
    }
    if (cvv.length < 3) {
      setError('Please enter a valid 3 or 4 digit CVV.');
      return;
    }
    if (!cardName.trim()) {
      setError('Please enter the name as it appears on your card.');
      return;
    }

    setPaying(true);
    setError('');

    try {
      const scheduledFor = checkoutOptions?.orderType && checkoutOptions.orderType !== 'Online' && checkoutOptions.scheduledDate && checkoutOptions.scheduledTime
        ? `${checkoutOptions.scheduledDate} ${checkoutOptions.scheduledTime}:00`
        : null;

      const items = await buildOrderItems();

      const response = await fetch('http://localhost/api/orders.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: user!.id,
          order_type: checkoutOptions?.orderType ?? 'Online',
          scheduled_for: scheduledFor,
          items,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Order could not be saved.');
      }

      const earned = Number(data.points_earned ?? 0);
      setPointsEarned(earned);

      // Keep the same logged-in account synced after payment succeeds.
      const newTotal = (user!.loyalty_points ?? 0) + earned;
      updateUser({ loyalty_points: newTotal });

      sessionStorage.removeItem('glh_checkout_options');
      clearCart();
      setSuccess(true);
      setTimeout(() => router.replace('/CustomerDashboard'), 2000);
    } catch (err: any) {
      setError(err?.message || 'Payment failed. Check that XAMPP is running and try again.');
      setPaying(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen bg-[#8aaa45] flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-6 p-12 text-center">
          <CheckCircleIcon className="w-24 h-24 text-[#4c8435]" />
          <h1 className="text-5xl font-black text-black">Payment Successful!</h1>
          <p className="text-2xl font-bold text-black/70">
            You earned <span className="text-[#e8530d] font-black">+{pointsEarned} loyalty points</span>
          </p>
          <p className="text-base font-bold text-black/55">Loyalty rule: 10 points for every full £10 spent.</p>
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
            <div className="lg:w-3/5">
              <div className="bg-[#2a5216] border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                <h2 className="text-3xl font-black text-white mb-6 flex items-center gap-3">
                  <CreditCardIcon className="w-8 h-8 shrink-0" />
                  Card Details
                </h2>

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

                {error && (
                  <div className="mb-5 bg-[#ff5e3a] border-4 border-black rounded-2xl px-5 py-3">
                    <p className="font-black text-black">{error}</p>
                  </div>
                )}

                <button
                  onClick={handlePay}
                  disabled={paying}
                  className="w-full bg-[#ff5e3a] border-4 border-black py-5 rounded-full font-black text-2xl text-black hover:bg-[#ffb238] transition-all shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] active:scale-95 disabled:opacity-60 flex items-center justify-center gap-3"
                >
                  <LockClosedIcon className="w-6 h-6" />
                  {paying ? 'Processing…' : `Pay £${total.toFixed(2)}`}
                </button>

                <p className="text-white/50 text-xs text-center font-bold mt-4">
                  🔒 Secure checkout, your card details are never stored
                </p>
              </div>
            </div>

            <div className="lg:w-2/5 flex flex-col gap-4">
              <div className="bg-white border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                <h2 className="text-2xl font-black text-black mb-4">Your Order</h2>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {cart.map(item => {
                    const lineTotal = parseFloat(item.price.replace(/[^0-9.]/g, '')) * item.cartQty;
                    return (
                      <div key={item.id} className="flex justify-between items-start border-b-2 border-gray-100 pb-3 last:border-0">
                        <div>
                          <p className="font-black text-black text-sm">{item.name}</p>
                          <p className="text-xs text-gray-500 font-bold">
                            {item.producer || 'Local Producer'} × {item.cartQty}
                          </p>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <p className="font-black text-black text-sm">£{lineTotal.toFixed(2)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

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

              <div className="bg-[#ffb238] border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex items-center gap-4">
                <StarIcon className="w-10 h-10 text-[#e8530d] shrink-0" />
                <div>
                  <p className="font-black text-black text-sm uppercase tracking-wide">Points you'll earn</p>
                  <p className="font-black text-black text-3xl">+{estimatedPoints} pts</p>
                  <p className="text-black/70 font-bold text-xs mt-1">10 points for every full £10 spent.</p>
                </div>
              </div>

              {checkoutOptions && checkoutOptions.orderType !== 'Online' && (
                <div className="bg-white border-4 border-black rounded-3xl p-5 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                  <p className="font-black text-black text-sm uppercase tracking-wide">Fulfilment</p>
                  <p className="font-black text-black text-xl mt-1">{checkoutOptions.orderType}</p>
                  {checkoutOptions.scheduledDate && checkoutOptions.scheduledTime && (
                    <p className="font-bold text-black/70 mt-1">
                      {checkoutOptions.scheduledDate} at {checkoutOptions.scheduledTime}
                    </p>
                  )}
                </div>
              )}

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
