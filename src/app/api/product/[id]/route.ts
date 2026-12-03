import { type NextRequest, NextResponse } from "next/server"
import {
  getProductApiToken,
  getProductErrorMessage,
  toBackendProductFormData,
} from "@/lib/product-api"

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "")

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params
    const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      cache: "no-cache",
    })

    const data: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            response.status >= 500
              ? "The product service is currently unavailable."
              : getProductErrorMessage(data, "Failed to fetch product"),
        },
        { status: response.status }
      )
    }

    const product =
      data && typeof data === "object" && "data" in data
        ? data.data
        : data
    return NextResponse.json(product)
  } catch (error) {
    console.error("Error fetching product:", error)
    return NextResponse.json({ message: "Internal server error" }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params
    const token = getProductApiToken(request)
    
    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
    }

    const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: toBackendProductFormData(await request.formData()),
    })

    const responseData: unknown = await response.json().catch(() => null)

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            response.status >= 500
              ? "The product service is currently unavailable."
              : getProductErrorMessage(responseData, "Failed to update product"),
          errors:
            responseData && typeof responseData === "object" && "errors" in responseData
              ? responseData.errors
              : null,
        },
        { status: response.status }
      )
    }

    return NextResponse.json(responseData, { status: response.status })
  } catch (error) {
    console.error("Error updating product:", error)
    return NextResponse.json({ message: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params
    const token = getProductApiToken(request)
    
    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
    }

    const response = await fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`, // Add auth token
      },
    })

    const responseData: unknown = await response.json().catch(() => null)

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            response.status >= 500
              ? "The product service is currently unavailable."
              : getProductErrorMessage(responseData, "Failed to delete product"),
        },
        { status: response.status }
      )
    }

    return NextResponse.json(responseData, { status: response.status })
  } catch (error) {
    console.error("Error deleting product:", error)
    return NextResponse.json({ message: "Internal server error" }, { status: 500 })
  }
}
