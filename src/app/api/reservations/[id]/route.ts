import { type NextRequest, NextResponse } from "next/server"
import { proxyReservationRequest } from "@/lib/reservation-api"

type RouteContext = { params: Promise<{ id: string }> }

async function reservationPath(context: RouteContext) {
  const { id } = await context.params
  if (!/^\d+$/.test(id)) return null
  return `reservations/${id}`
}

export async function GET(request: NextRequest, context: RouteContext) {
  const path = await reservationPath(context)
  if (!path) return NextResponse.json({ success: false, message: "Invalid reservation ID." }, { status: 400 })
  return proxyReservationRequest(request, path)
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const path = await reservationPath(context)
  if (!path) return NextResponse.json({ success: false, message: "Invalid reservation ID." }, { status: 400 })
  return proxyReservationRequest(request, path)
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const path = await reservationPath(context)
  if (!path) return NextResponse.json({ success: false, message: "Invalid reservation ID." }, { status: 400 })
  return proxyReservationRequest(request, path)
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const path = await reservationPath(context)
  if (!path) return NextResponse.json({ success: false, message: "Invalid reservation ID." }, { status: 400 })
  return proxyReservationRequest(request, path)
}
