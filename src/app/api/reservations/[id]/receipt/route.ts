import { type NextRequest, NextResponse } from "next/server"
import { proxyReservationRequest } from "@/lib/reservation-api"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ success: false, message: "Invalid reservation ID." }, { status: 400 })
  }
  return proxyReservationRequest(request, `reservations/${id}/receipt`)
}
