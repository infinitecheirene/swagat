import { type NextRequest, NextResponse } from "next/server"

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "")

function adminAuthorization(request: NextRequest) {
  const authorization = request.headers.get("authorization")
  return authorization?.startsWith("Bearer ") && authorization.length > 7 ? authorization : null
}

function unauthorized() {
  return NextResponse.json(
    { success: false, message: "Administrator authentication is required." },
    { status: 401 },
  )
}

async function forwardResponse(response: Response) {
  return new Response(await response.text(), {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("Content-Type") || "application/json",
    },
  })
}

export async function GET(request: NextRequest) {
  const admin = request.nextUrl.searchParams.get("admin") === "true"
  const authorization = admin ? adminAuthorization(request) : null
  if (admin && !authorization) return unauthorized()

  const status = request.nextUrl.searchParams.get("status")
  const endpoint = admin
    ? `${API_BASE_URL}/api/admin/testimonials`
    : `${API_BASE_URL}/api/testimonials${status ? `?status=${encodeURIComponent(status)}` : ""}`

  try {
    const response = await fetch(endpoint, {
      headers: {
        Accept: "application/json",
        ...(authorization ? { Authorization: authorization } : {}),
      },
      cache: "no-store",
    })
    return forwardResponse(response)
  } catch (error) {
    console.error("Testimonials API request failed:", error instanceof Error ? error.name : "Unknown error")
    return NextResponse.json(
      { success: false, message: "Unable to load testimonials right now." },
      { status: 502 },
    )
  }
}

export async function POST(request: NextRequest) {
  const admin = request.nextUrl.searchParams.get("admin") === "true"
  const authorization = admin ? adminAuthorization(request) : null
  if (admin && !authorization) return unauthorized()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, message: "A valid JSON body is required." }, { status: 400 })
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/${admin ? "admin/" : ""}testimonials`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify(body),
      },
    )
    return forwardResponse(response)
  } catch (error) {
    console.error("Testimonial submission failed:", error instanceof Error ? error.name : "Unknown error")
    return NextResponse.json(
      { success: false, message: "Unable to submit the testimonial right now." },
      { status: 502 },
    )
  }
}
