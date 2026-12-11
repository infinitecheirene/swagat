import { type NextRequest, NextResponse } from "next/server"
import {
  getOrderApiUrl,
  getOrderErrorMessage,
} from "@/lib/order-api"

export async function GET(request: NextRequest) {
  try {
    const authToken = request.headers.get("Authorization")

    if (!authToken) {
      return NextResponse.json({ success: false, message: "Authorization token required" }, { status: 401 })
    }

    const query = new URL(request.url).searchParams.toString()
    const response = await fetch(getOrderApiUrl(`orders${query ? `?${query}` : ""}`), {
      method: "GET",
      headers: {
        Authorization: authToken,
        Accept: "application/json",
      },
      cache: "no-store",
    })

    const data: unknown = await response.json().catch(() => null)

    if (!response.ok) {
      return NextResponse.json(
        { success: false, message: getOrderErrorMessage(data, "Failed to fetch orders") },
        { status: response.status },
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("Error fetching orders:", error)
    return NextResponse.json({ success: false, message: "Unable to connect to the order service." }, { status: 503 })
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

    let body: FormData | string
    if (contentType.includes("multipart/form-data")) {
      const incoming = await request.formData()
      const outgoing = new FormData()

      incoming.forEach((value, key) => {
        outgoing.append(key, value)
      })

      body = outgoing
    } else {
      body = await request.text()
      if (contentType) headers["Content-Type"] = contentType
    }

    const response = await fetch(getOrderApiUrl("orders"), {
      method: "POST",
      headers,
      body,
    })

    const data: unknown = await response.json().catch(() => null)

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          message: getOrderErrorMessage(data, "Failed to create order"),
          errors: data && typeof data === "object" && "errors" in data ? data.errors : undefined,
        },
        { status: response.status },
      )
    }

    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error("Error creating order:", error)
    return NextResponse.json({ success: false, message: "Unable to connect to the order service." }, { status: 503 })
  }
}
