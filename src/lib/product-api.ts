import type { NextRequest } from "next/server"

const booleanFields = new Set([
  "is_spicy",
  "is_vegetarian",
  "is_swagat_favorite",
  "vegan_option",
])

export function getProductApiToken(request: NextRequest): string | null {
  const authorization = request.headers.get("authorization")
  const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]

  return (
    bearerToken ||
    request.cookies.get("auth_token")?.value ||
    request.cookies.get("token")?.value ||
    null
  )
}

export function toBackendProductFormData(formData: FormData): FormData {
  const backendFormData = new FormData()

  for (const [field, value] of formData.entries()) {
    if (typeof value === "string") {
      const normalizedValue = booleanFields.has(field)
        ? value === "true" || value === "1"
          ? "1"
          : "0"
        : value

      backendFormData.append(field, normalizedValue)
    } else if (value.size > 0) {
      backendFormData.append(field, value)
    }
  }

  return backendFormData
}

export function getProductErrorMessage(data: unknown, fallback: string): string {
  if (
    data &&
    typeof data === "object" &&
    "message" in data &&
    typeof data.message === "string"
  ) {
    return data.message
  }

  return fallback
}
