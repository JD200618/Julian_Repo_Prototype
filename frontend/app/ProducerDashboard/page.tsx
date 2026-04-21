"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ShoppingCartIcon, UserCircleIcon } from "@heroicons/react/24/outline";
import { useAuth } from "../../context/AuthContext";

// ─── Types ────────────────────────────────────────────────────────────────────
export type Product = {
  id: string;
  dbId?: number;          // numeric id from MySQL (present after sync)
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

const TABS = [
  "Inventory & Traceability Management",
  "Order & Fulfilment Centre",
  "Producer Insights",
  "General Settings & Sync",
];

const CATEGORIES = ["Vegetable", "Fresh Food", "Bakery", "Fruit", "Meat", "Special Offers"];

const API = "http://localhost/api";
const AUTO_SYNC_MS = 15000;


function saveProducts(products: Product[]) {
  localStorage.setItem("glh_products", JSON.stringify(products));
  window.dispatchEvent(new Event("storage"));
}

function generateId() {
  return "PRD-" + Math.random().toString(36).substr(2, 6).toUpperCase();
}

function generateOrderNum() {
  return "ORD-" + Math.floor(1000 + Math.random() * 9000);
}

function today() {
  return new Date().toLocaleDateString("en-GB");
}

// ── Custom Scrollbar Panel ─────────────────────────────────────────────────
function ScrollPanel({ children, maxHeight = 320 }: { children: React.ReactNode; maxHeight?: number }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const thumbRef  = useRef<HTMLDivElement>(null);
  const trackRef  = useRef<HTMLDivElement>(null);
  const dragging  = useRef(false);
  const dragStart = useRef({ y: 0, top: 0 });

  const updateThumb = useCallback(() => {
    const el = scrollRef.current; const thumb = thumbRef.current; const track = trackRef.current;
    if (!el || !thumb || !track) return;
    const trackH = track.clientHeight;
    const ratio  = el.clientHeight / el.scrollHeight;
    const thumbH = Math.max(32, trackH * ratio);
    const travel = trackH - thumbH;
    const scrollable = el.scrollHeight - el.clientHeight;
    const top = scrollable > 0 ? (el.scrollTop / scrollable) * travel : 0;
    thumb.style.height    = `${thumbH}px`;
    thumb.style.transform = `translateY(${top}px)`;
    thumb.style.opacity   = ratio >= 1 ? "0" : "1";
  }, []);

  useEffect(() => { updateThumb(); }, [children, updateThumb]);

  const onMouseDown = (e: React.MouseEvent) => {
    dragging.current = true;
    dragStart.current = { y: e.clientY, top: scrollRef.current?.scrollTop ?? 0 };
    e.preventDefault();
  };

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging.current || !scrollRef.current || !thumbRef.current || !trackRef.current) return;
      const trackH = trackRef.current.clientHeight;
      const thumbH = thumbRef.current.clientHeight;
      const travel = trackH - thumbH;
      const scrollable = scrollRef.current.scrollHeight - scrollRef.current.clientHeight;
      const dy = e.clientY - dragStart.current.y;
      scrollRef.current.scrollTop = dragStart.current.top + (scrollable > 0 ? (dy / travel) * scrollable : 0);
    };
    const onMouseUp = () => { dragging.current = false; };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => { window.removeEventListener("mousemove", onMouseMove); window.removeEventListener("mouseup", onMouseUp); };
  }, []);

  return (
    <div className="flex relative">
      <div ref={scrollRef} onScroll={updateThumb} style={{ maxHeight, overflowY: "auto", scrollbarWidth: "none", flex: 1 }}>
        {children}
      </div>
      <div ref={trackRef} className="w-2.5 mx-1.5 my-2 bg-gray-200 rounded-full relative shrink-0">
        <div ref={thumbRef} onMouseDown={onMouseDown} className="absolute top-0 left-0 right-0 bg-black rounded-full cursor-grab min-h-[32px] transition-opacity" />
      </div>
    </div>
  );
}

