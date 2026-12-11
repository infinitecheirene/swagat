import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { CartItem, MenuItem } from "@/types"

const MIN_DISH_QUANTITY = 1
const MAX_DISH_QUANTITY = 10

interface CartStore {
  items: CartItem[]
  addItem: (item: MenuItem) => void
  removeItem: (itemId: string | number) => void
  updateQuantity: (itemId: string | number, quantity: number) => void
  clearCart: () => void
  getTotal: () => number
  getItemCount: () => number
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item: MenuItem) => {
        // Check auth status from the auth store
        if (typeof window !== "undefined") {
          const authStorage = localStorage.getItem("auth-storage")
          let isLoggedIn = false
          
          if (authStorage) {
            try {
              const authState = JSON.parse(authStorage)
              isLoggedIn = authState.state?.isLoggedIn || false
            } catch (e) {
              console.error("Failed to parse auth state:", e)
            }
          }
          
          // Prevent adding to cart if not logged in
          if (!isLoggedIn) {
            console.warn("❌ Cannot add to cart: User not logged in")
            return
          }
        }

        const items = get().items
        const existingItem = items.find((cartItem) => cartItem.id === item.id)

        const normalizedImage = typeof item.image === "string" ? item.image : "/placeholder.svg"

        if (existingItem) {
          set({
            items: items.map((cartItem) =>
              cartItem.id === item.id
                ? { ...cartItem, quantity: Math.min(MAX_DISH_QUANTITY, cartItem.quantity + 1) }
                : cartItem,
            ),
          })
        } else {
          set({
            items: [...items, { ...item, image: normalizedImage, quantity: MIN_DISH_QUANTITY }],
          })
        }
      },

      removeItem: (itemId: string | number) => {
        set({
          items: get().items.filter((item) => item.id !== itemId),
        })
      },

      updateQuantity: (itemId: string | number, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(itemId)
          return
        }
        const currentQuantity = get().items.find((item) => item.id === itemId)?.quantity
        if (quantity > MAX_DISH_QUANTITY) return
        if (quantity < MIN_DISH_QUANTITY && currentQuantity !== undefined && quantity < currentQuantity) return

        set({
          items: get().items.map((item) => (item.id === itemId ? { ...item, quantity } : item)),
        })
      },

      clearCart: () => {
        set({ items: [] })
      },

      getTotal: () => {
        return get().items.reduce((total, item) => total + item.price * item.quantity, 0)
      },

      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0)
      },
    }),
    {
      name: "restaurant-cart-storage",
    },
  ),
)
