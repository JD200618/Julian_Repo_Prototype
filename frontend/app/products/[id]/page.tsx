
"use client";
// app/products/[id]/page.tsx
// Non-technical: Full detail page for a single product — image, name, price,
// weight, expiry, loyalty points, description, and an Add to Cart button.
// Technical: Fetches from products.php using the [id] URL parameter.
// Falls back to localStorage cache if the API is unreachable.

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeftIcon, ShoppingCartIcon, StarIcon } from "@heroicons/react/24/solid";
import { ClockIcon, ScaleIcon, TagIcon, CubeIcon } from "@heroicons/react/24/outline";
import { useCart } from "../../../context/CartContext";
import { Navbar, Footer } from "../../components/NavbarFooter";
import type { Product } from "../../shop-page/page";

export default function ProductDetailPage() {
  const { id }      = useParams<{ id: string }>();
  const router      = useRouter();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [added,   setAdded]   = useState(false);
  const [qty,     setQty]     = useState(1);

  useEffect(() => {
    const loadProduct = () => {
      try {
        const stored = localStorage.getItem("glh_products");
        if (stored) {
          const found = (JSON.parse(stored) as Product[]).find(p => p.id === id);
          if (found) { setProduct(found); setLoading(false); return; }
        }
      } catch {}
    };
    fetch("http://localhost/api/products.php")
      .then(r => r.json())
      .then(data => {
        if (data.success && Array.isArray(data.products)) {
          const p = data.products.find((p: any) => p.id?.toString() === id);
          if (p) {
            setProduct({
              id: p.id?.toString(), name: p.name, category: p.category ?? "Vegetables",
              description: p.description ?? "", price: p.price, pricePerKg: p.price_per_kg ?? "",
              grams: p.grams ?? "", image: p.image ?? "", quantity: p.quantity ?? 0, active: true,
              dateSent: p.created_at?.split(" ")[0] ?? "", dateReceived: p.created_at?.split(" ")[0] ?? "",
              expiryDate: p.expiry_date ?? "N/A", orderNumber: "", status: "Delivered", cost: p.price,
              lowStockThreshold: p.low_stock_threshold ?? 20,
              ...(p.producer && { producer: p.producer }),
              ...(p.points  && { points:  p.points }),
            });
          } else { loadProduct(); }
        } else { loadProduct(); }
      })
      .catch(loadProduct)
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const stockStatus = () => {
    if (!product) return null;
    if (product.quantity === 0) return { label: "Out of Stock", color: "bg-red-500" };
    if (product.quantity <= product.lowStockThreshold) return { label: "Low Stock", color: "bg-[#f0c030]" };
    return { label: "In Stock", color: "bg-[#4c8435]" };
  };

  if (loading) return (
    <div className="min-h-screen bg-[#8aaa45] flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center">
        <p className="text-white font-black text-3xl animate-pulse">Loading product…</p>
      </div>
    </div>
  );

  if (!product) return (
    <div className="min-h-screen bg-[#8aaa45] flex flex-col">
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        <p className="text-white font-black text-3xl">Product not found.</p>
        <button onClick={() => router.push("/shop-page")} className="bg-[#e8530d] border-4 border-black text-white font-black text-xl px-10 py-3 rounded-full hover:bg-white hover:text-black transition-all">
          Back to Shop
        </button>
      </div>
    </div>
  );

  const stock = stockStatus();
  return (
    <div className="min-h-screen bg-[#8aaa45] flex flex-col">
      <Navbar />
      <div className="px-6 pt-5 pb-2">
        <button onClick={() => router.push("/shop-page")} className="flex items-center gap-2 bg-[#4c8435] hover:bg-[#3d6b18] text-white font-black text-base px-5 py-2 rounded-full border-2 border-black transition-all shadow-md">
          <ArrowLeftIcon className="w-5 h-5" /> Back to Shop
        </button>
      </div>
      <main className="flex-1 px-4 pb-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col lg:flex-row gap-6 mb-6">
            <div className="lg:w-2/5">
              <div className="bg-[#e8530d] border-4 border-black rounded-3xl overflow-hidden shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] aspect-square relative">
                {product.image ? <Image src={product.image} alt={product.name} fill className="object-cover" unoptimized /> : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <CubeIcon className="w-24 h-24 text-black/30" />
                    <p className="font-black text-black/50 text-xl">No Image</p>
                  </div>
                )}
                <div className="absolute top-3 left-3 bg-[#4c8435] border-2 border-black rounded-full px-3 py-1">
                  <span className="font-black text-white text-sm">{product.category}</span>
                </div>
                {stock && (
                  <div className={`absolute top-3 right-3 ${stock.color} border-2 border-black rounded-full px-3 py-1`}>
                    <span className="font-black text-white text-sm">{stock.label}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="lg:w-3/5 flex flex-col gap-4">
              <div className="bg-[#4c8435] border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                <h1 className="text-5xl font-black text-black tracking-tight leading-tight mb-2">{product.name}</h1>
                {(product as any).producer && <p className="text-white font-bold text-lg mb-3">by {(product as any).producer}</p>}
                <div className="flex flex-wrap items-end gap-4">
                  <span className="text-5xl font-black text-[#f0c030]">{product.price}</span>
                  {product.pricePerKg && <span className="text-xl font-bold text-white/80 mb-1">{product.pricePerKg}</span>}
                </div>
              </div>
              {product.description && (
                <div className="bg-[#d1e2a5] border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                  <h2 className="text-xl font-black text-black mb-2 underline underline-offset-2">About this product</h2>
                  <p className="text-black font-medium text-base leading-relaxed">{product.description}</p>
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { icon: <ScaleIcon className="w-5 h-5" />, label: "Weight",  value: product.grams || "—" },
                  { icon: <TagIcon   className="w-5 h-5" />, label: "Loyalty", value: "10 pts / £10" },
                  { icon: <CubeIcon  className="w-5 h-5" />, label: "Stock",   value: product.quantity },
                  { icon: <ClockIcon className="w-5 h-5" />, label: "Expires", value: product.expiryDate || "N/A" },
                ].map(({ icon, label, value }) => (
                  <div key={label} className="bg-[#f0c030] border-4 border-black rounded-2xl p-3 flex flex-col items-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <div className="text-black mb-1">{icon}</div>
                    <span className="text-[11px] font-black text-black/60 uppercase tracking-wide">{label}</span>
                    <span className="font-black text-black text-base text-center">{value}</span>
                  </div>
                ))}
              </div>
              <div className="bg-white border-4 border-black rounded-3xl p-5 flex flex-col sm:flex-row items-center gap-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                <div className="flex items-center gap-3">
                  <button onClick={() => setQty(q => Math.max(1, q - 1))} className="w-10 h-10 rounded-full bg-[#e8530d] border-2 border-black font-black text-xl text-white flex items-center justify-center hover:brightness-110">−</button>
                  <span className="font-black text-2xl text-black w-8 text-center">{qty}</span>
                  <button onClick={() => setQty(q => Math.min(product.quantity, q + 1))} disabled={qty >= product.quantity} className="w-10 h-10 rounded-full bg-[#e8530d] border-2 border-black font-black text-xl text-white flex items-center justify-center hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed">+</button>
                </div>
                <button
                  onClick={handleAddToCart}
                  disabled={product.quantity === 0}
                  className={`flex-1 flex items-center justify-center gap-3 border-4 border-black rounded-full py-3 font-black text-xl transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:scale-95 ${product.quantity === 0 ? "bg-gray-300 text-gray-500 cursor-not-allowed" : added ? "bg-[#c0e040] text-black" : "bg-[#f0c030] hover:bg-[#e8530d] hover:text-white text-black"}`}
                >
                  <ShoppingCartIcon className="w-6 h-6" />
                  {product.quantity === 0 ? "Out of Stock" : added ? "✓ Added to Cart!" : "Add to Cart"}
                </button>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#e8530d] border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
              <h3 className="text-2xl font-black text-black mb-4 underline underline-offset-2">Product Details</h3>
              <div className="space-y-2">
                {[{ label: "Category", value: product.category }, { label: "Weight", value: product.grams || "—" }, { label: "Price/kg", value: product.pricePerKg || "—" }].map(({ label, value }) => (
                  <div key={label} className="flex justify-between border-b-2 border-black/20 pb-1">
                    <span className="font-black text-black text-sm">{label}</span>
                    <span className="font-bold text-black text-sm">{value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-[#667538] border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
              <h3 className="text-2xl font-black text-white mb-4 underline underline-offset-2">Stock Info</h3>
              <div className="space-y-2">
                {[{ label: "Available", value: product.quantity }, { label: "Low Stock Alert", value: `≤ ${product.lowStockThreshold}` }, { label: "Expiry", value: product.expiryDate || "N/A" }].map(({ label, value }) => (
                  <div key={label} className="flex justify-between border-b-2 border-white/20 pb-1">
                    <span className="font-black text-white text-sm">{label}</span>
                    <span className="font-bold text-white text-sm">{value}</span>
                  </div>
                ))}
              </div>
            </div>
              <div className="bg-[#d1e2a5] border-4 border-black rounded-3xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                <h3 className="text-2xl font-black text-black mb-4 underline underline-offset-2">Loyalty & Producer</h3>
                <div className="mt-4 bg-[#f0c030] border-2 border-black rounded-2xl p-3 text-center">
                  <StarIcon className="w-6 h-6 text-[#e8530d] mx-auto mb-1" />
                <p className="font-black text-black text-sm">Loyalty rule</p>
                <p className="font-black text-black text-2xl">10 points per £10 spent</p>
                </div>
              <p className="font-bold text-black text-sm mt-2">Producer: {(product as any).producer || "Local Producer"}</p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
