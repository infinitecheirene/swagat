import { type NextRequest, NextResponse } from "next/server"
import { proxyReservationRequest } from "@/lib/reservation-api"

export async function GET(request: NextRequest) {
  const date = new URL(request.url).searchParams.get("date")
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ success: false, message: "Provide a valid reservation date." }, { status: 400 })
  }
  return proxyReservationRequest(request, `reservations/check-daily?date=${encodeURIComponent(date)}`)
}
