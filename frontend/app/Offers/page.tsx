"use client";
// ─────────────────────────────────────────────────────────────────────────────
// Offers/page.tsx — Special Offers listing page
//
// Issue #11: Offers page was not done. This page was referenced from the
// "Offers" button on the Customer Dashboard (href="/shop-page?filter=Special+Offers")
// but /shop-page already handles the filter query parameter.
//
// This dedicated /Offers route gives the offers section its own page with a
// clear heading and pre-filtered view showing only "Special Offers" category.
// It reuses the same Product data from the API and the shared Navbar/Footer.
//
// Products appear here when:
//   - Their category is set to "Special Offers" in the database
//   - OR the producer has assigned them to the Special Offers category
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { TagIcon } from '@heroicons/react/24/solid';
import { useCart } from '../../context/CartContext';
import { Navbar, Footer } from '../components/NavbarFooter';
import type { Product } from '../shop-page/page';

export default function OffersPage() {
  const [products,    setProducts]    = useState<Product[]>([]);
  const [loading,     setLoading]     = useState(true);
  const { addToCart } = useCart();
  const router = useRouter();

  // Fetch all products and filter to Special Offers category
  useEffect(() => {
    const loadFromCache = () => {
      try {
        const stored = localStorage.getItem('glh_products');
        if (stored) {
          const all = JSON.parse(stored) as Product[];
          setProducts(all.filter(p => p.active && p.category === 'Special Offers'));
        }
      } catch {}
      setLoading(false);
    };

    fetch('http://localhost/api/products.php')
      .then(r => r.json())
      .then(data => {
        if (data.success && Array.isArray(data.products)) {
          const offers: Product[] = data.products
            .filter((p: any) => p.category === 'Special Offers' && p.active)
            .map((p: any) => ({
              id:               p.id?.toString(),
              name:             p.name,
              category:         p.category,
              description:      p.description ?? '',
              price:            p.price,
              pricePerKg:       p.price_per_kg ?? '',
              grams:            p.grams ?? '',
              image:            p.image ?? '',
              quantity:         p.quantity ?? 0,
              active:           true,
              dateSent:         p.created_at?.split(' ')[0] ?? '',
              dateReceived:     p.created_at?.split(' ')[0] ?? '',
              expiryDate:       p.expiry_date ?? 'N/A',
              orderNumber:      '',
              status:           'Delivered',
              cost:             p.price,
              lowStockThreshold: p.low_stock_threshold ?? 20,
              producer:         p.producer ?? '',
              points:           p.points ?? 10,
            }));
          setProducts(offers);
        } else {
          loadFromCache();
        }
      })
      .catch(loadFromCache)
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="min-h-screen bg-[#8aaa45] flex flex-col">
      <Navbar />

      {/* Hero banner */}
      <div className="bg-[#e8530d] border-b-4 border-black px-8 py-6 flex items-center gap-4">
        <TagIcon className="w-12 h-12 text-white shrink-0" />
        <div>
          <h1 className="text-5xl font-black text-black tracking-tight">Special Offers</h1>
          <p className="text-white font-bold text-lg mt-1">
            Fresh deals from our local producers — limited stock, grab them while you can!
          </p>
        </div>
      </div>

      {/* Product grid */}
      <section className="flex-grow px-4 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-black border-t-transparent rounded-full animate-spin" />
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <p className="text-3xl font-black text-black text-center">No special offers right now.</p>
            <p className="text-xl font-bold text-black/70 text-center">
              Check back soon — producers add new deals regularly.
            </p>
            <button
              onClick={() => router.push('/shop-page')}
              className="bg-[#ffb238] border-4 border-black px-10 py-3 rounded-full font-black text-xl hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
            >
              Browse All Products
            </button>
          </div>
        ) : (
          <>
            <p className="font-bold text-black mb-6 text-lg">
              {products.length} offer{products.length !== 1 ? 's' : ''} available
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
              {products.map(product => (
                <OfferCard
                  key={product.id}
                  product={product}
                  onAddToCart={() => addToCart(product)}
                  onViewDetail={() => router.push(`/products/${product.id}`)}
                />
              ))}
            </div>
          </>
        )}
      </section>

      <Footer />
    </main>
  );
}

// ── Offer Card — slightly larger than the shop card to highlight the deal ────
function OfferCard({
  product,
  onAddToCart,
  onViewDetail,
}: {
  product: Product;
  onAddToCart: () => void;
  onViewDetail: () => void;
}) {
  const [added, setAdded] = useState(false);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.quantity === 0) return;
    onAddToCart();
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={onViewDetail}
      onKeyDown={e => e.key === 'Enter' && onViewDetail()}
      className="bg-[#e8530d] rounded-2xl border-[3px] border-black flex flex-col overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] cursor-pointer hover:brightness-105 active:scale-[0.98] transition-all"
    >
      {/* "OFFER" ribbon */}
      <div className="bg-[#ffb238] border-b-2 border-black px-3 py-1">
        <span className="font-black text-black text-xs tracking-widest">⭐ SPECIAL OFFER</span>
      </div>

      {/* Product image */}
      <div className="relative w-full aspect-square bg-[#d1440a]">
        {product.image ? (
          <Image src={product.image} alt={product.name} fill className="object-cover" unoptimized />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-white/40 font-black text-sm text-center px-2">{product.name}</span>
          </div>
        )}
        {product.quantity === 0 && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="text-white font-black text-lg">Sold Out</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3 flex-1 flex flex-col gap-1">
        <p className="font-black text-black text-sm truncate">{product.name}</p>
        {(product as any).producer && (
          <p className="text-xs font-bold text-black/60 truncate">by {(product as any).producer}</p>
        )}
        <p className="font-black text-black text-lg">{product.price}</p>
        <p className="text-xs text-black/60 font-bold">+{(product as any).points ?? 10} pts</p>
      </div>

      {/* Add button */}
      <div className="px-3 pb-3">
        <button
          onClick={handleAdd}
          disabled={product.quantity === 0}
          className={`w-full border-2 border-black rounded-full py-2 font-black text-base transition-all ${
            product.quantity === 0
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : added
              ? 'bg-[#c0e040] text-black'
              : 'bg-[#f0c030] hover:bg-white text-black'
          }`}
        >
          {product.quantity === 0 ? 'Out of Stock' : added ? '✓ Added!' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}
