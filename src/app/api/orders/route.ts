import { type NextRequest, NextResponse } from "next/server"

const LARAVEL_API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export async function GET(request: NextRequest) {
  try {
    const authToken = request.headers.get("Authorization")

    if (!authToken) {
      return NextResponse.json({ success: false, message: "Authorization token required" }, { status: 401 })
    }

    const url = new URL(request.url)
    const searchParams = url.searchParams

    const laravelUrl = new URL(`${LARAVEL_API_BASE}/api/orders`)
    searchParams.forEach((value, key) => {
      laravelUrl.searchParams.append(key, value)
    })

    const response = await fetch(laravelUrl.toString(), {
      method: "GET",
      headers: {
        Authorization: authToken,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    })

    const data = await response.json()

    if (!response.ok) {
      console.error("[API] Laravel order list request failed:", response.status)
      return NextResponse.json(
        { success: false, message: data.message || "Failed to fetch orders" },
        { status: response.status },
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("[API] Error fetching orders:", error)
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authToken = request.headers.get("Authorization")

    if (!authToken) {
      return NextResponse.json({ success: false, message: "Authorization token required" }, { status: 401 })
    }

    const contentType = request.headers.get("content-type") || ""
    const headers: Record<string, string> = {
      Authorization: authToken,
      Accept: "application/json",
    }

    let body: BodyInit
    if (contentType.includes("multipart/form-data")) {
      body = await request.formData()
    } else {
      const data = await request.json()
      headers["Content-Type"] = "application/json"
      body = JSON.stringify({
        items: data.items,
        delivery_option: data.delivery_option,
        payment_method: data.payment_method,
        payment_reference_number: data.payment_reference_number,
        delivery_address: data.delivery_address,
        delivery_city: data.delivery_city,
        delivery_zip_code: data.delivery_zip_code,
        customer_name: data.customer_name,
        customer_email: data.customer_email,
        customer_phone: data.customer_phone,
        notes: data.notes || "",
        receipt_file: data.receipt_file || null,
      })
    }

    const response = await fetch(`${LARAVEL_API_BASE}/api/orders`, {
      method: "POST",
      headers,
      body,
    })

    const data = await response.json()

    if (!response.ok) {
      console.error("[API] Laravel order creation request failed:", response.status)
      return NextResponse.json(
        { success: false, message: data.message || "Failed to create order", errors: data.errors },
        { status: response.status },
      )
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error("[API] Error creating order:", error)
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 })
  }
}
