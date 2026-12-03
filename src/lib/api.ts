import { ApiResponse, PaginatedResponse, Order, OrderItem } from '@/types'
import { ApiError, type ValidationErrors } from '@/lib/errors'

const API_BASE = `${process.env.NEXT_PUBLIC_API_URL || ''}/api`

class ApiClient {
  getReservations() {
    throw new Error("Method not implemented.")
  }
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    const headers = new Headers(options.headers)

    if (
      options.body &&
      !(typeof FormData !== 'undefined' && options.body instanceof FormData) &&
      !headers.has('Content-Type')
    ) {
      headers.set('Content-Type', 'application/json')
    }
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    let response: Response
    try {
      response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
      })
    } catch (error) {
      if (error instanceof ApiError) throw error
      throw new ApiError('Unable to connect to the service.', 0)
    }

    const responseText = await response.text()
    let data: unknown = null

    if (responseText) {
      try {
        data = JSON.parse(responseText)
      } catch {
        if (response.ok) {
          throw new ApiError('The service returned an invalid response.', response.status)
        }
      }
    }

    if (!response.ok) {
      if (response.status === 401 && token && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth:session-expired'))
      }

      const payload =
        data && typeof data === 'object'
          ? (data as { message?: unknown; errors?: unknown })
          : undefined
      const validationErrors: ValidationErrors = {}
      if (payload?.errors && typeof payload.errors === 'object') {
        for (const [field, messages] of Object.entries(payload.errors)) {
          validationErrors[field] = Array.isArray(messages)
            ? messages.filter((message): message is string => typeof message === 'string')
            : typeof messages === 'string'
              ? [messages]
              : []
        }
      }

      throw new ApiError(
        typeof payload?.message === 'string' ? payload.message : '',
        response.status,
        validationErrors
      )
    }

    return data as T
  }

  // Orders
  async getOrders(params?: Record<string, string>): Promise<ApiResponse<Order[] | PaginatedResponse<Order>>> {
    const searchParams = new URLSearchParams(params)
    const query = searchParams.toString() ? `?${searchParams.toString()}` : ''
    return this.request(`/orders${query}`)
  }

  async getOrder(id: number): Promise<ApiResponse<Order>> {
    return this.request(`/orders/${id}`)
  }

  async createOrder(orderData: {
    items: Array<{ product_id: number; quantity: number }>
    delivery_option: "delivery" | "pickup"
    payment_method: string
    delivery_address?: string | null
    delivery_city?: string | null
    delivery_zip_code?: string | null
    customer_name: string
    customer_email: string
    customer_phone: string
    receipt_file?: string
    notes?: string
  }): Promise<ApiResponse<{ order: Order }>> {
    return this.request('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    })
  }

  // Order Items
  async getOrderItems(params?: Record<string, string>): Promise<ApiResponse<PaginatedResponse<OrderItem>>> {
    const searchParams = new URLSearchParams(params)
    const query = searchParams.toString() ? `?${searchParams.toString()}` : ''
    return this.request(`/order-items${query}`)
  }
}

export const apiClient = new ApiClient()
