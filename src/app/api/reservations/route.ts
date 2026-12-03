import { type NextRequest } from "next/server"
import { proxyReservationRequest } from "@/lib/reservation-api"

export async function GET(request: NextRequest) {
  const query = new URL(request.url).search
  return proxyReservationRequest(request, `reservations${query}`)
}

export async function POST(request: NextRequest) {
  return proxyReservationRequest(request, "reservations")
}
