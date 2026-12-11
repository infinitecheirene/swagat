import { type NextRequest } from "next/server"
import { proxyBackendRequest } from "@/lib/backend-api"

export async function GET(request: NextRequest) {
  return proxyBackendRequest(request, "addresses")
}

export async function POST(request: NextRequest) {
  return proxyBackendRequest(request, "addresses")
}
