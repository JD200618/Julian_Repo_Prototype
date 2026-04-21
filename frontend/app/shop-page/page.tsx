"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useCart } from "../../context/CartContext";
import { Navbar, Footer } from "../components/NavbarFooter";

export type Product = {
  id: string;
  dbId?: number;
  name: string;
  category: string;
  description: string;
  price: string;
  pricePerKg: string;
  grams?: string;
  image: string;
  quantity: number;
  active: boolean;
  dateSent: string;
  dateReceived: string;
  expiryDate: string;
  orderNumber: string;
  status: string;
  cost: string;
  lowStockThreshold: number;
  producer?: string;
  amount?: string;
  points?: number;
};

const CATEGORIES = ["Special Offers", "Vegetable", "Fresh Food", "Bakery", "Fruit", "Meat"];

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [showSortMenu, setShowSortMenu] = useState(false);

  const handleSearch = () => setActiveSearch(search);

  useEffect(() => {
    const loadFromLocalStorage = () => {
      try {
        const stored = localStorage.getItem("glh_products");
        if (stored) {
          const all = JSON.parse(stored) as Product[];
          setProducts(all.filter((p) => p.active));
        }
      } catch {}
    };

    fetch("http://localhost/api/products.php")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.products) && data.products.length > 0) {
          const mapped: Product[] = data.products.map((p: any) => ({
            id: p.id?.toString(),
            dbId: p.id,
            name: p.name,
            category: p.category ?? "Vegetables",
            description: p.description ?? "",
            price: p.price,
            pricePerKg: p.price_per_kg ?? "",
            grams: p.grams ?? "",
            image: p.image ?? "",
            quantity: p.quantity ?? 0,
            active: true,
            dateSent: p.created_at?.split(" ")[0] ?? "",
            dateReceived: p.created_at?.split(" ")[0] ?? "",
            expiryDate: p.expiry_date ?? "N/A",
            orderNumber: "",
            status: "Delivered",
            cost: p.price,
            lowStockThreshold: p.low_stock_threshold ?? 20,
            producer: p.producer ?? "",
            amount: p.amount ?? "",
            points: p.points ?? 10,
          }));
          setProducts(mapped);
          localStorage.setItem("glh_products", JSON.stringify(mapped));
        } else {
          loadFromLocalStorage();
        }
      })
      .catch(() => loadFromLocalStorage());

    window.addEventListener("storage", loadFromLocalStorage);
    return () => window.removeEventListener("storage", loadFromLocalStorage);
  }, []);

  const filtered = products
    .filter((p) => !activeFilter || p.category === activeFilter)
    .filter((p) => !activeSearch || p.name.toLowerCase().includes(activeSearch.toLowerCase()))
    .sort((a, b) => {
      const priceA = parseFloat(a.price.replace(/[^0-9.]/g, ""));
      const priceB = parseFloat(b.price.replace(/[^0-9.]/g, ""));
      if (sortOrder === "high-low") return priceB - priceA;
      if (sortOrder === "low-high") return priceA - priceB;
      return 0;
    });

  return (
    <div className="min-h-screen bg-[#8aaa45] flex flex-col">
      <Navbar />

      {/* Search Bar */}
      <div className="px-4 pt-5 pb-1">
        <div className="flex items-center bg-white rounded-full px-4 py-3 gap-3 shadow-md">
          <span className="font-bold text-lg text-black whitespace-nowrap">Search</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search products…"
            className="flex-1 border-none outline-none text-base font-medium bg-transparent"
            style={{ color: "#111111", caretColor: "#111111" }}
          />
          <MagnifyingGlassIcon className="w-7 h-7 text-black shrink-0" />
          <button
            onClick={handleSearch}
            className="bg-[#e8540a] text-white rounded-full px-6 py-2 font-bold text-base shrink-0 hover:brightness-95 transition-all"
          >
            Search
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 px-4 py-3 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveFilter(activeFilter === cat ? "" : cat)}
            className={`rounded-full px-4 py-2 font-bold text-sm text-white transition-all ${
              activeFilter === cat ? "bg-[#3d6b18] shadow-inner" : "bg-[#4e8a22] hover:bg-[#3d6b18]"
            }`}
          >
            {cat}
          </button>
        ))}
        <div className="ml-auto relative">
          <button
            onClick={() => setShowSortMenu(!showSortMenu)}
            className="bg-[#1c5020] text-white rounded-full px-6 py-2 font-black text-base hover:brightness-110 transition-all"
          >
            Filter
          </button>
          {showSortMenu && (
            <div className="absolute right-0 top-full mt-2 bg-white border-2 border-black rounded-xl overflow-hidden z-50 min-w-[180px] shadow-lg">
              {["Price: High to Low", "Price: Low to High", "Clear Sort"].map((opt, i) => (
                <button
                  key={opt}
                  onClick={() => {
                    if (opt === "Clear Sort") setSortOrder("");
                    else if (opt === "Price: High to Low") setSortOrder("high-low");
                    else setSortOrder("low-high");
                    setShowSortMenu(false);
                  }}
                  className={`block w-full text-left px-4 py-3 font-bold text-sm text-black hover:bg-gray-50 transition-colors ${
                    i < 2 ? "border-b border-gray-100" : ""
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Product Grid */}
      <main className="flex-1 px-3 pb-10 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="text-center py-20 text-white text-xl font-bold opacity-80">
            {products.length === 0
              ? "No products added yet. Check back soon!"
              : "No products match your search."}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  const [added, setAdded] = useState(false);
  const { addToCart } = useCart();
  const router = useRouter();

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.quantity <= 0) return;
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => router.push(`/products/${product.id}`)}
      onKeyDown={(e) => e.key === "Enter" && router.push(`/products/${product.id}`)}
      className="bg-[#e8530d] rounded-2xl border-[2.5px] border-black flex flex-col overflow-hidden shadow-md cursor-pointer hover:brightness-105 active:scale-[0.98] transition-all"
    >
      <div className="flex justify-between items-start p-2 pb-1">
        <div className="font-black text-lg text-black">
          {product.image ? (
            <div className="relative w-16 h-16 rounded-lg overflow-hidden">
              <Image src={product.image} alt={product.name} fill className="object-cover" unoptimized />
            </div>
          ) : (
            <span className="text-sm">{product.name}</span>
          )}
        </div>
        {product.grams && (
          <span className="text-[11px] text-black font-semibold mt-1">{product.grams}</span>
        )}
      </div>
      <div className="px-2 pb-1 flex-1">
        <p className="text-[12px] font-bold text-black truncate">{product.name}</p>
        <p className="text-[11px] text-black line-clamp-2">{product.description || "—"}</p>
        <p className="text-[12px] text-black font-semibold mt-1">{product.price || "—"}</p>
        {product.pricePerKg && <p className="text-[11px] text-black">{product.pricePerKg}</p>}
      </div>
      <div className="px-2 pb-2 pt-1">
        <button
          onClick={handleAdd}
          disabled={product.quantity <= 0}
          className={`w-full border-2 border-black rounded-full py-2 font-black text-xl text-black transition-colors ${
            product.quantity <= 0
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : added
              ? "bg-[#c0e040]"
              : "bg-[#f0c030] hover:bg-[#e0b020]"
          }`}
        >
          {product.quantity <= 0 ? "Out of Stock" : added ? "✓ Added" : "Add"}
        </button>
      </div>
    </div>
  );
}
