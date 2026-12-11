import { type NextRequest, NextResponse } from "next/server"
import { proxyBackendRequest } from "@/lib/backend-api"

type RouteContext = { params: Promise<{ id: string }> }

async function addressPath(context: RouteContext) {
  const { id } = await context.params
  if (!/^\d+$/.test(id)) return null
  return `addresses/${id}`
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const path = await addressPath(context)
  if (!path) {
    return NextResponse.json(
      { success: false, message: "Invalid address ID." },
      { status: 400 },
    )
  }
  return proxyBackendRequest(request, path)
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const path = await addressPath(context)
  if (!path) {
    return NextResponse.json(
      { success: false, message: "Invalid address ID." },
      { status: 400 },
    )
  }
  return proxyBackendRequest(request, path)
}