// ── Add Product Modal ──────────────────────────────────────────────────────
function AddProductModal({ onAdd, onClose }: { onAdd: (p: Product) => void; onClose: () => void }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: "", category: "Fruit", description: "", price: "", pricePerKg: "",
    grams: "", image: "", quantity: "50", cost: "", expiryDate: "", lowStockThreshold: "20",
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  const handle = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submit = async () => {
    if (!form.name.trim() || !form.price.trim()) {
      setError("Name and price are required.");
      return;
    }

    setSaving(true);
    setError("");

    const priceStr = form.price.startsWith("£") ? form.price : `£${form.price}`;

    const newProduct: Product = {
      id: generateId(),
      name: form.name.trim(),
      category: form.category,
      description: form.description,
      price: priceStr,
      pricePerKg: form.pricePerKg,
      grams: form.grams || undefined,
      image: form.image,
      quantity: Math.max(0, parseInt(form.quantity) || 0),
      active: true,
      dateSent: today(),
      dateReceived: today(),
      expiryDate: form.expiryDate || "N/A",
      orderNumber: generateOrderNum(),
      status: "Delivered",
      cost: form.cost || form.price,
      lowStockThreshold: parseInt(form.lowStockThreshold) || 20,
      producer: user?.username ?? "Local Producer",
      amount: form.grams || "1 Unit",
      points: 0,
    };

    // Save to the real database first.
    // If the database write fails, we now KEEP the modal open and show the error,
    // instead of pretending the product exists locally.
    try {
      const res  = await fetch(`${API}/products.php`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          producer_id:       user?.id ?? null,
          name:              newProduct.name,
          producer:          user?.username ?? "Local Producer",
          category:          newProduct.category,
          description:       newProduct.description,
          price:             newProduct.price,
          pricePerKg:        newProduct.pricePerKg,
          grams:             newProduct.grams ?? "",
          amount:            newProduct.amount,
          quantity:          newProduct.quantity,
          expiryDate:        form.expiryDate,
          image:             newProduct.image,
          lowStockThreshold: newProduct.lowStockThreshold,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Product could not be saved to the database.");
      }

      newProduct.dbId = Number(data.id);
      newProduct.id = String(data.id);
      newProduct.points = Number(data.points ?? 0);

      onAdd(newProduct);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Could not save product to database. Check XAMPP.");
    } finally {
      setSaving(false);
    }
  };

  const labelClass = "block font-black text-sm mb-1 text-black";
  const inputClass = "w-full px-3 py-2 border-2 border-black rounded-xl text-sm font-semibold font-sans text-black bg-white placeholder:text-gray-500 outline-none focus:ring-2 focus:ring-[#4c8435]/35 focus:border-black";

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/55 p-5">
      <div className="bg-[#fffdf7] rounded-[28px] border-4 border-black p-8 max-w-lg w-full shadow-[8px_8px_0px_rgba(0,0,0,0.2)] max-h-[90vh] overflow-y-auto">
        <h2 className="font-black text-2xl mb-5 text-black">Add New Product to Shop</h2>
        {error && <p className="text-red-700 font-bold text-sm mb-3">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className={labelClass}>Product Name *</label>
            <input name="name" value={form.name} onChange={handle} placeholder="e.g. Organic Apples" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Category</label>
            <select name="category" value={form.category} onChange={handle} className={inputClass}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Sale Price * (e.g. 1.20)</label>
            <input name="price" value={form.price} onChange={handle} placeholder="e.g. 1.20" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Price per kg</label>
            <input name="pricePerKg" value={form.pricePerKg} onChange={handle} placeholder="e.g. £2.40/kg" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Grams / Unit</label>
            <input name="grams" value={form.grams} onChange={handle} placeholder="e.g. 500g" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Initial Stock Quantity</label>
            <input name="quantity" type="number" value={form.quantity} onChange={handle} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Low Stock Alert At</label>
            <input name="lowStockThreshold" type="number" value={form.lowStockThreshold} onChange={handle} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Expiry Date</label>
            <input name="expiryDate" type="date" value={form.expiryDate} onChange={handle} className={inputClass} />
          </div>
          <div className="col-span-2">
            <label className={labelClass}>Description</label>
            <input name="description" value={form.description} onChange={handle} placeholder="Short product description" className={inputClass} />
          </div>
          <div className="col-span-2">
            <label className={labelClass}>Image URL (optional)</label>
            <input name="image" value={form.image} onChange={handle} placeholder="https://..." className={inputClass} />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={submit} disabled={saving} className="flex-1 bg-[#4c8435] text-white border-[3px] border-black rounded-full py-3 font-black text-lg shadow-[3px_3px_0px_rgba(0,0,0,0.2)] hover:brightness-110 transition-all active:scale-95 disabled:opacity-60">
            {saving ? "Adding…" : "Add to Shop"}
          </button>
          <button onClick={onClose} className="flex-1 bg-white text-black border-[3px] border-black rounded-full py-3 font-black text-lg hover:bg-gray-50 transition-all active:scale-95">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Inventory Row ─────────────────────────────────────────────────────────
function InventoryRow({ item, onAdd, onRemove, onToggleActive }: {
  item: Product;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onToggleActive: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 last:border-b-0">
      <div className="w-16 h-16 rounded-full border-[2.5px] border-black overflow-hidden shrink-0 bg-gray-100 flex items-center justify-center">
        {item.image ? (
          <div className="relative w-full h-full">
            <Image src={item.image} alt={item.name} fill className="object-cover" unoptimized />
          </div>
        ) : (
          <span className="text-[10px] text-gray-400 text-center px-1">image</span>
        )}
      </div>
      <div className="w-40 shrink-0">
        <p className="font-black text-sm text-black">Product ID: {item.id}</p>
        <p className="text-[11px] text-gray-700">{item.name}</p>
        <p className="text-[11px] text-gray-500">Date sent: {item.dateSent}</p>
        <p className="text-[11px] text-gray-500">Date received: {item.dateReceived}</p>
        <p className="text-[11px] text-gray-500">Expiry date: {item.expiryDate}</p>
        <p className="text-[11px] text-gray-500">Order number: {item.orderNumber}</p>
      </div>
      <div className="flex-1 text-center">
        <p className="font-black text-sm text-black mb-1">Status</p>
        <p className={`text-xs font-bold ${item.status === "Delivered" ? "text-green-700" : item.status === "In Transit" ? "text-yellow-700" : "text-gray-500"}`}>{item.status}</p>
      </div>
      <div className="flex-1 text-center">
        <p className="font-black text-sm text-black mb-1">Cost</p>
        <p className="text-sm font-bold text-black">{item.cost}</p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button onClick={() => onAdd(item.id)} className="bg-[#4c8435] text-white border-2 border-black rounded-lg px-3 py-1 font-black text-sm hover:brightness-110 transition-all active:scale-95">Add</button>
        <span className="font-black text-sm min-w-[36px] text-center text-black">{item.quantity}</span>
        <button onClick={() => onRemove(item.id)} className="bg-[#e8530d] text-white border-2 border-black rounded-lg px-3 py-1 font-black text-sm hover:brightness-110 transition-all active:scale-95">Remove</button>
      </div>
      <button
        onClick={() => onToggleActive(item.id)}
        className={`shrink-0 px-4 py-1.5 rounded-full border-[2.5px] border-black font-black text-sm transition-all active:scale-95 ${item.active ? "bg-[#4c8435] text-white hover:brightness-110" : "bg-gray-200 text-gray-600 hover:bg-gray-300"}`}
      >
        {item.active ? "Active" : "Inactive"}
      </button>
    </div>
  );
}

// ── Stock Row — flashing low-stock alert ─────────────────────────────────
function StockRow({ item }: { item: Product }) {
  const isLow = item.quantity <= item.lowStockThreshold;
  // Flash state cycles every 600ms when stock is low
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (!isLow) { setFlash(false); return; }
    const interval = setInterval(() => setFlash(f => !f), 600);
    return () => clearInterval(interval);
  }, [isLow]);

  return (
    <div className={`flex items-center gap-3 px-4 py-3 border-b border-gray-100 last:border-b-0 transition-colors ${isLow && flash ? "bg-red-50" : ""}`}>
      <div className="w-16 h-16 rounded-full border-[2.5px] border-black overflow-hidden shrink-0 bg-gray-100 flex items-center justify-center">
        {item.image ? (
          <div className="relative w-full h-full">
            <Image src={item.image} alt={item.name} fill className="object-cover" unoptimized />
          </div>
        ) : (
          <span className="text-[10px] text-gray-400 text-center px-1">image</span>
        )}
      </div>
      <div className="w-44 shrink-0">
        <p className="font-black text-sm text-black">Product ID: {item.id}</p>
        <p className="text-[11px] text-gray-700">{item.name}</p>
        <p className="text-[11px] text-gray-500">Expiry: {item.expiryDate}</p>
        <p className="text-[11px] text-gray-500">Received: {item.dateReceived}</p>
        <p className="text-[11px] text-gray-500">Order: {item.orderNumber}</p>
      </div>
      <div className="flex-1 text-center">
        <p className="font-black text-sm text-black mb-1">Current Total Stock</p>
        <p className={`text-2xl font-black ${isLow ? "text-red-700" : "text-black"}`}>{item.quantity}</p>
        {isLow && (
          <p className="text-[10px] font-black text-red-500 mt-0.5">
            Threshold: {item.lowStockThreshold}
          </p>
        )}
      </div>
      {/* Flashing alert button */}
      <button
        className={`shrink-0 px-5 py-2.5 rounded-full border-[2.5px] border-black font-black text-sm whitespace-nowrap transition-all ${
          isLow
            ? flash
              ? "bg-red-700 text-white scale-105 shadow-[0_0_12px_4px_rgba(185,28,28,0.5)]"
              : "bg-red-400 text-white"
            : "bg-white text-black shadow-sm"
        }`}
      >
        {isLow ? "⚠ LOW STOCK" : "Stock OK"}
      </button>
    </div>
  );
}

