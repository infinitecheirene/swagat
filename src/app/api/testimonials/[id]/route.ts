import { type NextRequest, NextResponse } from "next/server"
import { proxyBackendRequest } from "@/lib/backend-api"

type RouteContext = {
  params: Promise<{ id: string }>
}

function authorizationForAdmin(request: NextRequest) {
  const authorization = request.headers.get("authorization")
  return authorization?.startsWith("Bearer ") && authorization.length > 7 ? authorization : null
}

async function getBackendPath(context: RouteContext) {
  const { id } = await context.params
  if (!/^[1-9]\d*$/.test(id)) return null
  return `admin/testimonials/${id}`
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const authorization = authorizationForAdmin(request)
  if (!authorization) {
    return NextResponse.json(
      { success: false, message: "Administrator authentication is required." },
      { status: 401 },
    )
  }

  const path = await getBackendPath(context)
  if (!path) {
    return NextResponse.json({ success: false, message: "Invalid testimonial id." }, { status: 400 })
  }

  return proxyBackendRequest(request, path)
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const authorization = authorizationForAdmin(request)
  if (!authorization) {
    return NextResponse.json(
      { success: false, message: "Administrator authentication is required." },
      { status: 401 },
    )
  }

  const path = await getBackendPath(context)
  if (!path) {
    return NextResponse.json({ success: false, message: "Invalid testimonial id." }, { status: 400 })
  }

  return proxyBackendRequest(request, path)
}
