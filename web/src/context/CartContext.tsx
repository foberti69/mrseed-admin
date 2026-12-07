import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Product, ProductVariant } from '../types';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotalList: number;
  subtotalCash: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, variant: ProductVariant, qty?: number) => void;
  updateQty: (variantId: number, qty: number) => void;
  removeItem: (variantId: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'mrseed_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const addItem = (product: Product, variant: ProductVariant, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.variantId === variant.id);
      if (idx >= 0) {
        const next = [...prev];
        const newQty = Math.min(variant.stock, next[idx].quantity + qty);
        next[idx] = { ...next[idx], quantity: Math.max(1, newQty) };
        return next;
      }
      return [
        ...prev,
        {
          variantId: variant.id,
          productId: product.id,
          productSlug: product.slug,
          productName: product.name,
          brand: product.bank_name || product.brand,
          imageUrl: product.main_image_url,
          presentation: variant.presentation,
          sku: variant.sku,
          priceList: variant.price_list,
          priceCash: variant.price_cash,
          stock: variant.stock,
          quantity: Math.min(variant.stock, Math.max(1, qty)),
        },
      ];
    });
    setIsOpen(true);
  };

  const updateQty = (variantId: number, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(i.stock, qty) } : i))
    );
  };

  const removeItem = (variantId: number) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const clearCart = () => setItems([]);

  const value = useMemo<CartContextValue>(() => {
    const totalCount = items.reduce((acc, i) => acc + i.quantity, 0);
    const subtotalList = items.reduce((acc, i) => acc + i.priceList * i.quantity, 0);
    const subtotalCash = items.reduce((acc, i) => acc + i.priceCash * i.quantity, 0);
    return {
      items,
      totalCount,
      subtotalList,
      subtotalCash,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      updateQty,
      removeItem,
      clearCart,
    };
  }, [items, isOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