// ── Order type badge colour ───────────────────────────────────────────────────
function orderTypeBadge(type: string) {
  if (type === 'Delivery') return 'bg-[#5da9e9] text-black';
  if (type === 'Pickup')   return 'bg-[#ffb238] text-black';
  return 'bg-[#d1e2a5] text-black';
}

// ── Order & Fulfilment Centre tab ─────────────────────────────────────────────
function OrderFulfilmentTab({ producerId }: { producerId: number }) {
  const [orders,        setOrders]        = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderError,    setOrderError]    = useState('');

  useEffect(() => {
    if (!producerId) return;
    fetch(`http://localhost/api/orders.php?producer_id=${producerId}`)
      .then(r => r.json())
      .then(data => {
        if (data.success) setOrders(data.orders ?? []);
        else setOrderError('Could not load orders.');
      })
      .catch(() => setOrderError('Could not connect to server. Check XAMPP.'))
      .finally(() => setLoadingOrders(false));
  }, [producerId]);

  if (loadingOrders) {
    return (
      <div className="py-12 text-center text-black font-black text-xl">Loading orders…</div>
    );
  }

  if (orderError) {
    return (
      <div className="py-12 text-center text-red-700 font-black text-xl">{orderError}</div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="py-12 text-center text-gray-400 font-black text-lg">
        No orders for your products yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="hidden md:grid grid-cols-6 gap-3 px-4 pb-1 border-b-2 border-black">
        {['Product', 'Type', 'Amount', 'Cost', 'Scheduled', 'Ordered on'].map(h => (
          <p key={h} className="font-black text-xs uppercase text-black/70">{h}</p>
        ))}
      </div>

      {orders.map((order) => (
        <div
          key={order.id}
          className="bg-white border-[2.5px] border-black rounded-2xl px-4 py-3 grid grid-cols-2 md:grid-cols-6 gap-3 items-center hover:bg-[#f0f9e8] transition-colors"
        >
          {/* Product */}
          <div>
            <p className="font-black text-sm text-black leading-tight">{order.product_name ?? order.name}</p>
            <p className="text-xs font-bold text-black/50">{order.product_category ?? order.type}</p>
            <p className="text-xs font-bold text-black/40">Order #{order.id}</p>
          </div>

          {/* Order type badge */}
          <div>
            <span className={`inline-block px-3 py-1 rounded-full border-2 border-black font-black text-xs ${orderTypeBadge(order.order_type)}`}>
              {order.order_type}
            </span>
          </div>

          {/* Amount */}
          <div>
            <p className="font-black text-sm text-black">{order.amount || '—'}</p>
          </div>

          {/* Cost */}
          <div>
            <p className="font-black text-sm text-black">£{parseFloat(order.cost).toFixed(2)}</p>
            <p className="text-xs font-bold text-[#4c8435]">+{order.points} pts</p>
          </div>

          {/* Scheduled slot */}
          <div>
            {order.scheduled_for ? (
              <p className="font-black text-xs text-black">
                {new Date(order.scheduled_for).toLocaleString('en-GB', {
                  day: 'numeric', month: 'short',
                  hour: '2-digit', minute: '2-digit',
                })}
              </p>
            ) : (
              <p className="text-xs font-bold text-black/40 italic">Immediate</p>
            )}
          </div>

          {/* Date ordered */}
          <div>
            <p className="text-xs font-bold text-black/60">
              {new Date(order.created_at).toLocaleDateString('en-GB', {
                day: 'numeric', month: 'short', year: 'numeric',
              })}
            </p>
          </div>
        </div>
      ))}

      <p className="text-xs font-bold text-black/50 pt-2">{orders.length} order{orders.length !== 1 ? 's' : ''} total</p>
    </div>
  );
}

