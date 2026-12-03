import { NextRequest, NextResponse } from "next/server"
import { generateVerificationToken, sendVerificationEmail } from "@/lib/nodemailer"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const name = typeof body.name === "string" ? body.name.trim() : ""
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
    const verificationToken = generateVerificationToken()
    const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000)
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

    const response = await fetch(`${apiUrl}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        name,
        email,
        phone: typeof body.phone === "string" && body.phone.trim() ? body.phone.trim() : null,
        address: typeof body.address === "string" && body.address.trim() ? body.address.trim() : null,
        city: typeof body.city === "string" && body.city.trim() ? body.city.trim() : null,
        zip_code:
          typeof body.zip_code === "string" && body.zip_code.trim()
            ? body.zip_code.trim()
            : null,
        password: body.password,
        password_confirmation: body.password_confirmation,
        verification_token: verificationToken,
        verification_token_expiry: verificationTokenExpiry.toISOString(),
      }),
    })

    const responseBody = await response.text()
    let data: { success?: boolean; message?: string; errors?: unknown; data?: unknown }

    try {
      data = JSON.parse(responseBody)
    } catch {
      console.error("Auth backend returned a non-JSON registration response", {
        status: response.status,
      })
      return NextResponse.json(
        { success: false, message: "The authentication service returned an invalid response." },
        { status: 502 },
      )
    }

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }

    try {
      await sendVerificationEmail(email, name, verificationToken)
    } catch (error) {
      console.error("Verification email delivery failed:", error)
      return NextResponse.json(
        {
          success: false,
          registrationCreated: true,
          code: "verification_email_failed",
          message:
            "Your account was created, but we could not send the verification email. Please contact support.",
        },
        { status: 502 },
      )
    }

    return NextResponse.json(
      {
        success: true,
        message: "Registration successful. Please check your email to verify your account.",
        data: data.data,
        emailSent: true,
      },
      { status: response.status },
    )
  } catch (error) {
    console.error("Registration API error:", error)
    return NextResponse.json(
      { success: false, message: "Unable to connect to the authentication service." },
      { status: 503 },
    )
  }
}
