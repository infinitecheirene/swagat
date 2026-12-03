import { type NextRequest, NextResponse } from "next/server"

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "")

type RouteContext = {
  params: Promise<{ id: string }>
}

function authorizationForAdmin(request: NextRequest) {
  const authorization = request.headers.get("authorization")
  return authorization?.startsWith("Bearer ") && authorization.length > 7 ? authorization : null
}

async function forwardResponse(response: Response) {
  return new Response(await response.text(), {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("Content-Type") || "application/json",
    },
  })
}

async function getBackendUrl(context: RouteContext) {
  const { id } = await context.params
  if (!/^[1-9]\d*$/.test(id)) return null
  return `${API_BASE_URL}/api/admin/testimonials/${id}`
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const authorization = authorizationForAdmin(request)
  if (!authorization) {
    return NextResponse.json(
      { success: false, message: "Administrator authentication is required." },
      { status: 401 },
    )
  }

  const endpoint = await getBackendUrl(context)
  if (!endpoint) {
    return NextResponse.json({ success: false, message: "Invalid testimonial id." }, { status: 400 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, message: "A valid JSON body is required." }, { status: 400 })
  }

  try {
    const response = await fetch(endpoint, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authorization,
      },
      body: JSON.stringify(body),
    })
    return forwardResponse(response)
  } catch (error) {
    console.error("Testimonial update failed:", error instanceof Error ? error.name : "Unknown error")
    return NextResponse.json(
      { success: false, message: "Unable to update the testimonial right now." },
      { status: 502 },
    )
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const authorization = authorizationForAdmin(request)
  if (!authorization) {
    return NextResponse.json(
      { success: false, message: "Administrator authentication is required." },
      { status: 401 },
    )
  }

  const endpoint = await getBackendUrl(context)
  if (!endpoint) {
    return NextResponse.json({ success: false, message: "Invalid testimonial id." }, { status: 400 })
  }

  try {
    const response = await fetch(endpoint, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        Authorization: authorization,
      },
    })
    return forwardResponse(response)
  } catch (error) {
    console.error("Testimonial deletion failed:", error instanceof Error ? error.name : "Unknown error")
    return NextResponse.json(
      { success: false, message: "Unable to delete the testimonial right now." },
      { status: 502 },
    )
  }
}
