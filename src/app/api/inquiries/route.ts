import { type NextRequest } from "next/server"
import { proxyBackendRequest } from "@/lib/backend-api"

export async function GET(request: NextRequest) {
  const query = new URL(request.url).search
  return proxyBackendRequest(request, `inquiries${query}`)
}

export async function POST(request: NextRequest) {
  return proxyBackendRequest(request, "inquiries")
}
