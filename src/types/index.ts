export interface User {
  id: number
  name: string
  email: string
  phone?: string
  address?: string
  city?: string
  zip_code?: string
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id: number
  order_id: number
  name: string
  description?: string
  price: number
  original_price?: number
  quantity: number
  category?: string
  is_spicy: boolean
  vegan_option: boolean
  image_url?: string
  subtotal: number
  discount_amount?: number
  created_at: string
  updated_at: string
  order?: {
    id: number
    order_number: string
    created_at: string
    order_status: string
  }
}

export interface Order {
  items: OrderItem[]
  customer_id: number
  id: number
  user_id: number
  order_number: string
  total_amount: number
  subtotal: number
  discount_amount: number
  vat_amount: number
  service_charge: number
  delivery_fee: number
  payment_method: "card" | "qrph" | "bank_transfer" | "cash" | "gcash" | "paypal" | "bpi" | "maya" | "security_bank"
  payment_reference_number?: string | null
  payment_status: "pending" | "paid" | "failed" | "refunded"
  has_receipt?: boolean
  delivery_option: "delivery" | "pickup"
  estimated_delivery_minutes: number
  order_status: "pending" | "confirmed" | "preparing" | "ready" | "out_for_delivery" | "delivered" | "cancelled"
  delivery_address: string
  delivery_city: string
  delivery_zip_code: string
  customer_name: string
  customer_email: string
  customer_phone: string
  receipt_file?: string
  notes?: string
  delivered_at?: string
  created_at: string
  updated_at: string
  order_items?: OrderItem[]
  isFeatured?: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data?: T
  error?: string
  errors?: Record<string, string[]>
}

export interface CheckoutInfo {
  name: string
  email: string
  phone: string
  address: string
  city: string
  zipCode: string
  paymentMethod: string
}

export interface PaginatedResponse<T> {
  data?: T[]
  orders?: T[]
  items: T[]
  pagination: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export interface MenuItem {
  id: string | number
  name: string
  description: string
  price: number
  category: string
  image: string
  isSpicy?: boolean
  is_spicy?: boolean
  spice_level?: "Mild" | "Medium" | "Spicy" | "Customizable"
  vegan_option?: boolean
  isFeatured?: boolean;
}

export interface CartItem extends MenuItem {
  quantity: number
}
