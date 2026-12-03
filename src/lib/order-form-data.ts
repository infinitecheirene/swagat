type OrderFormItem = {
  product_id?: number
  product_slug?: string
  quantity: number
}

type OrderSubmission = {
  items: OrderFormItem[]
  delivery_option: "delivery" | "pickup"
  payment_method: string
  payment_reference_number: string
  delivery_address?: string | null
  delivery_city?: string | null
  delivery_zip_code?: string | null
  customer_name: string
  customer_email: string
  customer_phone: string
  notes?: string | null
}

export function createOrderFormData(order: OrderSubmission, receipt: File): FormData {
  const formData = new FormData()

  Object.entries(order).forEach(([key, value]) => {
    if (key !== "items" && value !== null && value !== undefined) {
      formData.append(key, String(value))
    }
  })

  order.items.forEach((item, index) => {
    Object.entries(item).forEach(([key, value]) => {
      if (value !== undefined) {
        formData.append(`items[${index}][${key}]`, String(value))
      }
    })
  })

  formData.append("receipt", receipt)
  return formData
}
