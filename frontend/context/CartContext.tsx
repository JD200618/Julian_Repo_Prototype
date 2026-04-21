"use client";
// context/CartContext.tsx  ← replaces context/CartContext.js entirely
//
// Non-technical: Keeps track of what's in the shopping basket on every page.
// Adding an apple on the shop page immediately updates the basket icon count.
//
// Technical: React Context holding cart state in memory.
// Exports: cart, addToCart(), removeFromCart(), updateQty(), clearCart(), itemCount, total
//
// cartQty is used (NOT quantity) to avoid confusion with the product's stock level.
// ⚠ Delete context/CartContext.js — it uses a different API that crashes the cart page.

import React, { createContext, useContext, useState } from 'react';
import type { Product } from '../app/shop-page/page';

export type CartItem = Product & { cartQty: number };

type CartContextType = {
  cart:           CartItem[];
  addToCart:      (product: Product) => void;
  removeFromCart: (id: string) => void;
  updateQty:      (id: string, qty: number) => void;
  clearCart:      () => void;
  itemCount:      number;
  total:          number;
};

const CartContext = createContext<CartContextType>({
  cart: [], addToCart: () => {}, removeFromCart: () => {},
  updateQty: () => {}, clearCart: () => {}, itemCount: 0, total: 0,
});

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id ? { ...item, cartQty: item.cartQty + 1 } : item
        );
      }
      return [...prev, { ...product, cartQty: 1 }];
    });
  };

  const removeFromCart = (id: string) => setCart(prev => prev.filter(item => item.id !== id));

  // Sets exact quantity. Calling with qty ≤ 0 removes the item.
  const updateQty = (id: string, qty: number) => {
    if (qty <= 0) { removeFromCart(id); return; }
    setCart(prev => prev.map(item => item.id === id ? { ...item, cartQty: qty } : item));
  };

  // ⚠ Must be called after a successful payment — empties the basket
  const clearCart = () => setCart([]);

  const itemCount = cart.reduce((sum, item) => sum + item.cartQty, 0);
  const total = cart.reduce((sum, item) => {
    const price = parseFloat(item.price.replace(/[^0-9.]/g, ''));
    return sum + (isNaN(price) ? 0 : price * item.cartQty);
  }, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQty, clearCart, itemCount, total }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() { return useContext(CartContext); }
