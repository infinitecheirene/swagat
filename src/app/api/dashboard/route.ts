import { type NextRequest, NextResponse } from "next/server"
import { proxyBackendRequest } from "@/lib/backend-api"

export async function GET(request: NextRequest) {
  if (!request.headers.get("authorization")) {
    return NextResponse.json(
      { success: false, message: "Administrator authentication is required." },
      { status: 401 },
    )
  }

  return proxyBackendRequest(request, `admin/dashboard/analytics${request.nextUrl.search}`)
}
