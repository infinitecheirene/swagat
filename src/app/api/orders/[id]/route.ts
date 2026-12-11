import { type NextRequest, NextResponse } from "next/server"
import {
  getOrderApiUrl,
  getOrderErrorMessage,
  resolveOrderId,
} from "@/lib/order-api"

type RouteContext = { params: Promise<{ id: string }> }

function authorizationError() {
  return NextResponse.json(
    { success: false, message: "Authorization token required" },
    { status: 401 },
  )
}

function orderLookupError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status })
}

async function getOrderIdentifier(
  identifier: string,
  authorization: string,
): Promise<string | NextResponse> {
  const result = await resolveOrderId(identifier, authorization)
  return "id" in result
    ? result.id
    : orderLookupError(result.error.message, result.error.status)
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const authorization = request.headers.get("Authorization")
  if (!authorization) return authorizationError()

  try {
    const { id: identifier } = await params
    const orderId = await getOrderIdentifier(identifier, authorization)
    if (orderId instanceof NextResponse) return orderId

    const response = await fetch(getOrderApiUrl(`orders/${encodeURIComponent(orderId)}`), {
      headers: {
        Authorization: authorization,
        Accept: "application/json",
      },
      cache: "no-store",
    })
    const data: unknown = await response.json().catch(() => null)

    if (!response.ok) {
      return NextResponse.json(
        { success: false, message: getOrderErrorMessage(data, "Failed to fetch order") },
        { status: response.status },
      )
    }

    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error("Error fetching order:", error)
    return NextResponse.json(
      { success: false, message: "Unable to connect to the order service." },
      { status: 503 },
    )
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const authorization = request.headers.get("Authorization")
  if (!authorization) return authorizationError()

  try {
    const { id: identifier } = await params
    const orderId = await getOrderIdentifier(identifier, authorization)
    if (orderId instanceof NextResponse) return orderId

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON in request body" },
        { status: 400 },
      )
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "A valid order update is required." },
        { status: 400 },
      )
    }

    const response = await fetch(getOrderApiUrl(`orders/${encodeURIComponent(orderId)}`), {
      method: "PATCH",
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    })
    const data: unknown = await response.json().catch(() => null)

    if (!response.ok) {
      return NextResponse.json(
        { success: false, message: getOrderErrorMessage(data, "Failed to update order") },
        { status: response.status },
      )
    }

    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error("Error updating order:", error)
    return NextResponse.json(
      { success: false, message: "Unable to connect to the order service." },
      { status: 503 },
    )
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return PATCH(request, context)
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const authorization = request.headers.get("Authorization")
  if (!authorization) return authorizationError()

  try {
    const { id: identifier } = await params
    const orderId = await getOrderIdentifier(identifier, authorization)
    if (orderId instanceof NextResponse) return orderId

    const response = await fetch(getOrderApiUrl(`orders/${encodeURIComponent(orderId)}`), {
      method: "DELETE",
      headers: {
        Authorization: authorization,
        Accept: "application/json",
      },
    })
    const data: unknown = await response.json().catch(() => null)

    if (!response.ok) {
      return NextResponse.json(
        { success: false, message: getOrderErrorMessage(data, "Failed to delete order") },
        { status: response.status },
      )
    }

    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error("Error deleting order:", error)
    return NextResponse.json(
      { success: false, message: "Unable to connect to the order service." },
      { status: 503 },
    )
  }
}
