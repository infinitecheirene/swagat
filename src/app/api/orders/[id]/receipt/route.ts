import { type NextRequest, NextResponse } from "next/server"
import {
  getOrderApiUrl,
  getOrderErrorMessage,
  resolveOrderId,
} from "@/lib/order-api"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authorization = request.headers.get("Authorization")
  if (!authorization) {
    return NextResponse.json({ success: false, message: "Authorization token required" }, { status: 401 })
  }

  try {
    const { id: identifier } = await params
    const result = await resolveOrderId(identifier, authorization)
    if ("error" in result) {
      return NextResponse.json(
        { success: false, message: result.error.message },
        { status: result.error.status },
      )
    }

    const response = await fetch(
      getOrderApiUrl(`orders/${encodeURIComponent(result.id)}/receipt`),
      {
        headers: {
          Authorization: authorization,
          Accept: "application/octet-stream",
        },
        cache: "no-store",
      },
    )

    if (!response.ok) {
      const contentType = response.headers.get("content-type") || ""
      if (contentType.includes("application/json")) {
        const data: unknown = await response.json().catch(() => null)
        return NextResponse.json(
          { success: false, message: getOrderErrorMessage(data, "Unable to load payment receipt.") },
          { status: response.status },
        )
      }
      return NextResponse.json(
        { success: false, message: "Unable to load payment receipt." },
        { status: response.status },
      )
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
    return NextResponse.json(
      { success: false, message: "Unable to connect to the order service." },
      { status: 503 },
    )
  }
}
