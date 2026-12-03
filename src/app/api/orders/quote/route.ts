import { type NextRequest, NextResponse } from "next/server"

const LARAVEL_API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("Authorization")

  if (!authorization) {
    return NextResponse.json(
      { success: false, message: "Please sign in to review your order." },
      { status: 401 },
    )
  }

  try {
    const body = await request.json()
    const response = await fetch(`${LARAVEL_API_BASE}/api/orders/quote`, {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    })
    const data = await response.json()

    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error("Unable to retrieve order quote:", error)
    return NextResponse.json(
      { success: false, message: "Unable to connect to the ordering service." },
      { status: 503 },
    )
  }
}
