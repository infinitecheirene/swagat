import { type NextRequest, NextResponse } from "next/server"
import { proxyBackendRequest } from "@/lib/backend-api"

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(request: NextRequest, context: RouteContext) {
  const { id } = await context.params
  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { success: false, message: "Invalid address ID." },
      { status: 400 },
    )
  }

  return proxyBackendRequest(request, `addresses/${id}/set-default`)
}
