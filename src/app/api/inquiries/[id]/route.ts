import { type NextRequest, NextResponse } from "next/server"
import { proxyBackendRequest } from "@/lib/backend-api"

type RouteContext = { params: Promise<{ id: string }> }

async function inquiryPath(context: RouteContext) {
  const { id } = await context.params
  if (!/^\d+$/.test(id)) return null
  return `inquiries/${id}`
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const path = await inquiryPath(context)
  if (!path) return NextResponse.json({ success: false, message: "Invalid inquiry ID." }, { status: 400 })
  return proxyBackendRequest(request, path)
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const path = await inquiryPath(context)
  if (!path) return NextResponse.json({ success: false, message: "Invalid inquiry ID." }, { status: 400 })
  return proxyBackendRequest(request, path)
}