function ProducerRequestInbox({ producerId }: { producerId: number }) {
  const [requests, setRequests] = useState<any[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [requestError, setRequestError] = useState('');

  useEffect(() => {
    if (!producerId) return;
    fetch(`http://localhost/api/product_requests.php?producer_id=${producerId}`)
      .then(r => r.json())
      .then(data => {
        if (data.success) setRequests(data.requests ?? []);
        else setRequestError('Could not load product requests.');
      })
      .catch(() => setRequestError('Could not connect to server. Check XAMPP.'))
      .finally(() => setLoadingRequests(false));
  }, [producerId]);

  const updateRequestStatus = async (id: number, status: 'accepted' | 'declined' | 'fulfilled') => {
    try {
      const res = await fetch('http://localhost/api/product_requests.php', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (data.success) {
        setRequests(prev => prev.map(request => request.id === id ? { ...request, status } : request));
      } else {
        alert(data.message || 'Could not update request status.');
      }
    } catch {
      alert('Could not connect to server.');
    }
  };

  if (loadingRequests) {
    return <div className="py-12 text-center text-black font-black text-xl">Loading product requests…</div>;
  }

  if (requestError) {
    return <div className="py-12 text-center text-red-700 font-black text-xl">{requestError}</div>;
  }

  if (requests.length === 0) {
    return <div className="py-12 text-center text-gray-400 font-black text-lg">No product requests from admin yet.</div>;
  }

  return (
    <div className="space-y-4">
      {requests.map((request) => (
        <div key={request.id} className="bg-[#fffdf7] border-[2.5px] border-black rounded-2xl px-5 py-4 shadow-[4px_4px_0px_rgba(0,0,0,0.12)]">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
            <div>
              <p className="font-black text-xl text-black">{request.item_name}</p>
              <p className="text-sm font-bold text-black/60 mt-1">
                Requested on {new Date(request.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
              {request.request_note ? (
                <p className="font-bold text-black mt-3">{request.request_note}</p>
              ) : (
                <p className="font-bold text-black/50 mt-3 italic">No extra note added.</p>
              )}
            </div>
            <span className="inline-block self-start px-4 py-2 rounded-full border-2 border-black bg-[#ffef9a] text-black font-black text-sm uppercase">
              {request.status}
            </span>
          </div>

          <div className="flex gap-3 flex-wrap mt-4">
            <button
              onClick={() => updateRequestStatus(request.id, 'accepted')}
              disabled={request.status === 'accepted' || request.status === 'fulfilled'}
              className="bg-green-400 text-black border-2 border-black rounded-full px-5 py-2 font-black text-sm hover:bg-green-300 transition-all active:scale-95 disabled:opacity-50"
            >
              Accept
            </button>
            <button
              onClick={() => updateRequestStatus(request.id, 'declined')}
              disabled={request.status === 'declined' || request.status === 'fulfilled'}
              className="bg-red-400 text-black border-2 border-black rounded-full px-5 py-2 font-black text-sm hover:bg-red-300 transition-all active:scale-95 disabled:opacity-50"
            >
              Decline
            </button>
            <button
              onClick={() => updateRequestStatus(request.id, 'fulfilled')}
              disabled={request.status !== 'accepted'}
              className="bg-[#5da9e9] text-black border-2 border-black rounded-full px-5 py-2 font-black text-sm hover:bg-white transition-all active:scale-95 disabled:opacity-50"
            >
              Mark Fulfilled
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Producer Dashboard Content ─────────────────────────────────────────────
function ProducerDashboardContent() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [activeTab,  setActiveTab]  = useState(0);
  const [products,   setProducts]   = useState<Product[]>([]);
  const [showModal,  setShowModal]  = useState(false);
  const [syncing,    setSyncing]    = useState(false);
  const [syncMsg,    setSyncMsg]    = useState("");
  const [addToast,   setAddToast]   = useState("");

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("glh_products");
      if (stored) setProducts(JSON.parse(stored));
    } catch {}
  }, []);

  // Persist to localStorage + broadcast to shop page whenever products change
  useEffect(() => { saveProducts(products); }, [products]);

  useEffect(() => {
    if (!addToast) return;
    const timer = setTimeout(() => setAddToast(""), 2600);
    return () => clearTimeout(timer);
  }, [addToast]);

  // Pull the producer's current truth from the database.
  // This is used by manual sync, auto-sync, and focus refresh.
  const syncFromDB = useCallback(async (mode: 'manual' | 'auto' = 'manual') => {
    if (!user?.id) return;
    setSyncing(mode === 'manual');
    if (mode === 'manual') setSyncMsg("");

    try {
      const res  = await fetch(`${API}/products.php?producer_id=${user.id}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.products)) {
        const mapped: Product[] = data.products.map((p: any) => ({
          id:                p.id?.toString() ?? generateId(),
          dbId:              p.id,
          name:              p.name,
          category:          p.category ?? "Vegetables",
          description:       p.description ?? "",
          price:             p.price,
          pricePerKg:        p.price_per_kg ?? "",
          grams:             p.grams ?? "",
          image:             p.image ?? "",
          quantity:          p.quantity ?? 0,
          active:            !!p.active,
          dateSent:          p.created_at?.split(" ")[0] ?? today(),
          dateReceived:      p.created_at?.split(" ")[0] ?? today(),
          expiryDate:        p.expiry_date ?? "N/A",
          orderNumber:       generateOrderNum(),
          status:            "Delivered",
          cost:              p.price,
          lowStockThreshold: p.low_stock_threshold ?? 20,
          producer:          p.producer ?? user?.username ?? "Local Producer",
          amount:            p.amount ?? p.grams ?? "1 Unit",
          points:            Number(p.points ?? 0),
        }));
        setProducts(mapped);
        setSyncMsg(mode === 'manual'
          ? `✅ Synced ${mapped.length} products from database.`
          : `✅ Auto-synced ${mapped.length} products.`);
      }
    } catch {
      if (mode === 'manual') {
        setSyncMsg("❌ Could not reach database. Check XAMPP.");
      }
    } finally {
      setSyncing(false);
    }
  }, [user?.id, user?.username]);

  // First refresh on page load so the producer sees database truth, not stale cache.
  useEffect(() => {
    if (!user?.id) return;
    syncFromDB('auto');
  }, [user?.id, syncFromDB]);

  // Keep the producer dashboard in sync with the database automatically.
  useEffect(() => {
    if (!user?.id) return;
    const interval = window.setInterval(() => {
      syncFromDB('auto');
    }, AUTO_SYNC_MS);
    return () => window.clearInterval(interval);
  }, [user?.id, syncFromDB]);

  // Refresh when the tab regains focus, so producers see changes made elsewhere.
  useEffect(() => {
    const onFocus = () => {
      if (user?.id) syncFromDB('auto');
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [user?.id, syncFromDB]);

  const handleAdd = (id: string) => {
    setProducts(prev => {
      const updated = prev.map(p => p.id === id ? { ...p, quantity: p.quantity + 1 } : p);
      const product = updated.find(p => p.id === id);
      if (product?.dbId && user?.id) {
        fetch(`${API}/products.php`, {
          method:  "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: product.dbId, producer_id: user.id, quantity: product.quantity }),
        }).catch(() => {});
      }
      return updated;
    });
  };

  const handleRemove = (id: string) => {
    if (!window.confirm("Remove this product from your inventory and the shop?")) return;
    const product = products.find(p => p.id === id);
    if (product?.dbId && user?.id) {
      fetch(`${API}/products.php?id=${product.dbId}&producer_id=${user.id}`, { method: "DELETE" }).catch(() => {});
    }
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  const handleToggleActive = (id: string) => {
    setProducts(prev => {
      const updated = prev.map(p => p.id === id ? { ...p, active: !p.active } : p);
      const product = updated.find(p => p.id === id);
      if (product?.dbId && user?.id) {
        fetch(`${API}/products.php`, {
          method:  "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: product.dbId, producer_id: user.id, active: product.active }),
        }).catch(() => {});
      }
      return updated;
    });
  };

  const handleAddProduct = (newProduct: Product) => {
    setProducts(prev => [...prev, newProduct]);
    setAddToast(`${newProduct.name} added to shop.`);
  };

  const lowStockCount = products.filter(p => p.quantity <= p.lowStockThreshold).length;

  return (
    <>
      {addToast && (
        <div className="fixed right-5 top-28 z-[260] max-w-sm rounded-2xl border-[3px] border-black bg-[#ffef9a] px-5 py-4 text-black shadow-[6px_6px_0px_rgba(0,0,0,0.22)]">
          <p className="font-black text-base">✅ {addToast}</p>
        </div>
      )}

      {/* Blue welcome strip */}
      <div className="bg-[#6bbdd4] px-6 py-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-black text-2xl text-black">
            Welcome {user?.username ? `[${user.username}]` : "[Producer]"}
          </h2>
          <p className="font-bold text-sm text-black/70 mt-1">
            Auto-sync refreshes your inventory from the database every 15 seconds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {lowStockCount > 0 && (
            <div className="bg-red-600 text-white border-4 border-black rounded-full px-6 py-2 font-black text-base animate-pulse">
              ⚠ {lowStockCount} item{lowStockCount > 1 ? "s" : ""} low on stock!
            </div>
          )}

          <Link
            href="/CustomerDashboard"
            className="bg-[#ffef9a] text-black border-[3px] border-black rounded-full px-6 py-2 font-black text-base shadow-[4px_4px_0px_rgba(0,0,0,0.2)] hover:bg-white transition-all active:scale-95"
          >
            Customer Dashboard
          </Link>

          <Link
            href="/Settings"
            className="bg-white text-black border-[3px] border-black rounded-full px-6 py-2 font-black text-base shadow-[4px_4px_0px_rgba(0,0,0,0.2)] hover:bg-[#ffef9a] transition-all active:scale-95"
          >
            Settings
          </Link>

          <button
            onClick={() => { logout(); router.replace('/AuthPage'); }}
            className="bg-[#ff5e3a] text-black border-[3px] border-black rounded-full px-6 py-2 font-black text-base shadow-[4px_4px_0px_rgba(0,0,0,0.2)] hover:bg-white transition-all active:scale-95"
          >
            Log Out
          </button>
        </div>
      </div>

      {/* Extra bottom padding prevents the footer wave from covering the Live Stock area. */}
      <div className="bg-[#7aaa3a] px-4 pt-5 pb-40">
        <h1 className="font-black text-4xl text-black underline decoration-[3px] mb-3">Producer Dashboard</h1>

        {/* Tab pills */}
        <div className="flex gap-2 flex-wrap mb-4">
          {TABS.map((tab, i) => (
            <button
              key={tab}
              onClick={() => setActiveTab(i)}
              className={`rounded-full px-4 py-2 font-bold text-sm text-white whitespace-nowrap transition-all ${activeTab === i ? "bg-[#1a5040] shadow-inner" : "bg-[#236858] hover:bg-[#1a5040]"}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* ── TAB 0: Inventory & Traceability ─────────────────────────── */}
        {activeTab === 0 && (
          <>
            <div className="flex gap-3 mb-3 flex-wrap">
              <button
                onClick={() => setShowModal(true)}
                className="bg-[#ff5e3a] text-black border-[3px] border-black rounded-full px-7 py-2.5 font-black text-base shadow-[4px_4px_0px_rgba(0,0,0,0.2)] hover:brightness-105 transition-all active:scale-95"
              >
                + Add New Product
              </button>
            </div>

            {/* Inventory panel */}
            <div className="bg-white rounded-3xl border-[2.5px] border-black overflow-hidden mb-6">
              {products.length === 0 ? (
                <div className="py-10 text-center text-gray-400 text-sm font-bold">No products yet. Click "+ Add New Product" to get started.</div>
              ) : (
                <ScrollPanel maxHeight={320}>
                  {products.map(item => (
                    <InventoryRow key={item.id} item={item} onAdd={handleAdd} onRemove={handleRemove} onToggleActive={handleToggleActive} />
                  ))}
                </ScrollPanel>
              )}
            </div>

            {/* Live Stock */}
            <h2 className="font-black text-3xl text-black underline decoration-[3px] mb-4">Live Stock</h2>
            <div className="bg-white rounded-3xl border-[2.5px] border-black overflow-hidden">
              {products.length === 0 ? (
                <div className="py-10 text-center text-gray-400 text-sm font-bold">No stock to display yet.</div>
              ) : (
                <ScrollPanel maxHeight={320}>
                  {products.map(item => <StockRow key={item.id} item={item} />)}
                </ScrollPanel>
              )}
            </div>
          </>
        )}

        {/* ── TAB 1: Order & Fulfilment Centre ────────────────────────── */}
        {activeTab === 1 && (
          <>
            <h2 className="font-black text-3xl text-black underline decoration-[3px] mb-4">
              Orders for Your Products
            </h2>
            <div className="bg-white rounded-3xl border-[2.5px] border-black p-4 overflow-hidden">
              <OrderFulfilmentTab producerId={user?.id ?? 0} />
            </div>

            <h2 className="font-black text-3xl text-black underline decoration-[3px] mt-8 mb-4">
              Product Requests from Admin
            </h2>
            <div className="bg-white rounded-3xl border-[2.5px] border-black p-4 overflow-hidden">
              <ProducerRequestInbox producerId={user?.id ?? 0} />
            </div>
          </>
        )}

        {/* ── TAB 2: Producer Insights ─────────────────────────────────── */}
        {activeTab === 2 && (
          <div className="bg-white rounded-3xl border-[2.5px] border-black p-8 text-center">
            <p className="font-black text-xl text-gray-400">Producer insights coming soon.</p>
          </div>
        )}

        {/* ── TAB 3: General Settings & Sync ──────────────────────────── */}
        {activeTab === 3 && (
          <>
            <h2 className="font-black text-3xl text-black underline decoration-[3px] mb-4">
              Settings & Database Sync
            </h2>
            <div className="bg-white rounded-3xl border-[2.5px] border-black p-6">
              <p className="font-bold text-sm text-black/60 mb-4">
                Sync pulls your latest products from the database and updates your inventory panel. Auto-sync also runs every 15 seconds and whenever this page regains focus.
              </p>
              <div className="flex gap-3 flex-wrap items-center">
                <button
                  onClick={syncFromDB}
                  disabled={syncing}
                  className="bg-[#4c8435] text-white border-[3px] border-black rounded-full px-7 py-2.5 font-black text-base shadow-[4px_4px_0px_rgba(0,0,0,0.2)] hover:brightness-110 transition-all active:scale-95 disabled:opacity-60"
                >
                  {syncing ? "Syncing…" : "↻ Sync from Database"}
                </button>
                {syncMsg && <span className="self-center font-bold text-sm text-black">{syncMsg}</span>}
              </div>
            </div>
          </>
        )}
      </div>

      {showModal && <AddProductModal onAdd={handleAddProduct} onClose={() => setShowModal(false)} />}
    </>
  );
}

// ── Page — with auth guard ─────────────────────────────────────────────────
export default function ProducerDashboardPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || user.role !== "producer")) {
      router.replace("/AuthPage");
    }
  }, [user, loading, router]);

  if (loading || !user || user.role !== "producer") {
    return (
      <main className="min-h-screen bg-[#6bbdd4] flex items-center justify-center">
        <p className="font-black text-2xl text-black">Checking access…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#6bbdd4] flex flex-col relative">
      <Navbar />
      <div className="h-48" />
      <ProducerDashboardContent />
      <Footer />
    </main>
  );
}

// ── Navbar ────────────────────────────────────────────────────────────────
function Navbar() {
  return (
    <nav className="absolute top-0 left-0 w-full z-50">
      <div className="bg-[#4c8435] h-40 px-6 md:px-10 flex items-center justify-between relative">
        <div className="flex items-end h-full pb-8 space-x-6">
          <Link href="/" className="z-20 group">
            <div className="relative w-28 h-28 rounded-full border-2 border-black bg-[#d1e2a5] overflow-hidden shrink-0 transition-transform group-hover:scale-105 active:scale-95 shadow-lg">
              <Image src="/logo.png" alt="Logo" fill className="object-cover" priority unoptimized />
            </div>
          </Link>
          <div className="flex items-end space-x-4 mb-2">
            <div className="relative w-12 h-12 mb-12 transform rotate-12"><Image src="/flower-purple.png" alt="Purple" fill className="object-contain" unoptimized /></div>
            <div className="relative w-24 h-24"><Image src="/flower-coral.png" alt="Coral" fill className="object-contain" unoptimized /></div>
            <div className="relative w-16 h-16 mb-14"><Image src="/flower-orange.png" alt="Orange" fill className="object-contain" unoptimized /></div>
          </div>
        </div>
        <div className="flex items-center space-x-8 md:space-x-12 z-10">
          <ul className="flex space-x-8 text-4xl font-black text-black tracking-tight">
            <li><Link href="/shop-page" className="hover:text-white transition-colors">Shop</Link></li>
            <li><Link href="/location" className="hover:text-white transition-colors">Location</Link></li>
            <li><Link href="/AboutPage" className="hover:text-white transition-colors">About us</Link></li>
          </ul>
          <div className="flex items-center space-x-5">
            <NavButton href="/ShoppingCart"><ShoppingCartIcon className="w-10 h-10 stroke-[2.5]" /></NavButton>
            <NavButton href="/AuthPage"><UserCircleIcon className="w-12 h-12 stroke-[1.5]" /></NavButton>
          </div>
        </div>
        <div className="absolute top-full left-0 w-full leading-none z-10 pointer-events-none">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-16 text-[#4c8435] fill-current transform scale-y-125 origin-top -translate-y-[1px]">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" />
          </svg>
        </div>
      </div>
    </nav>
  );
}

function NavButton({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <Link href={href} className="bg-black text-white p-3 rounded-full border-2 border-black hover:bg-white hover:text-black transition-all flex items-center justify-center shadow-lg">
      {children}
    </Link>
  );
}

// --- Wavy Footer contians social media links, buttons/links to product detial and legal & regulatory page(also contains images) ---
function Footer() {
  return (
    <footer className="relative bg-[#a5b467] pt-24 pb-12 px-10 mt-16 overflow-visible">
      <div className="absolute top-0 left-0 w-full overflow-hidden leading-[0] -translate-y-[60%] pointer-events-none">
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-full h-24 text-[#a5b467] fill-current transform scale-y-105 origin-top">
          <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" transform="scale(1, -1) translate(0, -120)" />
        </svg>
      </div>
      <div className="max-w-7xl mx-auto relative z-10 md:pl-40">
        <div className="flex flex-col md:flex-row justify-end items-end gap-16 md:gap-24">
          <div className="flex items-end gap-8">
            <div className="relative w-40 h-40 shrink-0"><Image src="/flyman.png" alt="Butterflies" fill className="object-contain" unoptimized /></div>
            <div className="flex flex-row items-center gap-6 mb-8">
              <Link href="/legal" className="px-8 py-3 bg-black text-white text-2xl font-black rounded-full border-2 border-black hover:bg-white hover:text-black transition-all whitespace-nowrap shadow-md">Legal & Regulatory</Link>
              <Link href="/shop-page" className="px-8 py-3 bg-black text-white text-2xl font-black rounded-full border-2 border-black hover:bg-white hover:text-black transition-all whitespace-nowrap shadow-md">Product Detail Pages</Link>
            </div>
          </div>
          <div className="flex items-center gap-6 relative shrink-0">
            <div className="flex gap-4 mb-6 relative z-20">
              <SocialIcon src="/linkedin-icon.png" /><SocialIcon src="/x-icon.png" /><SocialIcon src="/youtube-icon.png" /><SocialIcon src="/facebook-icon.png" />
            </div>
            <div className="relative w-72 h-72 -mb-16 -mr-16 z-10"><Image src="/peonyflower.png" alt="Peony Flower" fill className="object-contain" unoptimized /></div>
          </div>
        </div>
      </div>
    </footer>
  );
}

function SocialIcon({ src }: { src: string }) {
  return (
    <div className="relative w-14 h-14 cursor-pointer hover:scale-110 transition-transform bg-white rounded-full border-2 border-black flex items-center justify-center p-2">
      <Image src={src} alt="Social" width={32} height={32} className="object-contain" unoptimized />
    </div>
  );
}
