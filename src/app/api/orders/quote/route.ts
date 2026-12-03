import { type NextRequest, NextResponse } from "next/server"
import { getOrderApiUrl } from "@/lib/order-api"

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("Authorization")

  if (!authorization) {
    return NextResponse.json(
      { success: false, message: "Please sign in to review your order." },
      { status: 401 },
    )
  }

  try {
    const body = await request.text()
    const response = await fetch(getOrderApiUrl("orders/quote"), {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body,
    })
    const data: unknown = await response.json().catch(() => null)

    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error("Unable to retrieve order quote:", error)
    return NextResponse.json(
      { success: false, message: "Unable to connect to the ordering service." },
      { status: 503 },
    )
  }
}
