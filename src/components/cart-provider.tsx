"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { toast } from "@/hooks/use-toast";

const MIN_DISH_QUANTITY = 1
const MAX_DISH_QUANTITY = 10

export type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
};

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = window.requestAnimationFrame(() => {
      const saved = window.localStorage.getItem("swagat-cart");
      if (saved) {
        try {
          const savedItems = JSON.parse(saved) as CartItem[];
          setItems(savedItems
            .filter((item) => item.quantity > 0)
            .map((item) => ({
              ...item,
              quantity: Math.min(MAX_DISH_QUANTITY, Math.max(MIN_DISH_QUANTITY, item.quantity)),
            })));
        } catch {
          window.localStorage.removeItem("swagat-cart");
        }
      }
      setLoaded(true);
    });
    return () => window.cancelAnimationFrame(timer);
  }, []);

  useEffect(() => {
    if (loaded) window.localStorage.setItem("swagat-cart", JSON.stringify(items));
  }, [items, loaded]);

  const addItem = (item: Omit<CartItem, "quantity">) => {
    if (items.some((cartItem) => cartItem.id === item.id && cartItem.quantity >= MAX_DISH_QUANTITY)) {
      toast.warning(`Maximum quantity is ${MAX_DISH_QUANTITY} per dish`);
      return;
    }

    const alreadyInCart = items.some((cartItem) => cartItem.id === item.id);
    setItems((current) => {
      const existing = current.find((cartItem) => cartItem.id === item.id);
      if (existing) {
        return current.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }
      return [...current, { ...item, quantity: MIN_DISH_QUANTITY }];
    });
    toast.success(
      alreadyInCart
        ? `${item.name} added to cart`
        : `${item.name} added to cart`,
    );
  };

  const removeItem = (id: string) => {
    const removed = items.find((item) => item.id === id);
    setItems((current) => current.filter((item) => item.id !== id));
    if (removed) toast.info(`${removed.name} removed from cart`);
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity < 1) {
      removeItem(id);
      return;
    }
    if (quantity > MAX_DISH_QUANTITY) {
      toast.warning(`Maximum quantity is ${MAX_DISH_QUANTITY} per dish`);
      return;
    }

    const currentQuantity = items.find((item) => item.id === id)?.quantity;
    if (quantity < MIN_DISH_QUANTITY && currentQuantity !== undefined && quantity < currentQuantity) {
      toast.warning(`Minimum quantity is ${MIN_DISH_QUANTITY} per dish`);
      return;
    }
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  };

  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );

  function clearCart() {
    setItems([]);
    if (items.length > 0) toast.info("Cart cleared");
  }
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
