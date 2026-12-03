import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
    const response = await fetch(`${apiUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: typeof body.email === "string" ? body.email.trim().toLowerCase() : body.email,
        password: body.password,
      }),
    })

    const responseBody = await response.text()
    let data: unknown

    try {
      data = JSON.parse(responseBody)
    } catch {
      console.error("Auth backend returned a non-JSON login response", {
        status: response.status,
      })
      return NextResponse.json(
        { success: false, message: "The authentication service returned an invalid response." },
        { status: 502 },
      )
    }

    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error("Login API error:", error)
    return NextResponse.json(
      { success: false, message: "Unable to connect to the authentication service." },
      { status: 503 },
    )
  }
}
