import { ApiResponse, PaginatedResponse, Order, OrderItem } from '@/types'
import { ApiError, type ValidationErrors } from '@/lib/errors'

const API_BASE = `${process.env.NEXT_PUBLIC_API_URL || ''}/api`

export async function fetchApi<T>(
  input: RequestInfo | URL,
  options: RequestInit = {},
  timeoutMs = 15_000,
): Promise<T> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)
  let response: Response
  let responseText: string
  const abortFromCaller = () => controller.abort()

  try {
    if (options.signal?.aborted) {
      throw new ApiError("The request was cancelled.", 499)
    }
    options.signal?.addEventListener("abort", abortFromCaller, { once: true })
    response = await fetch(input, {
      ...options,
      signal: controller.signal,
    })
    responseText = await response.text()
  } catch (error) {
    if (options.signal?.aborted) throw error
    if (controller.signal.aborted) {
      throw new ApiError("The request timed out. Please try again.", 408)
    }
    throw new ApiError("Unable to connect to the service.", 0)
  } finally {
    clearTimeout(timeoutId)
    options.signal?.removeEventListener("abort", abortFromCaller)
  }

  let data: unknown = null
  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      if (response.ok) {
        throw new ApiError("The service returned an invalid response.", response.status)
      }
    }
  }

  if (!response.ok) {
    const requestHeaders = new Headers(options.headers)
    if (
      response.status === 401 &&
      requestHeaders.has("Authorization") &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(new Event("auth:session-expired"))
    }

    const payload =
      data && typeof data === "object"
        ? (data as { message?: unknown; error?: unknown; errors?: unknown })
        : undefined
    const validationErrors: ValidationErrors = {}
    if (payload?.errors && typeof payload.errors === "object") {
      for (const [field, messages] of Object.entries(payload.errors)) {
        validationErrors[field] = Array.isArray(messages)
          ? messages.filter((message): message is string => typeof message === "string")
          : typeof messages === "string"
            ? [messages]
            : []
      }
    }

    throw new ApiError(
      typeof payload?.message === "string"
        ? payload.message
        : typeof payload?.error === "string"
          ? payload.error
          : "",
      response.status,
      validationErrors,
    )
  }

  return data as T
}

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

    return fetchApi<T>(`${API_BASE}${endpoint}`, { ...options, headers })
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
