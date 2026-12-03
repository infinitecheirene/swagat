import { type NextRequest, NextResponse } from "next/server"

const configuredApiUrl =
  process.env.LARAVEL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000"

const API_BASE_URL = `${configuredApiUrl
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "")}/api`

export async function proxyBackendRequest(
  request: NextRequest,
  path: string,
  method = request.method,
): Promise<NextResponse> {
  const headers = new Headers({ Accept: "application/json" })
  const authorization = request.headers.get("authorization")
  if (authorization) headers.set("Authorization", authorization)

  let body: BodyInit | undefined
  if (method !== "GET" && method !== "HEAD") {
    const contentType = request.headers.get("content-type") ?? ""
    if (contentType.toLowerCase().includes("multipart/form-data")) {
      try {
        body = await request.formData()
      } catch {
        return NextResponse.json(
          { success: false, message: "The request body could not be read. Please try again." },
          { status: 400 },
        )
      }
    } else {
      body = await request.text()
      if (contentType) headers.set("Content-Type", contentType)
    }
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20_000)
  try {
    const response = await fetch(`${API_BASE_URL}/${path.replace(/^\/+/, "")}`, {
      method,
      headers,
      body,
      cache: "no-store",
      signal: controller.signal,
    })
    const responseHeaders = new Headers()
    const responseType = response.headers.get("content-type")
    const disposition = response.headers.get("content-disposition")
    if (responseType) responseHeaders.set("Content-Type", responseType)
    if (disposition) responseHeaders.set("Content-Disposition", disposition)
    responseHeaders.set("Cache-Control", "no-store")

    return new NextResponse(response.body, {
      status: response.status,
      headers: responseHeaders,
    })
  } catch (error) {
    console.error("Backend API proxy failed.", {
      method,
      path,
      name: error instanceof Error ? error.name : "Unknown error",
    })
    return NextResponse.json(
      { success: false, message: "The service is temporarily unavailable. Please try again." },
      { status: controller.signal.aborted ? 504 : 503 },
    )
  } finally {
    clearTimeout(timeout)
  }
}
