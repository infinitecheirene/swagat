import { type NextRequest, NextResponse } from "next/server"

const LARAVEL_API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authorization = request.headers.get("Authorization")
  if (!authorization) {
    return NextResponse.json({ success: false, message: "Authorization token required" }, { status: 401 })
  }

  try {
    const { id } = await params
    const response = await fetch(`${LARAVEL_API_BASE}/api/orders/${id}/receipt`, {
      headers: {
        Authorization: authorization,
        Accept: "application/octet-stream",
      },
      cache: "no-store",
    })

    if (!response.ok) {
      const contentType = response.headers.get("content-type") || ""
      if (contentType.includes("application/json")) {
        const data = await response.json()
        return NextResponse.json(
          { success: false, message: data.message || "Unable to load payment receipt." },
          { status: response.status },
        )
      }
      return NextResponse.json({ success: false, message: "Unable to load payment receipt." }, { status: response.status })
    }

    return new NextResponse(response.body, {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("content-type") || "application/octet-stream",
        "Content-Disposition": response.headers.get("content-disposition") || 'inline; filename="payment-receipt"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    console.error("Unable to retrieve payment receipt:", error)
    return NextResponse.json({ success: false, message: "Unable to connect to the order service." }, { status: 503 })
  }
}
