import { type NextRequest, NextResponse } from "next/server"
import { proxyBackendRequest } from "@/lib/backend-api"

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

export async function GET(request: NextRequest) {
  const admin = request.nextUrl.searchParams.get("admin") === "true"
  if (admin && !adminAuthorization(request)) return unauthorized()

  const query = new URLSearchParams(request.nextUrl.searchParams)
  query.delete("admin")
  const queryString = query.toString()
  const suffix = queryString ? `?${queryString}` : ""
  return proxyBackendRequest(request, `${admin ? "admin/" : ""}testimonials${suffix}`)
}

export async function POST(request: NextRequest) {
  const admin = request.nextUrl.searchParams.get("admin") === "true"
  if (admin && !adminAuthorization(request)) return unauthorized()
  return proxyBackendRequest(request, `${admin ? "admin/" : ""}testimonials`)
}
